import { PrismaClient as AppPrismaClient } from "./generated/worker-client/client";
import { PrismaClient as StorePrismaClient } from "./generated/store-worker-client/client";
import { PrismaPostgresAdapter } from "@prisma/adapter-ppg";
import { createRequestScopedClientResolver } from "./prisma-worker-proxy";
import { getDatabaseIdentityErrorCode, withSingleDatabaseIdentityRetry } from "./prisma-worker-identity-policy";

export type WorkerDatabaseEnv = {
  DATABASE_URL?: string;
  STORE_DATABASE_URL?: string;
  HEAVIX_APP_PREVIEW_DATABASE_OID?: string;
  HEAVIX_STORE_PREVIEW_DATABASE_OID?: string;
};

// Database identity is a pair, not just a PostgreSQL cluster identifier:
//   - pg_control_system().system_identifier identifies the cluster.
//   - pg_database.oid identifies the current database within that cluster.
// The OID is supplied independently for each target through protected Worker
// configuration. Missing or malformed expected OIDs fail before a Prisma
// client is created. The first database statement then checks both values.
//
// Each real OpenNext Prisma client is wrapped in a Proxy. The identity result
// (including a failure) is cached per client; all raw-query, model-delegate,
// transaction, and extension paths must pass the guard before execution.
// This prevents a connection accidentally aimed at a sibling database on
// the same PostgreSQL cluster from passing the Preview allowlist.

const EXPECTED_APP_SYSTEM_IDENTIFIER = "7701427422680793119";
const EXPECTED_STORE_SYSTEM_IDENTIFIER = "7701425043360235551";

function requireExpectedDatabaseOid(value: string | undefined, label: string): string {
  const valid = Boolean(value && /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 4_294_967_295);
  if (!valid) {
    // Safe diagnostics only: never log the binding value or a connection URL.
    console.error("[db-identity] expected database OID missing or invalid", {
      database: label,
      configured: Boolean(value),
      validFormat: valid,
    });
    throw new Error(label + ": missing or invalid HEAVIX database OID; refusing to create a database client");
  }
  return value!;
}

export class PreviewIdentityMismatchError extends Error {
  readonly expectedSystemIdentifier: string;
  readonly actualSystemIdentifier: string;
  readonly expectedDatabaseOid: string;
  readonly actualDatabaseOid: string;
  readonly databaseLabel: string;
  constructor(actual: string, expected: string, actualOid: string, expectedOid: string, label: string) {
    super(`${label} database identity mismatch; refusing to execute queries.`);
    this.name = "PreviewIdentityMismatchError";
    this.expectedSystemIdentifier = expected;
    this.actualSystemIdentifier = actual;
    this.expectedDatabaseOid = expectedOid;
    this.actualDatabaseOid = actualOid;
    this.databaseLabel = label;
  }
}

/**
 * Successful database identity proofs are shared briefly per Worker isolate.
 * Worker bindings are immutable for a deployed version; this avoids repeating
 * a bootstrap SQL query for every request-scoped Prisma client. Transaction
 * clients remain independently guarded.
 */
const SHARED_IDENTITY_CACHE_TTL_MS = 15_000;
const sharedIdentityChecks = new Map<string, { verifiedAt: number; promise: Promise<void> }>();

/**
 * Wraps a PrismaClient in a Proxy that verifies database identity before
 * the FIRST query. If the identity check fails, all subsequent queries
 * also throw (the check result is cached as a failed promise).
 */
export function withIdentityGuard<TClient extends object>(
  client: TClient,
  expectedSystemIdentifier: string,
  expectedDatabaseOid: string,
  label: string,
  identityCacheKey?: string,
): TClient {
  let identityCheckPromise: Promise<void> | null = null;
  const delegateProxyCache = new WeakMap<object, object>();
  const identitySql =
    "SELECT (SELECT system_identifier::text FROM pg_control_system()) AS system_identifier, (SELECT oid::text FROM pg_database WHERE datname = current_database()) AS database_oid";

  const runIdentityCheck = async (): Promise<void> => {
    const rawMethod = Reflect.get(client, "$queryRaw", client) as
      | ((strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>)
      | undefined;
    if (typeof rawMethod !== "function") {
      throw new Error(label + ": $queryRaw not available on client — cannot verify identity");
    }

    // Prisma's tagged-template API expects a TemplateStringsArray with its
    // raw member. Invoke the underlying client directly to avoid recursion.
    const strings = Object.assign([identitySql], { raw: [identitySql] }) as unknown as TemplateStringsArray;
    const rows = await withSingleDatabaseIdentityRetry(
      () => Reflect.apply(rawMethod, client, [strings]) as Promise<
        Array<{ system_identifier: string; database_oid: string }> | undefined
      >,
      (error) => {
        const errorCode = getDatabaseIdentityErrorCode(error);
        console.warn("[db-identity] transient identity query failure; retrying once", {
          database: label,
          errorName: error instanceof Error ? error.name : "UnknownError",
          ...(errorCode ? { errorCode } : {}),
        });
      },
    );
    const actual = rows?.[0]?.system_identifier ?? "";
    const actualOid = rows?.[0]?.database_oid ?? "";
    if (actual !== expectedSystemIdentifier || actualOid !== expectedDatabaseOid) {
      console.error("[db-identity] Preview database identity mismatch", {
        database: label,
        systemIdentifierMatches: actual === expectedSystemIdentifier,
        databaseOidMatches: actualOid === expectedDatabaseOid,
        actualDatabaseOid: actualOid || null,
      });
      throw new PreviewIdentityMismatchError(
        actual, expectedSystemIdentifier, actualOid, expectedDatabaseOid, label,
      );
    }
  };

  const ensureIdentity = (): Promise<void> => {
    if (identityCheckPromise) return identityCheckPromise;
    if (!identityCacheKey) {
      identityCheckPromise = runIdentityCheck();
      return identityCheckPromise;
    }

    const now = Date.now();
    const cached = sharedIdentityChecks.get(identityCacheKey);
    if (cached && now - cached.verifiedAt < SHARED_IDENTITY_CACHE_TTL_MS) {
      identityCheckPromise = cached.promise;
      return identityCheckPromise;
    }

    const promise = runIdentityCheck();
    identityCheckPromise = promise;
    sharedIdentityChecks.set(identityCacheKey, { verifiedAt: now, promise });
    void promise.catch(() => {
      if (sharedIdentityChecks.get(identityCacheKey)?.promise === promise) {
        sharedIdentityChecks.delete(identityCacheKey);
      }
    });
    return identityCheckPromise;
  };

  // Prisma model operations return lazy PrismaPromise objects. Keep that
  // contract intact: Prisma's array $transaction API relies on
  // requestTransaction() being present before the promise is awaited.
  const promiseProxyCache = new WeakMap<object, object>();
  const wrapPrismaPromise = (promise: object): object => {
    const cached = promiseProxyCache.get(promise);
    if (cached) return cached;
    const thenMethod = Reflect.get(promise, "then", promise);
    if (typeof thenMethod !== "function") return promise;

    let guardedPromise: object;
    guardedPromise = new Proxy(promise, {
      get(target, property) {
        if (property === "then") {
          return (onFulfilled?: unknown, onRejected?: unknown) =>
            ensureIdentity().then(
              () => Reflect.apply(thenMethod, target, [onFulfilled, onRejected]),
              onRejected as ((reason: unknown) => unknown) | undefined,
            );
        }
        if (property === "catch") {
          return (onRejected?: unknown) =>
            Reflect.get(guardedPromise, "then")?.(undefined, onRejected);
        }
        if (property === "finally") {
          return (onFinally?: unknown) =>
            Reflect.get(guardedPromise, "then")(
              (value: unknown) =>
                Promise.resolve(typeof onFinally === "function" ? onFinally() : undefined)
                  .then(() => value),
              (reason: unknown) =>
                Promise.resolve(typeof onFinally === "function" ? onFinally() : undefined)
                  .then(() => { throw reason; }),
            );
        }
        if (property === "requestTransaction") {
          const requestTransaction = Reflect.get(target, property, target);
          if (typeof requestTransaction !== "function") return requestTransaction;
          return (...args: unknown[]) => {
            const transactionPromise = Reflect.apply(requestTransaction, target, args);
            return transactionPromise && typeof transactionPromise === "object"
              ? wrapPrismaPromise(transactionPromise)
              : transactionPromise;
          };
        }
        return Reflect.get(target, property, target);
      },
    });
    promiseProxyCache.set(promise, guardedPromise);
    return guardedPromise;
  };

  // Prisma model APIs are nested delegates (client.user.findMany()), not
  // root-level client functions. Guard their lazy PrismaPromise at await time.
  const wrapDelegate = (delegate: object): object => {
    const cached = delegateProxyCache.get(delegate);
    if (cached) return cached;

    const guardedDelegate = new Proxy(delegate, {
      get(target, property) {
        const value = Reflect.get(target, property, target);
        if (typeof value !== "function") return value;

        return (...args: unknown[]) => {
          const result = Reflect.apply(value, target, args);
          return result && typeof result === "object"
            ? wrapPrismaPromise(result)
            : result;
        };
      },
    });
    delegateProxyCache.set(delegate, guardedDelegate);
    return guardedDelegate;
  };

  const guardedClient = new Proxy(client, {
    get(target, property) {
      const value = Reflect.get(target, property, target);

      if (property === "$transaction" && typeof value === "function") {
        return async (...args: unknown[]) => {
          // Verify the root client before Prisma opens either transaction form.
          // Array transactions retain their lazy PrismaPromise/requestTransaction
          // contract; interactive callbacks receive a separately guarded tx
          // client so identity is checked on the transaction connection too.
          await ensureIdentity();
          const callback = args[0];
          if (typeof callback === "function") {
            const guardedCallback = (transactionClient: object) =>
              Reflect.apply(
                callback,
                undefined,
                [withIdentityGuard(
                  transactionClient,
                  expectedSystemIdentifier,
                  expectedDatabaseOid,
                  label,
                )],
              );
            return Reflect.apply(value, target, [guardedCallback, ...args.slice(1)]);
          }
          return Reflect.apply(value, target, args);
        };
      }

      if (
        typeof property === "string" &&
        (property === "$queryRaw" ||
          property === "$queryRawUnsafe" ||
          property === "$executeRaw" ||
          property === "$executeRawUnsafe") &&
        typeof value === "function"
      ) {
        return (...args: unknown[]) =>
          wrapPrismaPromise(Reflect.apply(value, target, args) as object);
      }

      // Preserve Prisma extensions while ensuring the returned client is
      // guarded independently. The common application path does not need
      // extensions, but this prevents an accidental guard escape.
      if (property === "$extends" && typeof value === "function") {
        return (...args: unknown[]) =>
          withIdentityGuard(
            Reflect.apply(value, target, args) as object,
            expectedSystemIdentifier,
            expectedDatabaseOid,
            label,
          );
      }

      if (
        value !== null &&
        typeof value === "object" &&
        typeof property === "string" &&
        !property.startsWith("$")
      ) {
        return wrapDelegate(value);
      }

      return value;
    },
  });

  return guardedClient;
}

/** Shared factories used by OpenNext and the isolated local Workerd proof. */
export function createAppWorkerClientResolver() {
  return createRequestScopedClientResolver<AppPrismaClient, WorkerDatabaseEnv>(
    (_requestKey, env) => {
      const connectionString = env.DATABASE_URL;
      if (!connectionString) {
        throw new Error("Missing Cloudflare Worker secret: DATABASE_URL");
      }
      const expectedDatabaseOid = requireExpectedDatabaseOid(env.HEAVIX_APP_PREVIEW_DATABASE_OID, "App");
      const client = new AppPrismaClient({
        adapter: new PrismaPostgresAdapter({ connectionString }),
        log: ["error", "warn"],
      });
      return withIdentityGuard(
        client, EXPECTED_APP_SYSTEM_IDENTIFIER, expectedDatabaseOid, "App",
        `app:${EXPECTED_APP_SYSTEM_IDENTIFIER}:${expectedDatabaseOid}`,
      );
    },
  );
}

export function createStoreWorkerClientResolver() {
  return createRequestScopedClientResolver<StorePrismaClient, WorkerDatabaseEnv>(
    (_requestKey, env) => {
      const connectionString = env.STORE_DATABASE_URL;
      if (!connectionString) {
        throw new Error("Missing Cloudflare Worker secret: STORE_DATABASE_URL");
      }
      const expectedDatabaseOid = requireExpectedDatabaseOid(env.HEAVIX_STORE_PREVIEW_DATABASE_OID, "Store");
      const client = new StorePrismaClient({
        adapter: new PrismaPostgresAdapter({ connectionString }),
        log: ["error", "warn"],
      });
      return withIdentityGuard(
        client, EXPECTED_STORE_SYSTEM_IDENTIFIER, expectedDatabaseOid, "Store",
        `store:${EXPECTED_STORE_SYSTEM_IDENTIFIER}:${expectedDatabaseOid}`,
      );
    },
  );
}

export type { AppPrismaClient, StorePrismaClient };

import { cookies } from "next/headers";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { hashSessionToken } from "@/lib/session-token";
import { deriveAdminAccess } from "@/lib/admin-access";

export const USER_COOKIE = "heavix-user";
const USER_SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const isProd = process.env.NODE_ENV === "production";

export async function createUserSession(userId: string): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + USER_SESSION_MAX_AGE * 1000);

  // Persist only the digest. The raw bearer exists only in the HttpOnly cookie.
  await db.session.create({
    data: { userId, token: tokenHash, expiresAt },
  });

  const store = await cookies();
  store.set(USER_COOKIE, rawToken, {
    httpOnly: true, sameSite: "lax", secure: isProd,
    maxAge: USER_SESSION_MAX_AGE, path: "/",
  });
}

export async function destroyUserSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(USER_COOKIE)?.value;
  if (token) {
    try {
      const tokenHash = hashSessionToken(token);
      // Delete both forms so legacy raw-token sessions are also revoked.
      await db.session.deleteMany({
        where: { token: { in: [tokenHash, token] } },
      });
    } catch {
      /* cookie is still cleared; server auth remains fail-closed */
    }
  }
  store.delete(USER_COOKIE);
}

/**
 * Canonical identity contract:
 * USER_COOKIE -> Session.token -> Session.userId -> User.
 * No legacy admin cookie, legacy admin session table, synthetic
 * ADMIN identity, or credential-pair fallback exists in this path.
 */
export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(USER_COOKIE)?.value;
  if (!token) return null;

  try {
    const tokenHash = hashSessionToken(token);
    let session = await db.session.findUnique({
      where: { token: tokenHash },
      include: { user: true },
    });

    // Backward compatibility: existing sessions were persisted as raw
    // tokens. Resolve those once, then migrate their DB value to the digest.
    if (!session) {
      session = await db.session.findUnique({
        where: { token },
        include: { user: true },
      });
      if (session) {
        const migration = await db.session.updateMany({
          where: { id: session.id, token },
          data: { token: tokenHash },
        });
        if (migration.count === 0) {
          // Another concurrent request may have migrated the row first.
          // Re-read by digest; if no hashed row exists, fail closed.
          session = await db.session.findUnique({
            where: { token: tokenHash },
            include: { user: true },
          });
        }
      }
    }

    if (!session) return null;

    if (session.expiresAt.getTime() < Date.now()) {
      await db.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }
    // Authentication is valid only for explicitly ACTIVE accounts.
    // PENDING, BLOCKED, and any unknown status must not inherit a session.
    if (session.user.status !== "ACTIVE") {
      await db.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }
    return session.user;
  } catch {
    return null;
  }
}

/**
 * Resolve the authenticated user, ADMIN role, and effective RBAC permissions
 * in one database roundtrip for admin layout/navigation requests.
 *
 * The nested access data is loaded only for these admin entry points; the
 * general getCurrentUser() path stays narrow for ordinary application routes.
 */
export async function getCurrentUserWithAdminAccess() {
  const store = await cookies();
  const token = store.get(USER_COOKIE)?.value;
  if (!token) return null;

  try {
    const tokenHash = hashSessionToken(token);
    const include = {
      user: {
        include: {
          userRoles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: { select: { key: true } } },
                  },
                },
              },
            },
          },
        },
      },
    } as const;

    let session = await db.session.findUnique({
      where: { token: tokenHash },
      include,
    });

    // Preserve the one-time migration path for legacy raw-token sessions.
    if (!session) {
      session = await db.session.findUnique({ where: { token }, include });
      if (session) {
        const migration = await db.session.updateMany({
          where: { id: session.id, token },
          data: { token: tokenHash },
        });
        if (migration.count === 0) {
          session = await db.session.findUnique({
            where: { token: tokenHash },
            include,
          });
        }
      }
    }

    if (!session) return null;
    if (session.expiresAt.getTime() < Date.now() || session.user.status !== "ACTIVE") {
      await db.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }

    const { userRoles, ...user } = session.user;
    return { user, ...deriveAdminAccess(userRoles) };
  } catch {
    return null;
  }
}

export async function getCurrentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

// ─────────────────────────────────────────────────────────────
// Backward-compat wrappers — delegate to the canonical user-session path.
//
// These exist so that the 30+ admin/api routes that still call
// `isAuthenticated()` / `destroySession()` keep compiling after R45-16
// removed the legacy admin-session-backed implementations. They MUST NOT
// be re-implemented as independent admin paths — they are pure aliases.
//
// Contract:
//   isAuthenticated() === (await getCurrentUser()) !== null
//   destroySession()  === destroyUserSession()
// ─────────────────────────────────────────────────────────────
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser();
  return user !== null;
}

export async function destroySession(): Promise<void> {
  await destroyUserSession();
}

/**
 * Disposable-fixture proof for a tightly allowlisted App + Store logical export.
 *
 * This is NOT a full PostgreSQL backup and is not imported by application routes.
 * It only touches four explicitly named local CI databases and never contacts
 * Preview or Production. The export key is ephemeral and remains in memory.
 */
import assert from 'node:assert/strict';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from 'node:crypto';
import { PrismaClient as AppPrismaClient } from '@prisma/client';
import { PrismaClient as StorePrismaClient } from '../../src/lib/generated/store-client';

const FORMAT_VERSION = 'heavix-logical-export/v1';
const ALGORITHM = 'AES-256-GCM';
const PAGE_SIZE = 100;
const MAX_ROWS_PER_MODEL = 5_000;
const MAX_PLAINTEXT_BYTES = 25 * 1024 * 1024;

const APP_BRAND_SELECT = {
  id: true,
  name: true,
  nameEn: true,
  shortName: true,
  slug: true,
  logoUrl: true,
  website: true,
  country: true,
  description: true,
  featured: true,
  active: true,
  status: true,
  type: true,
  verification: true,
  manufacturer: true,
  foundedYear: true,
  sortOrder: true,
} as const;

const STORE_CAR_MODEL_SELECT = {
  id: true,
  brand: true,
  model: true,
  yearFrom: true,
  yearTo: true,
  type: true,
} as const;

type BrandRow = {
  id: string;
  name: string;
  nameEn: string | null;
  shortName: string | null;
  slug: string;
  logoUrl: string | null;
  website: string | null;
  country: string | null;
  description: string | null;
  featured: boolean;
  active: boolean;
  status: string;
  type: string | null;
  verification: string;
  manufacturer: string | null;
  foundedYear: number | null;
  sortOrder: number;
};

type CarModelRow = {
  id: string;
  brand: string;
  model: string;
  yearFrom: number;
  yearTo: number;
  type: string;
};

type LogicalPayload = {
  formatVersion: string;
  createdAt: string;
  app: { snapshotAt: string; brands: BrandRow[] };
  store: { snapshotAt: string; carModels: CarModelRow[] };
};

type EncryptedBundle = {
  formatVersion: string;
  algorithm: string;
  nonce: string;
  authTag: string;
  ciphertext: string;
  sha256: string;
};

function assertLocalDatabaseUrl(raw: string | undefined, expectedName: string, label: string): string {
  assert.ok(raw, label + ' database URL is required');
  const parsed = new URL(raw);
  assert.equal(parsed.protocol, 'postgresql:', label + ' must use PostgreSQL');
  assert.ok(
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1',
    label + ' must point to a local disposable PostgreSQL service',
  );
  assert.equal(parsed.pathname.replace(/^\/+/, ''), expectedName, label + ' database name mismatch');
  return raw;
}

function findManyOnly<T extends { findMany: (...args: any[]) => any }>(delegate: T): Pick<T, 'findMany'> {
  return new Proxy(Object.create(null), {
    get(_target, property) {
      if (property === 'findMany') return delegate.findMany.bind(delegate);
      throw new Error('Logical export read-only facade blocks operation: ' + String(property));
    },
    set() {
      throw new Error('Logical export read-only facade is immutable');
    },
  }) as Pick<T, 'findMany'>;
}

function assertReadOnlyFacade(facade: Record<string, any>, modelName: string): void {
  assert.deepEqual(Object.keys(facade), [modelName]);
  const delegate = facade[modelName];
  for (const blocked of ['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany', '$queryRaw', '$executeRaw', '$queryRawUnsafe', '$executeRawUnsafe']) {
    assert.throws(() => Reflect.get(delegate, blocked), /blocks operation/);
  }
  assert.equal(facade.$queryRaw, undefined);
  assert.equal(facade.$executeRaw, undefined);
  assert.equal(facade.$transaction, undefined);
}

async function readAllPages<T extends { id: string }>(
  fetchPage: (cursor: string | undefined, take: number) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;

  for (;;) {
    const take = Math.min(PAGE_SIZE, MAX_ROWS_PER_MODEL - rows.length + 1);
    const page = await fetchPage(cursor, take);
    assert.ok(Array.isArray(page), 'Prisma page must be an array');
    let previous = cursor;
    for (const row of page) {
      assert.ok(row && typeof row.id === 'string' && row.id.length > 0, 'Every exported row needs a string ID');
      if (previous !== undefined) assert.ok(row.id > previous, 'Pagination must be strictly ordered by unique ID');
      previous = row.id;
    }
    rows.push(...page);
    assert.ok(rows.length <= MAX_ROWS_PER_MODEL, 'Logical export row limit exceeded');
    if (page.length < take) return rows;
    cursor = page[page.length - 1].id;
  }
}

async function exportAppSnapshot(client: AppPrismaClient): Promise<LogicalPayload['app']> {
  return client.$transaction(async (tx) => {
    const reader = Object.freeze({ brand: findManyOnly(tx.brand) });
    assertReadOnlyFacade(reader, 'brand');
    const brands = await readAllPages<BrandRow>((cursor, take) =>
      reader.brand.findMany({
        where: cursor ? { id: { gt: cursor } } : undefined,
        orderBy: { id: 'asc' },
        take,
        select: APP_BRAND_SELECT,
      }),
    );
    return { snapshotAt: new Date().toISOString(), brands };
  }, { isolationLevel: 'RepeatableRead', timeout: 60_000 });
}

async function exportStoreSnapshot(client: StorePrismaClient): Promise<LogicalPayload['store']> {
  return client.$transaction(async (tx) => {
    const reader = Object.freeze({ carModel: findManyOnly(tx.carModel) });
    assertReadOnlyFacade(reader, 'carModel');
    const carModels = await readAllPages<CarModelRow>((cursor, take) =>
      reader.carModel.findMany({
        where: cursor ? { id: { gt: cursor } } : undefined,
        orderBy: { id: 'asc' },
        take,
        select: STORE_CAR_MODEL_SELECT,
      }),
    );
    return { snapshotAt: new Date().toISOString(), carModels };
  }, { isolationLevel: 'RepeatableRead', timeout: 60_000 });
}

function canonicalize(value: any): any {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function assertExactKeys(value: any, expected: string[], label: string): void {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), label + ' must be an object');
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), label + ' contains unexpected or missing fields');
}

function assertNullableString(value: unknown, label: string): void {
  if (value !== null) assert.ok(typeof value === 'string' && value.length <= 10_000, label + ' must be null or a bounded string');
}

function validatePayload(payload: any): asserts payload is LogicalPayload {
  assertExactKeys(payload, ['formatVersion', 'createdAt', 'app', 'store'], 'payload');
  assert.equal(payload.formatVersion, FORMAT_VERSION);
  assert.ok(typeof payload.createdAt === 'string' && Number.isFinite(Date.parse(payload.createdAt)));
  assertExactKeys(payload.app, ['snapshotAt', 'brands'], 'App snapshot');
  assertExactKeys(payload.store, ['snapshotAt', 'carModels'], 'Store snapshot');
  assert.ok(Number.isFinite(Date.parse(payload.app.snapshotAt)));
  assert.ok(Number.isFinite(Date.parse(payload.store.snapshotAt)));
  assert.ok(Array.isArray(payload.app.brands) && payload.app.brands.length <= MAX_ROWS_PER_MODEL);
  assert.ok(Array.isArray(payload.store.carModels) && payload.store.carModels.length <= MAX_ROWS_PER_MODEL);

  const brandIds = new Set<string>();
  const brandSlugs = new Set<string>();
  const brandKeys = Object.keys(APP_BRAND_SELECT);
  for (const row of payload.app.brands) {
    assertExactKeys(row, brandKeys, 'App Brand row');
    assert.ok(typeof row.id === 'string' && row.id.length > 0);
    assert.ok(typeof row.name === 'string' && row.name.length <= 10_000);
    assert.ok(typeof row.slug === 'string' && row.slug.length > 0 && row.slug.length <= 10_000);
    for (const key of ['nameEn', 'shortName', 'logoUrl', 'website', 'country', 'description', 'type', 'manufacturer']) {
      assertNullableString(row[key], 'Brand.' + key);
    }
    assert.ok(typeof row.featured === 'boolean' && typeof row.active === 'boolean');
    assert.ok(typeof row.status === 'string' && typeof row.verification === 'string');
    assert.ok(row.foundedYear === null || Number.isInteger(row.foundedYear));
    assert.ok(Number.isInteger(row.sortOrder));
    assert.ok(!brandIds.has(row.id) && !brandSlugs.has(row.slug), 'Duplicate Brand ID or slug');
    brandIds.add(row.id);
    brandSlugs.add(row.slug);
  }

  const carModelIds = new Set<string>();
  for (const row of payload.store.carModels) {
    assertExactKeys(row, Object.keys(STORE_CAR_MODEL_SELECT), 'Store CarModel row');
    assert.ok(typeof row.id === 'string' && row.id.length > 0);
    for (const key of ['brand', 'model', 'type']) {
      assert.ok(typeof row[key] === 'string' && row[key].length <= 10_000);
    }
    assert.ok(Number.isInteger(row.yearFrom) && Number.isInteger(row.yearTo));
    assert.ok(!carModelIds.has(row.id), 'Duplicate Store CarModel ID');
    carModelIds.add(row.id);
  }

  assert.ok(Buffer.byteLength(canonicalJson(payload), 'utf8') <= MAX_PLAINTEXT_BYTES, 'Logical export byte limit exceeded');
}

function encryptPayload(payload: LogicalPayload, key: Buffer): EncryptedBundle {
  assert.equal(key.length, 32, 'AES-256 key must be exactly 32 bytes');
  const plaintext = Buffer.from(canonicalJson(payload), 'utf8');
  assert.ok(plaintext.length <= MAX_PLAINTEXT_BYTES, 'Logical export byte limit exceeded');
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(FORMAT_VERSION, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return {
    formatVersion: FORMAT_VERSION,
    algorithm: ALGORITHM,
    nonce: nonce.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
    sha256: createHash('sha256').update(ciphertext).digest('hex'),
  };
}

function decodeBase64(value: string, label: string): Buffer {
  assert.ok(typeof value === 'string' && value.length > 0, label + ' is required');
  const decoded = Buffer.from(value, 'base64');
  assert.equal(decoded.toString('base64'), value, label + ' must be canonical base64');
  return decoded;
}

function decryptBundle(bundle: EncryptedBundle, key: Buffer): LogicalPayload {
  assertExactKeys(bundle, ['formatVersion', 'algorithm', 'nonce', 'authTag', 'ciphertext', 'sha256'], 'encrypted bundle');
  assert.equal(bundle.formatVersion, FORMAT_VERSION);
  assert.equal(bundle.algorithm, ALGORITHM);
  assert.equal(key.length, 32);
  const nonce = decodeBase64(bundle.nonce, 'nonce');
  const authTag = decodeBase64(bundle.authTag, 'authTag');
  const ciphertext = decodeBase64(bundle.ciphertext, 'ciphertext');
  assert.equal(nonce.length, 12);
  assert.equal(authTag.length, 16);
  assert.ok(ciphertext.length <= MAX_PLAINTEXT_BYTES);
  assert.equal(createHash('sha256').update(ciphertext).digest('hex'), bundle.sha256, 'Ciphertext checksum mismatch');
  const decipher = createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAAD(Buffer.from(FORMAT_VERSION, 'utf8'));
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  assert.ok(plaintext.length <= MAX_PLAINTEXT_BYTES);
  const payload = JSON.parse(plaintext.toString('utf8'));
  validatePayload(payload);
  return payload;
}

async function restoreIntoDisposableTargets(
  app: AppPrismaClient,
  store: StorePrismaClient,
  payload: LogicalPayload,
): Promise<{ appBrands: number; storeCarModels: number }> {
  const [existingBrands, existingCarModels] = await Promise.all([
    app.brand.count(),
    store.carModel.count(),
  ]);
  assert.equal(existingBrands, 0, 'App restore target Brand table must be empty');
  assert.equal(existingCarModels, 0, 'Store restore target CarModel table must be empty');

  const appResult = await app.$transaction(
    (tx) => tx.brand.createMany({ data: payload.app.brands }),
    { isolationLevel: 'Serializable', timeout: 60_000 },
  );
  // App and Store are different databases: there is deliberately no claim of
  // cross-database atomicity. A Store failure means discard both disposable
  // targets and repeat the proof; this is not a production cutover procedure.
  const storeResult = await store.$transaction(
    (tx) => tx.carModel.createMany({ data: payload.store.carModels }),
    { isolationLevel: 'Serializable', timeout: 60_000 },
  );
  return { appBrands: appResult.count, storeCarModels: storeResult.count };
}

async function main(): Promise<void> {
  assert.equal(process.env.HEAVIX_RUN_LOGICAL_EXPORT_PROOF, '1', 'Explicit CI proof opt-in is required');
  const appUrl = assertLocalDatabaseUrl(process.env.DATABASE_URL, 'heavix_test', 'App source');
  const storeUrl = assertLocalDatabaseUrl(process.env.STORE_DATABASE_URL, 'heavix_store_test', 'Store source');
  const appRestoreUrl = assertLocalDatabaseUrl(
    process.env.LOGICAL_EXPORT_RESTORE_DATABASE_URL,
    'heavix_export_restore_test',
    'App restore target',
  );
  const storeRestoreUrl = assertLocalDatabaseUrl(
    process.env.LOGICAL_EXPORT_RESTORE_STORE_DATABASE_URL,
    'heavix_export_store_restore_test',
    'Store restore target',
  );

  const app = new AppPrismaClient({ datasources: { db: { url: appUrl } } });
  const store = new StorePrismaClient({ datasources: { db: { url: storeUrl } } });
  const appRestore = new AppPrismaClient({ datasources: { db: { url: appRestoreUrl } } });
  const storeRestore = new StorePrismaClient({ datasources: { db: { url: storeRestoreUrl } } });
  let fixtureBrandId: string | undefined;
  let fixtureCarModelId: string | undefined;

  try {
    const fixtureSuffix = randomUUID();
    const fixtureBrand = await app.brand.create({
      data: {
        name: 'HEAVIX logical export fixture',
        slug: 'heavix-logical-export-' + fixtureSuffix,
        description: 'Disposable CI-only fixture',
        status: 'ACTIVE',
        active: true,
      },
      select: { id: true },
    });
    fixtureBrandId = fixtureBrand.id;

    const fixtureCarModel = await store.carModel.create({
      data: {
        brand: 'HEAVIX fixture',
        model: 'Logical Export Proof',
        yearFrom: 2020,
        yearTo: 2026,
        type: 'HEAVY',
      },
      select: { id: true },
    });
    fixtureCarModelId = fixtureCarModel.id;

    const [appSnapshot, storeSnapshot] = await Promise.all([
      exportAppSnapshot(app),
      exportStoreSnapshot(store),
    ]);
    const payload: LogicalPayload = {
      formatVersion: FORMAT_VERSION,
      createdAt: new Date().toISOString(),
      app: appSnapshot,
      store: storeSnapshot,
    };
    validatePayload(payload);
    assert.ok(payload.app.brands.some((row) => row.id === fixtureBrandId));
    assert.ok(payload.store.carModels.some((row) => row.id === fixtureCarModelId));

    const key = randomBytes(32);
    const bundle = encryptPayload(payload, key);
    const decoded = decryptBundle(bundle, key);
    assert.deepEqual(canonicalize(decoded), canonicalize(payload));

    const tampered = { ...bundle, ciphertext: bundle.ciphertext.slice(0, -4) + 'AAAA' };
    assert.throws(() => decryptBundle(tampered, key));

    const restored = await restoreIntoDisposableTargets(appRestore, storeRestore, decoded);
    assert.equal(restored.appBrands, payload.app.brands.length);
    assert.equal(restored.storeCarModels, payload.store.carModels.length);

    const [restoredBrands, restoredCarModels] = await Promise.all([
      appRestore.brand.findMany({ orderBy: { id: 'asc' }, select: APP_BRAND_SELECT }),
      storeRestore.carModel.findMany({ orderBy: { id: 'asc' }, select: STORE_CAR_MODEL_SELECT }),
    ]);
    assert.deepEqual(canonicalize(restoredBrands), canonicalize(payload.app.brands));
    assert.deepEqual(canonicalize(restoredCarModels), canonicalize(payload.store.carModels));

    console.log(JSON.stringify({
      result: 'PASS',
      formatVersion: FORMAT_VERSION,
      algorithm: ALGORITHM,
      prismaClientVersion: '6.19.3',
      appBrandRows: restored.appBrands,
      storeCarModelRows: restored.storeCarModels,
      pageSize: PAGE_SIZE,
      maxRowsPerModel: MAX_ROWS_PER_MODEL,
      maxPlaintextBytes: MAX_PLAINTEXT_BYTES,
      readOnlyFacade: 'PASS — only fixed model.findMany is exposed; writes/raw/unsafe operations are blocked',
      sourceSnapshotSemantics: 'RepeatableRead per database; App and Store snapshots are separate and not globally atomic',
      restore: 'PASS — imported into empty disposable PostgreSQL targets and compared row-for-row',
      encryption: 'PASS — AES-256-GCM decrypt/authentication and SHA-256 tamper check',
      keyHandling: 'ephemeral in-memory key; no key or row data emitted',
    }, null, 2));
  } finally {
    if (fixtureBrandId) await app.brand.deleteMany({ where: { id: fixtureBrandId } }).catch(() => undefined);
    if (fixtureCarModelId) await store.carModel.deleteMany({ where: { id: fixtureCarModelId } }).catch(() => undefined);
    await Promise.allSettled([
      app.$disconnect(),
      store.$disconnect(),
      appRestore.$disconnect(),
      storeRestore.$disconnect(),
    ]);
  }
}

main().catch((error) => {
  console.error('FAIL: Prisma logical export disposable-fixture proof');
  console.error(error instanceof Error ? error.message : 'Unknown failure');
  process.exitCode = 1;
});

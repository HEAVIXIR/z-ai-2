import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * HEAVIX Integration Preview OpenNext configuration.
 *
 * The homepage already uses Next.js unstable_cache + revalidateTag, but the
 * default Cloudflare adapter config uses dummy cache overrides. That made
 * the cache wrappers ineffective in the deployed Worker and caused repeated
 * PostgreSQL round-trips on every homepage request.
 *
 * Use Preview-only Cloudflare Free-compatible bindings:
 * - Workers KV for the Incremental/Data Cache.
 * - D1 for strongly consistent Next.js tag invalidation metadata.
 * - The direct revalidation queue is configured only as a Preview
 *   experiment. Its deployed-Worker runtime contract is not yet proven;
 *   adapter warnings describe direct mode as unsuitable for production.
 *   Do not treat successful builds or cache object writes as proof that
 *   revalidateTag round-trips correctly. Before enabling shared Integration
 *   or Production, prove the queue contract and provision isolated bindings.
 *
 * Cloudflare release builds explicitly use Webpack + async WebAssembly for
 * the generated Prisma Worker clients. Turbopack remains an opt-in diagnostic;
 * it is not the release default.
 */
const openNextConfig = {
  ...defineCloudflareConfig({
    incrementalCache: kvIncrementalCache,
    tagCache: d1NextTagCache,
    queue: "direct",
  }),
  buildCommand: 'ulimit -n 4096 2>/dev/null || true; echo "HEAVIX_NOFILE_SOFT=$(ulimit -Sn) HARD=$(ulimit -Hn)"; node scripts/patch-next-nft-concurrency.cjs && UV_THREADPOOL_SIZE=4 HEAVIX_NEXT_BUNDLER=webpack node scripts/cloudflare-next-build-diagnostics.mjs',
};

export default openNextConfig;

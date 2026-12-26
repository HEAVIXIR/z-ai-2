import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * HEAVIX OpenNext adapter configuration.
 *
 * Cloudflare release builds explicitly use Webpack + async WebAssembly for
 * the generated Prisma Worker clients. This exact Next.js 16.4.5 runtime
 * profile previously completed an OpenNext build and emitted worker.js.
 * Turbopack remains an opt-in diagnostic only; it is not the release default.
 *
 * Preview uses the existing free-tier KV namespace for incremental data
 * caching and the existing Preview-only D1 database for tag invalidation.
 * The memory queue is limited to this low-traffic Preview Worker and
 * deduplicates revalidation requests per isolate.
 */
const openNextConfig = {
  ...defineCloudflareConfig({
    incrementalCache: kvIncrementalCache,
    tagCache: d1NextTagCache,
    queue: memoryQueue,
  }),
  buildCommand: 'ulimit -n 4096 2>/dev/null || true; echo "HEAVIX_NOFILE_SOFT=$(ulimit -Sn) HARD=$(ulimit -Hn)"; node scripts/patch-next-nft-concurrency.cjs && NODE_OPTIONS=--max-old-space-size=3072 UV_THREADPOOL_SIZE=4 HEAVIX_NEXT_BUNDLER=webpack node scripts/cloudflare-next-build-diagnostics.mjs',
};

export default openNextConfig;

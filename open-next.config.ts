import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import kvNextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/kv-next-tag-cache";

/**
 * HEAVIX OpenNext adapter configuration.
 *
 * Cloudflare release builds explicitly use Webpack + async WebAssembly for
 * the generated Prisma Worker clients. This exact Next.js 16.4.5 runtime
 * profile previously completed an OpenNext build and emitted worker.js.
 * Turbopack remains an opt-in diagnostic only; it is not the release default.
 *
 * Preview uses the already-provisioned free-tier KV namespaces for the
 * incremental data cache and tag invalidation. KV tag invalidation is
 * eventually consistent (up to 60 seconds); this is acceptable for the
 * low-frequency Preview taxonomy cache and is not configured for Production.
 * The memory queue is intentionally Preview-only and deduplicates per isolate.
 */
const openNextConfig = {
  ...defineCloudflareConfig({
    incrementalCache: kvIncrementalCache,
    tagCache: kvNextTagCache,
    queue: memoryQueue,
  }),
  buildCommand: 'ulimit -n 4096 2>/dev/null || true; echo "HEAVIX_NOFILE_SOFT=$(ulimit -Sn) HARD=$(ulimit -Hn)"; node scripts/patch-next-nft-concurrency.cjs && UV_THREADPOOL_SIZE=4 HEAVIX_NEXT_BUNDLER=webpack node scripts/cloudflare-next-build-diagnostics.mjs',
};

export default openNextConfig;

import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import doShardedTagCache from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";

/**
 * Next data cache on Cloudflare (see https://opennext.js.org/cloudflare/caching):
 * - entries (ISR pages, unstable_cache catalog/product detail) live in R2, with a per-colo Cache API layer in front;
 * - tags (revalidateTag("products") after admin writes) live in a Durable Object, not D1, so cache checks do not
 *   spend the D1 daily read quota the backend depends on;
 * - time-based revalidation runs in the same Worker through the WORKER_SELF_REFERENCE binding.
 */
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "short-lived" }),
  tagCache: doShardedTagCache({ baseShardSize: 1 }),
  queue: memoryQueue,
});

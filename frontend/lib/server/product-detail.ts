import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  getProductById,
  PRODUCTS_CACHE_SECONDS,
  PRODUCTS_CACHE_TAG,
} from "@/lib/admin/product-store";
import { backendFetch } from "@/lib/backend/client";
import { mapProductDetail } from "@/lib/backend/map-product";
import type { Product } from "@/lib/types/product";

/**
 * Product detail shared by the public API route and the server-rendered product page.
 * Kept in the shared Next data cache (keyed by id, expired by admin product writes) and memoized
 * per request so generateMetadata and the page only resolve it once.
 * Errors, including the backend 404, are thrown and therefore never cached.
 */
export const getProductDetail = cache(
  unstable_cache(loadProductDetail, ["product-detail-v1"], {
    tags: [PRODUCTS_CACHE_TAG],
    revalidate: PRODUCTS_CACHE_SECONDS,
  }),
);

async function loadProductDetail(id: string): Promise<Product | null> {
  const cleanId = id?.trim();
  if (!cleanId) return null;

  const data = await getProductById(cleanId);
  if (!data) return null;

  // If installation_preview is empty, check /installation sub-endpoint for real jobsite photos
  if (data.id && (!data.installation_preview || data.installation_preview.length === 0)) {
    try {
      const installData = await backendFetch<{
        items?: Array<{ url: string; type: string }>;
      }>(`/products/locks/${encodeURIComponent(data.id)}/installation`);
      if (installData?.items && installData.items.length > 0) {
        data.installation_preview = installData.items
          .filter((item) => item.type === "image" && Boolean(item.url))
          .map((item) => item.url);
      }
    } catch {
      // Soft-fail: product might not have an installation record
    }
  }

  return mapProductDetail(data);
}

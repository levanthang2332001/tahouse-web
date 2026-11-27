import { backendFetch } from "@/lib/backend/client";
import { slugify } from "@/lib/utils";
import { resolveBrandLogo } from "@/lib/admin/brand-logo";
import { fetchRemoteProducts } from "@/lib/admin/product-store";
import type { Brand } from "@/lib/types/product";

export interface CustomBrand {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  updatedAt?: string;
}

/**
 * Get unified list of all brands directly from the backend database with product counts.
 * Throws when the backend brand list cannot be loaded, so callers never mistake an outage for "no brands".
 * Product counts are best-effort: if products fail to load, counts are 0.
 */
export async function getAllBrandsWithStats(): Promise<
  Array<CustomBrand & { productCount: number; categories?: Brand["categories"] }>
> {
  const [remoteBrands, products] = await Promise.all([
    backendFetch<Brand[]>("/brands"),
    fetchRemoteProducts().catch(() => []),
  ]);
  if (!Array.isArray(remoteBrands)) {
    throw new Error("Backend trả về danh sách thương hiệu không hợp lệ");
  }

  // Đếm sản phẩm theo brand slug và theo tên (mỗi sản phẩm chỉ +1 trong mỗi map).
  // Trước đây dùng chung một map nên brand có slug == tên viết thường bị đếm gấp đôi.
  const countBySlug: Record<string, number> = {};
  const countByName: Record<string, number> = {};
  // Số sản phẩm của từng brand trong từng category: "<brandSlug>::<categorySlug>"
  const countByBrandCategory: Record<string, number> = {};

  products.forEach((p) => {
    if (!p.brand) return;
    const slug = p.brandSlug || slugify(p.brand);
    const name = p.brand.toLowerCase();
    countBySlug[slug] = (countBySlug[slug] || 0) + 1;
    countByName[name] = (countByName[name] || 0) + 1;
    if (p.category) {
      const key = `${slug}::${p.category}`;
      countByBrandCategory[key] = (countByBrandCategory[key] || 0) + 1;
    }
  });

  const list = remoteBrands.map((rb) => {
    const slug = rb.slug || slugify(rb.name);
    const count = countBySlug[slug] || countByName[rb.name.toLowerCase()] || 0;

    return {
      id: String(rb.id || slug),
      name: rb.name,
      slug,
      logo: resolveBrandLogo(rb.logo, slug, rb.name),
      productCount: count,
      // Giữ nguyên mọi category (admin cần để chọn khi tạo sản phẩm), chỉ gắn thêm số sản phẩm
      categories: (rb.categories || []).map((category) => ({
        ...category,
        productCount: countByBrandCategory[`${slug}::${category.slug}`] || 0,
      })),
    };
  });

  // Sort descending by productCount, then alphabetical
  list.sort(
    (a, b) =>
      b.productCount - a.productCount ||
      a.name.localeCompare(b.name, "vi"),
  );

  return list;
}

// Public products API handler
import { NextRequest, NextResponse } from "next/server";
import { getMergedProducts } from "@/lib/admin/product-store";
import { mapProductListItem } from "@/lib/backend/map-product";
import { getMenuFilter, resolveProductMenu } from "@/lib/product-menu";
import { getProductMenuConfig } from "@/lib/server/product-menu";
import { normalizeSearchText } from "@/lib/utils";
import type { BrandFacet, Product, ProductsListResponse } from "@/lib/types/product";

function sortProducts(items: Product[], sortBy: string | null): Product[] {
  const sorted = [...items];
  if (sortBy === "price-asc") {
    sorted.sort(
      (a, b) =>
        (a.price ?? Number.POSITIVE_INFINITY) -
        (b.price ?? Number.POSITIVE_INFINITY),
    );
  } else if (sortBy === "price-desc") {
    sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  }
  return sorted;
}

function applyClientFilters(
  items: Product[],
  params: {
    brand?: string | null;
    search?: string | null;
    minPrice?: string | null;
    maxPrice?: string | null;
    category?: string | null;
  },
): Product[] {
  const brand = params.brand?.trim().toLowerCase();
  // Mỗi từ khóa phải có mặt (không cần đúng thứ tự), so khớp không dấu
  const searchTokens = normalizeSearchText(params.search ?? "")
    .split(" ")
    .filter(Boolean);
  const category = params.category?.trim().toLowerCase();
  const minPrice = params.minPrice ? Number(params.minPrice) : null;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : null;

  const filtered = items.filter((item) => {
    if (
      category &&
      category !== "all" &&
      item.category?.toLowerCase() !== category &&
      item.subcategory?.toLowerCase() !== category
    ) {
      return false;
    }
    if (
      brand &&
      item.brandSlug?.toLowerCase() !== brand &&
      item.brand?.toLowerCase() !== brand
    ) {
      return false;
    }
    if (searchTokens.length > 0) {
      const haystack = normalizeSearchText(
        `${item.name ?? ""} ${item.code ?? ""} ${item.brand ?? ""}`,
      );
      if (!searchTokens.every((token) => haystack.includes(token))) return false;
    }
    if (
      minPrice !== null &&
      !Number.isNaN(minPrice) &&
      (item.price ?? 0) < minPrice
    ) {
      return false;
    }
    if (
      maxPrice !== null &&
      !Number.isNaN(maxPrice) &&
      (item.price ?? Number.POSITIVE_INFINITY) > maxPrice
    ) {
      return false;
    }
    return true;
  });

  // Ưu tiên sản phẩm chứa nguyên cụm từ (vd. "bếp từ" trước "bếp điện từ"); sort ổn định nên giữ thứ tự gốc
  if (searchTokens.length > 1) {
    const phrase = searchTokens.join(" ");
    const hasPhrase = (item: Product) =>
      normalizeSearchText(`${item.name ?? ""} ${item.code ?? ""}`).includes(phrase);
    return [...filtered].sort((a, b) => Number(hasPhrase(b)) - Number(hasPhrase(a)));
  }
  return filtered;
}

function brandFacetsOf(items: Product[]): BrandFacet[] {
  const facets = new Map<string, BrandFacet>();
  for (const item of items) {
    const slug = (item.brandSlug || item.brand || "").trim().toLowerCase();
    if (!slug) continue;
    const facet = facets.get(slug) ?? { slug, name: item.brand || slug, count: 0 };
    facet.count += 1;
    facets.set(slug, facet);
  }
  return [...facets.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const page = Math.max(1, Number(params.get("page") || "1"));
    const limit = Math.max(1, Number(params.get("limit") || "21"));
    const sortBy = params.get("sortBy");
    const cat = params.get("cat")?.trim() ?? "";

    let items = await getMergedProducts();

    // Lọc theo nhóm/mục của menu do admin cấu hình
    if (cat && cat !== "all") {
      const { menu } = resolveProductMenu(await getProductMenuConfig(), items);
      const matches = getMenuFilter(menu, cat);
      if (matches) items = items.filter(matches);
    }

    // Nút thương hiệu = các hãng thực sự có sản phẩm trong mục đang xem
    const brandFacets = brandFacetsOf(items);

    items = applyClientFilters(items, {
      category: params.get("category"),
      brand: params.get("brand"),
      search: params.get("search"),
      minPrice: params.get("minPrice"),
      maxPrice: params.get("maxPrice"),
    });
    items = sortProducts(items, sortBy);

    const start = (page - 1) * limit;
    const data: ProductsListResponse = {
      items: items.slice(start, start + limit).map(mapProductListItem),
      total: items.length,
      page,
      limit,
      brandFacets,
    };

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("[GET /api/products]", error);
    const missingBackend =
      error instanceof Error && error.message.includes("BACKEND_API_URL");
    return NextResponse.json(
      {
        message: missingBackend
          ? "BACKEND_API_URL chưa được cấu hình trên môi trường deploy"
          : "Không thể tải danh sách sản phẩm",
      },
      { status: 502 },
    );
  }
}

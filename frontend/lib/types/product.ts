export interface Product {
  id: string;
  code: string;
  name: string;
  slug?: string;
  brand: string;
  /** Brand UUID (backend `brands.id`) */
  brandId?: string | null;
  brandSlug: string;
  category: string;
  categoryName: string;
  subcategory?: string;
  subcategoryName?: string;
  imageUrl: string;
  price: number | null;
  originalPrice?: number | null;
  priceRange: string;
  features: string[];
  has_variants: boolean;
  description?: string;
  shortDescription?: string;
  content?: string;
  /** Display priority (smaller first); only returned by the admin detail endpoint */
  priority?: number;
  images?: string[];
  specs?: Record<string, string>;
  technologies?: string[];
  warranty?: number;
  warrantyText?: string;
  colors?: string[];
  installationManual?: string[];
  faq?: { question: string; answer: string }[];
  options?: { name: string; values: string[] }[];
  variants?: {
    id: string;
    label: string;
    attributes: Record<string, string>;
    price: number;
    priceRange: string;
    is_default: boolean;
  }[];
  /** First installation images (public detail) */
  installation_preview?: string[];
  /** Full installation media; only returned by the admin detail endpoint */
  installation?: {
    images?: string[];
    videos?: string[];
  };
}

export interface ProductsListResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  /**
   * Hãng có sản phẩm trong mục menu đang xem (`cat`), tính trước khi lọc theo hãng/tìm kiếm/giá —
   * dùng làm danh sách nút thương hiệu. Chỉ có khi gọi `/api/products`.
   */
  brandFacets?: BrandFacet[];
}

export interface BrandFacet {
  slug: string;
  name: string;
  count: number;
}

export interface Brand {
  id: number | string;
  name: string;
  slug: string;
  logo: string;
  logoHtml?: string;
  description?: string;
  website?: string;
  country?: string;
  productCount?: number;
  /** `productCount` = số sản phẩm của brand trong category (có khi lấy từ `/api/brands`). */
  categories: { slug: string; name: string; productCount?: number }[];
}

export type ProductSortBy = "newest" | "price-asc" | "price-desc";

export interface GetProductsParams {
  page?: number;
  limit?: number;
  /** Id nhóm/mục trong menu sản phẩm (`?cat=` trên trang /products) */
  cat?: string;
  /** Lọc đúng một slug danh mục/danh mục con */
  category?: string;
  brand?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: ProductSortBy;
}

export const MAX_PRODUCT_PRICE = 70_000_000;

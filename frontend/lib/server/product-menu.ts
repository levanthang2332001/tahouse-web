import { backendFetch } from "@/lib/backend/client";
import { CATEGORY_LABELS } from "@/data/catalog-taxonomy";
import {
  DEFAULT_PRODUCT_MENU,
  readProductMenu,
  type ProductMenuConfig,
} from "@/lib/product-menu";
import type { Brand } from "@/lib/types/product";
import type { StoreSettings } from "@/lib/types/store-settings";

const MENU_CACHE_TTL_MS = 60 * 1000;

let cachedMenu: ProductMenuConfig | null = null;
let cachedAt = 0;

/** Gọi sau khi admin lưu menu để instance này dùng ngay cấu hình mới */
export function invalidateProductMenuCache(): void {
  cachedMenu = null;
  cachedAt = 0;
}

/** Cấu hình menu admin đã lưu; backend lỗi hoặc chưa có cấu hình → menu mặc định */
export async function getProductMenuConfig(): Promise<ProductMenuConfig> {
  if (cachedMenu && Date.now() - cachedAt < MENU_CACHE_TTL_MS) return cachedMenu;
  try {
    const settings = await backendFetch<StoreSettings>("/settings");
    cachedMenu = readProductMenu(settings?.productMenu);
    cachedAt = Date.now();
    return cachedMenu;
  } catch (error) {
    console.warn("[product-menu] không tải được cấu hình menu, dùng menu mặc định:", error);
    return cachedMenu ?? DEFAULT_PRODUCT_MENU;
  }
}

/** Tên hiển thị của danh mục: tên admin đặt ở thương hiệu, fallback nhãn có sẵn */
export async function getCategoryNames(): Promise<Record<string, string>> {
  const names: Record<string, string> = { ...CATEGORY_LABELS };
  try {
    const brands = await backendFetch<Brand[]>("/brands");
    for (const brand of brands ?? []) {
      for (const category of brand.categories ?? []) {
        const name = category.name?.trim();
        if (category.slug && name) names[category.slug] = name;
      }
    }
  } catch {
    // Chỉ ảnh hưởng tên mục tự sinh, không chặn trang
  }
  return names;
}

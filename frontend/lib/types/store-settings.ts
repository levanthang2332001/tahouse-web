import type { ProductMenuConfig } from "@/lib/product-menu";
/** Mirrors the backend `/settings` and `/admin/settings` contract (see /api/docs). */

export interface StorePhoneNumber {
  id?: string;
  number: string;
  label: string;
  isHotline?: boolean;
}

export interface StoreEmail {
  id?: string;
  email: string;
  label: string;
  isPrimary?: boolean;
}

export interface StoreAddress {
  id?: string;
  branchName: string;
  address: string;
  mapUrl?: string;
  isMain?: boolean;
  /** Số điện thoại riêng của chi nhánh; trống = dùng hotline chung */
  phone?: string;
  /** Ảnh của chi nhánh; ảnh đầu tiên là ảnh đại diện */
  images?: string[];
}

export interface StoreOpeningHours {
  text: string;
  weekdays?: string;
  weekend?: string;
  note?: string;
}

export interface StoreSocialLinks {
  zalo?: string;
  facebook?: string;
  youtube?: string;
  instagram?: string;
  tiktok?: string;
}

/** Fields an admin can edit (body of PUT /admin/settings) */
export interface StoreSettingsInput {
  storeName: string;
  slogan: string;
  socialLinks: StoreSocialLinks;
  phoneNumbers: StorePhoneNumber[];
  emails: StoreEmail[];
  addresses: StoreAddress[];
  openingHours: StoreOpeningHours;
  heroBanners?: string[];
  storeImages?: string[];
  /** Banner ưu đãi trên trang /products; mảng rỗng = ẩn banner */
  promoBanners?: string[];
  /** Menu danh mục trang /products; null = dùng menu mặc định */
  productMenu?: ProductMenuConfig | null;
}

export interface StoreSettings extends StoreSettingsInput {
  id: string;
  primaryPhone: string;
  primaryEmail: string;
  mainAddress: string;
  heroBanners?: string[];
  storeImages?: string[];
  promoBanners?: string[];
  updatedAt: string;
}

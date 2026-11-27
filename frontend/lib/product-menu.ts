/**
 * Menu danh mục của trang /products — cấu hình do admin chỉnh (lưu trong store settings ở backend),
 * dùng chung cho server (lọc sản phẩm) và client (vẽ menu, trang admin xem trước).
 *
 * Mô hình: nhóm (section) → mục (item) → danh sách slug danh mục (+ tùy chọn giới hạn 1 hãng).
 * - Sản phẩm thuộc một mục khi `category` hoặc `subcategory` của nó nằm trong `categories` của mục
 *   (và đúng hãng nếu mục có `brand`).
 * - Bấm tiêu đề nhóm = gộp mọi mục của nhóm, nên nhóm luôn khớp đúng các mục con.
 * - Sản phẩm không thuộc mục nào sẽ tự vào nhóm cuối "DANH MỤC MỚI" (nếu bật), nên không bao giờ bị mất.
 */

export interface ProductMenuItem {
  /** Giá trị `?cat=` trên URL; không đổi khi đổi tên để link cũ vẫn chạy */
  id: string;
  name: string;
  /** Khóa icon trong `MENU_ICON_KEYS` */
  icon?: string;
  /** Slug danh mục hoặc danh mục con của backend */
  categories: string[];
  /** Chỉ lấy sản phẩm của hãng này (slug) */
  brand?: string;
}

export interface ProductMenuSection {
  /** Giá trị `?cat=` khi bấm tiêu đề nhóm */
  id: string;
  title: string;
  icon?: string;
  items: ProductMenuItem[];
}

export interface ProductMenuConfig {
  sections: ProductMenuSection[];
  /** Tự hiện nhóm cuối cho sản phẩm chưa thuộc mục nào */
  showUnassigned: boolean;
  unassignedTitle: string;
}

export interface ResolvedMenuItem extends ProductMenuItem {
  count: number;
  /** Mục tự sinh trong nhóm "chưa xếp" */
  auto?: boolean;
}

export interface ResolvedMenuSection extends Omit<ProductMenuSection, "items"> {
  count: number;
  items: ResolvedMenuItem[];
  auto?: boolean;
}

export interface ResolvedProductMenu {
  sections: ResolvedMenuSection[];
}

export interface UnassignedCategory {
  slug: string;
  name: string;
  count: number;
}

/** Trường sản phẩm cần để xếp vào menu */
export type MenuProduct = {
  id: string;
  category?: string | null;
  subcategory?: string | null;
  brand?: string | null;
  brandSlug?: string | null;
};

export const UNASSIGNED_SECTION_ID = "extras-group";
export const MENU_ALL_ID = "all";

/** Khóa icon cho phép chọn trong admin (map sang icon lucide ở `lib/menu-icons.ts`) */
export const MENU_ICON_KEYS = [
  "box",
  "fingerprint",
  "crown",
  "door-closed",
  "columns",
  "shield",
  "hotel",
  "vault",
  "home",
  "briefcase",
  "cooking-pot",
  "flame",
  "waves",
  "microwave",
  "soup",
  "droplets",
  "fan",
  "refrigerator",
  "lightbulb",
  "wrench",
  "shirt",
  "washing-machine",
  "wine",
  "sparkles",
] as const;

const item = (
  id: string,
  name: string,
  icon: string,
  categories: string[] = [id],
  brand?: string,
): ProductMenuItem => ({ id, name, icon, categories, ...(brand ? { brand } : {}) });

/**
 * Menu mặc định (dùng khi admin chưa lưu cấu hình). Giữ nguyên các id cũ
 * (lock-parent, Smart, kitchen-group, …) để link trong footer/trang chủ vẫn đúng.
 */
export const DEFAULT_PRODUCT_MENU: ProductMenuConfig = {
  showUnassigned: true,
  unassignedTitle: "DANH MỤC MỚI",
  sections: [
    {
      id: "lock-parent",
      title: "KHÓA ĐIỆN TỬ",
      icon: "fingerprint",
      items: [
        item("dai-sanh", "Khóa đại sảnh", "crown"),
        item("cua-go", "Khóa cửa gỗ", "door-closed"),
        item("cua-kinh", "Khóa cửa kính", "door-closed"),
        item("xingfa-sat", "Khóa nhôm kính", "columns"),
        item("cua-cong", "Khóa cửa cổng", "shield"),
        item("khach-san", "Khóa khách sạn", "hotel"),
      ],
    },
    {
      id: "Smart",
      title: "KÉT SẮT THÔNG MINH",
      icon: "vault",
      items: [
        // Mỗi hãng có danh mục két riêng trên BE: Kassler = "smart", Philips = "ket-sat"
        item("ket-kassler", "Két Kassler", "vault", ["smart"]),
        item("ket-philips", "Két Philips", "vault", ["ket-sat"]),
        item("ket-mini", "Két mini", "box"),
        item("ket-gia-dinh", "Két gia đình", "home"),
        item("ket-van-phong", "Két văn phòng", "briefcase"),
      ],
    },
    {
      id: "kitchen-group",
      title: "THIẾT BỊ BẾP",
      icon: "cooking-pot",
      items: [
        item("bep-tu", "Bếp từ", "flame"),
        item("bep-dien-tu", "Bếp điện - từ", "flame"),
        item("bep-gas-am", "Bếp gas âm", "flame"),
        item("bep-tu-ket-hop-may-hut", "Bếp từ + máy hút", "waves"),
        item("may-hut-mui", "Máy hút mùi", "waves"),
        item("may-hut-ap-tuong", "Máy hút áp tường", "waves"),
        item("may-hut-dao", "Máy hút đảo", "waves"),
        item("may-hut-am-tu", "Máy hút âm tủ", "waves"),
        item("may-hut-am-tran", "Máy hút âm trần", "waves"),
        item("may-hut-classic", "Máy hút classic", "waves"),
        item("may-hut-am-ban", "Máy hút âm bàn", "waves"),
        item("lo-nuong", "Lò nướng", "microwave"),
        item("lo-vi-song", "Lò vi sóng", "microwave"),
        item("combo-lo-nuong-lo-vi-song", "Combo lò nướng / vi sóng", "microwave"),
        item("may-rua-chen", "Máy rửa chén", "soup"),
        item("thiet-bi-nha-bep", "Thiết bị nhà bếp", "cooking-pot"),
        item("chau-voi-bep", "Chậu vòi bếp", "droplets"),
        item("chau-da", "Chậu đá", "droplets"),
        item("chau-rua-chen-inox", "Chậu rửa chén inox", "droplets"),
        item("dung-cu-loc-nuoc-duoi-chau-rua", "Lọc nước dưới chậu rửa", "droplets"),
        item("phu-kien-nha-bep", "Phụ kiện nhà bếp", "box"),
      ],
    },
    {
      id: "fanlight-group",
      title: "QUẠT TRẦN ĐÈN",
      icon: "fan",
      items: [
        item("quat-tran-den-hien-dai", "Quạt trần đèn hiện đại", "fan"),
        item("quat-tran-den-giau-canh", "Quạt trần đèn giấu cánh", "fan"),
        item("quat-tran-den-trang-tri", "Quạt trần đèn trang trí", "fan"),
        item("den-op-quat-trang-tri", "Đèn ốp quạt trang trí", "lightbulb"),
      ],
    },
    {
      id: "water-group",
      title: "MÁY LỌC NƯỚC",
      icon: "droplets",
      items: [
        item("may-ro-tu-dung", "Máy lọc nước RO", "droplets"),
        item("may-dien-giai", "Máy điện giải Hydro-ion", "droplets"),
        item("may-nong-lanh", "Máy lọc nước nóng lạnh", "droplets"),
        item("may-nong-nguoi", "Máy lọc nước nóng nguội", "droplets"),
        item("may-de-gam", "Máy lọc nước để gầm", "droplets"),
        item("cay-nuoc", "Cây nước nóng lạnh", "droplets"),
      ],
    },
    {
      id: "door-group",
      title: "CỬA",
      icon: "door-closed",
      items: [
        item("cua-phang", "Cửa phẳng", "door-closed"),
        item("cua-nep-kim-loai", "Cửa nẹp kim loại", "door-closed"),
        item("cua-o-kinh", "Cửa ô kính", "door-closed"),
        item("cua-chi-noi", "Cửa chỉ nổi", "door-closed"),
        item("cua-hut-huynh", "Cửa hút huỳnh", "door-closed"),
        item("cua-vom", "Cửa vòm", "door-closed"),
        item("cua-canh-lech", "Cửa cánh lệch", "door-closed"),
        item("cua-son", "Cửa sơn", "door-closed"),
        item("cua-nhom-kinh", "Cửa nhôm kính", "door-closed"),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

const lower = (value?: string | null) => (value ?? "").trim().toLowerCase();

export function productMatchesItem(item: Pick<ProductMenuItem, "categories" | "brand">, product: MenuProduct): boolean {
  if (item.brand) {
    const brand = lower(item.brand);
    if (lower(product.brandSlug) !== brand && lower(product.brand) !== brand) return false;
  }
  const category = lower(product.category);
  const subcategory = lower(product.subcategory);
  return item.categories.some((slug) => {
    const s = lower(slug);
    return s !== "" && (s === category || s === subcategory);
  });
}

/**
 * Tính số sản phẩm cho từng nhóm/mục và sinh nhóm "chưa xếp" từ các sản phẩm không thuộc mục nào.
 * `categoryNames` dùng để đặt tên mục tự sinh (fallback: chính slug).
 */
export function resolveProductMenu(
  config: ProductMenuConfig,
  products: MenuProduct[],
  categoryNames: Record<string, string> = {},
): { menu: ResolvedProductMenu; unassigned: UnassignedCategory[] } {
  const assigned = new Set<string>();

  const sections: ResolvedMenuSection[] = config.sections.map((section) => {
    const sectionIds = new Set<string>();
    const items = section.items.map((menuItem) => {
      let count = 0;
      for (const product of products) {
        if (!productMatchesItem(menuItem, product)) continue;
        count += 1;
        sectionIds.add(product.id);
        assigned.add(product.id);
      }
      return { ...menuItem, count };
    });
    return { ...section, items, count: sectionIds.size };
  });

  // Gom sản phẩm chưa thuộc mục nào theo danh mục
  const unassignedCounts = new Map<string, number>();
  for (const product of products) {
    if (assigned.has(product.id)) continue;
    const slug = (product.category ?? "").trim();
    if (!slug) continue;
    unassignedCounts.set(slug, (unassignedCounts.get(slug) ?? 0) + 1);
  }

  const unassigned: UnassignedCategory[] = [...unassignedCounts.entries()]
    .map(([slug, count]) => ({ slug, count, name: categoryNames[slug] || categoryNames[lower(slug)] || slug }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));

  if (config.showUnassigned && unassigned.length > 0) {
    const taken = collectMenuIds(config);
    taken.add(UNASSIGNED_SECTION_ID);
    const items: ResolvedMenuItem[] = unassigned.map((category) => {
      // Giữ ?cat=<slug> cho link cũ; chỉ đổi id khi trùng với id đã có trong menu
      const id = taken.has(lower(category.slug)) ? uniqueMenuId(`moi-${category.slug}`, taken) : category.slug;
      taken.add(lower(id));
      return { id, name: category.name, icon: "box", categories: [category.slug], count: category.count, auto: true };
    });
    sections.push({
      id: UNASSIGNED_SECTION_ID,
      title: config.unassignedTitle || DEFAULT_PRODUCT_MENU.unassignedTitle,
      icon: "box",
      items,
      count: items.reduce((sum, entry) => sum + entry.count, 0),
      auto: true,
    });
  }

  return { menu: { sections }, unassigned };
}

export type MenuFilterTarget =
  | { kind: "section"; section: ResolvedMenuSection }
  | { kind: "item"; section: ResolvedMenuSection; item: ResolvedMenuItem };

export function findMenuTarget(menu: ResolvedProductMenu, id: string): MenuFilterTarget | null {
  const key = lower(id);
  if (!key || key === MENU_ALL_ID) return null;
  for (const section of menu.sections) {
    if (lower(section.id) === key) return { kind: "section", section };
  }
  for (const section of menu.sections) {
    const found = section.items.find((entry) => lower(entry.id) === key);
    if (found) return { kind: "item", section, item: found };
  }
  return null;
}

/**
 * Bộ lọc sản phẩm cho giá trị `?cat=`. Id không có trong menu (link cũ dạng ?cat=bep-tu) được hiểu
 * là slug danh mục. Trả về null khi không cần lọc ("all" hoặc rỗng).
 */
export function getMenuFilter(menu: ResolvedProductMenu, id: string): ((product: MenuProduct) => boolean) | null {
  const key = lower(id);
  if (!key || key === MENU_ALL_ID) return null;
  const target = findMenuTarget(menu, key);
  if (target?.kind === "item") return (product) => productMatchesItem(target.item, product);
  if (target?.kind === "section") {
    const items = target.section.items;
    return (product) => items.some((entry) => productMatchesItem(entry, product));
  }
  return (product) => productMatchesItem({ categories: [key] }, product);
}

export function getMenuLabel(menu: ResolvedProductMenu | null, id: string): string | null {
  if (!menu) return null;
  const target = findMenuTarget(menu, id);
  if (!target) return null;
  return target.kind === "section" ? target.section.title : target.item.name;
}

// ---------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------

export const MENU_ID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/;

/** Mọi id (nhóm + mục) đang dùng, viết thường */
export function collectMenuIds(config: Pick<ProductMenuConfig, "sections">): Set<string> {
  const ids = new Set<string>();
  for (const section of config.sections) {
    ids.add(lower(section.id));
    for (const entry of section.items) ids.add(lower(entry.id));
  }
  return ids;
}

/** Slug không dấu từ tên tiếng Việt */
export function toMenuSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

/** Id mới không trùng `taken` (so sánh không phân biệt hoa thường) */
export function uniqueMenuId(base: string, taken: Set<string>): string {
  const root = toMenuSlug(base) || "muc";
  let candidate = root;
  let n = 2;
  while (taken.has(candidate) || candidate === MENU_ALL_ID || candidate === lower(UNASSIGNED_SECTION_ID)) {
    candidate = `${root}-${n++}`;
  }
  return candidate;
}

// ---------------------------------------------------------------------------
// Parsing / validation
// ---------------------------------------------------------------------------

export class ProductMenuError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function str(value: unknown, label: string, max: number, required = true): string {
  if (value === undefined || value === null) {
    if (required) throw new ProductMenuError(`${label} không được để trống`);
    return "";
  }
  if (typeof value !== "string") throw new ProductMenuError(`${label} phải là chuỗi ký tự`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ProductMenuError(`${label} không được để trống`);
  if (trimmed.length > max) throw new ProductMenuError(`${label} tối đa ${max} ký tự`);
  return trimmed;
}

function slug(value: unknown, label: string): string {
  const v = str(value, label, 80);
  if (!MENU_ID_RE.test(v)) {
    throw new ProductMenuError(`${label} "${v}" chỉ được gồm chữ không dấu, số và dấu gạch ngang`);
  }
  return v;
}

/**
 * Kiểm tra chặt cấu hình admin gửi lên; ném ProductMenuError với thông báo tiếng Việt.
 * Trả về bản đã chuẩn hóa (trim, bỏ trường lạ, bỏ danh mục trùng).
 */
export function validateProductMenu(raw: unknown): ProductMenuConfig {
  if (!isRecord(raw)) throw new ProductMenuError("Cấu hình menu không đúng định dạng");
  if (!Array.isArray(raw.sections)) throw new ProductMenuError("Danh sách nhóm menu không hợp lệ");
  if (raw.sections.length > 30) throw new ProductMenuError("Tối đa 30 nhóm menu");

  const seen = new Map<string, string>();
  const claim = (id: string, owner: string) => {
    const key = lower(id);
    if (key === MENU_ALL_ID || key === lower(UNASSIGNED_SECTION_ID)) {
      throw new ProductMenuError(`${owner}: id "${id}" là id dành riêng, hãy chọn id khác`);
    }
    const prev = seen.get(key);
    if (prev) throw new ProductMenuError(`${owner}: id "${id}" bị trùng với ${prev}`);
    seen.set(key, owner);
  };

  const sections = raw.sections.map((rawSection, si) => {
    if (!isRecord(rawSection)) throw new ProductMenuError(`Nhóm #${si + 1} không hợp lệ`);
    const title = str(rawSection.title, `Tên nhóm #${si + 1}`, 80);
    const label = `Nhóm "${title}"`;
    const id = slug(rawSection.id, `${label} – id`);
    claim(id, label);
    const icon = str(rawSection.icon, `${label} – icon`, 40, false) || undefined;
    if (!Array.isArray(rawSection.items)) throw new ProductMenuError(`${label}: danh sách mục không hợp lệ`);
    if (rawSection.items.length > 80) throw new ProductMenuError(`${label}: tối đa 80 mục`);

    const items = rawSection.items.map((rawItem, ii) => {
      if (!isRecord(rawItem)) throw new ProductMenuError(`${label}: mục #${ii + 1} không hợp lệ`);
      const name = str(rawItem.name, `${label}: tên mục #${ii + 1}`, 80);
      const itemLabel = `Mục "${name}" (${title})`;
      const itemId = slug(rawItem.id, `${itemLabel} – id`);
      claim(itemId, itemLabel);
      if (!Array.isArray(rawItem.categories) || rawItem.categories.length === 0) {
        throw new ProductMenuError(`${itemLabel}: cần chọn ít nhất 1 danh mục`);
      }
      if (rawItem.categories.length > 50) throw new ProductMenuError(`${itemLabel}: tối đa 50 danh mục`);
      const categories = [...new Set(rawItem.categories.map((c) => slug(c, `${itemLabel} – danh mục`)))];
      const brandRaw = str(rawItem.brand, `${itemLabel} – hãng`, 80, false);
      const brand = brandRaw ? slug(brandRaw, `${itemLabel} – hãng`) : undefined;
      const itemIcon = str(rawItem.icon, `${itemLabel} – icon`, 40, false) || undefined;
      return {
        id: itemId,
        name,
        categories,
        ...(itemIcon ? { icon: itemIcon } : {}),
        ...(brand ? { brand } : {}),
      };
    });

    return { id, title, items, ...(icon ? { icon } : {}) };
  });

  if (typeof raw.showUnassigned !== "boolean") {
    throw new ProductMenuError("Thiếu lựa chọn hiện nhóm danh mục chưa xếp");
  }
  const unassignedTitle = raw.showUnassigned
    ? str(raw.unassignedTitle, "Tên nhóm danh mục chưa xếp", 80)
    : str(raw.unassignedTitle, "Tên nhóm danh mục chưa xếp", 80, false) || DEFAULT_PRODUCT_MENU.unassignedTitle;

  return { sections, showUnassigned: raw.showUnassigned, unassignedTitle };
}

/** Đọc cấu hình đã lưu; dữ liệu hỏng hoặc chưa có → menu mặc định (không bao giờ làm sập trang) */
export function readProductMenu(raw: unknown): ProductMenuConfig {
  if (raw === null || raw === undefined) return DEFAULT_PRODUCT_MENU;
  try {
    return validateProductMenu(raw);
  } catch (error) {
    console.warn("[product-menu] cấu hình menu không hợp lệ, dùng menu mặc định:", error);
    return DEFAULT_PRODUCT_MENU;
  }
}

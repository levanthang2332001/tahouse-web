/** One photo of the home hero: the large image on the right and its thumbnail in the picker. */
export interface HeroBanner {
  src: string;
  /** Caption under the thumbnail; only the built-in kitchen photos have one. */
  label?: string;
  alt: string;
}

/** Built-in kitchen photos, shown until the admin saves their own list. The first one opens selected. */
export const DEFAULT_HERO_BANNERS: readonly HeroBanner[] = [
  {
    label: "Champagne cao cấp",
    src: "/hero/bep-champagne.jpg",
    alt: "Phối cảnh bếp chữ U tông champagne, trần đèn hắt và đèn thả tròn",
  },
  {
    label: "Gỗ ấm & trắng",
    src: "/hero/bep-go-am-trang.jpg",
    alt: "Phối cảnh bếp chữ L tủ trên trắng, tủ dưới vân gỗ, tủ lạnh đen",
  },
  {
    label: "Trắng bóng sang trọng",
    src: "/hero/bep-trang-bong.jpg",
    alt: "Phối cảnh bếp chữ L toàn bộ tủ trắng bóng, hộc kệ có đèn",
  },
  {
    label: "Xám kem hiện đại",
    src: "/hero/bep-xam-kem.jpg",
    alt: "Phối cảnh bếp chữ L tủ xám kem bóng, ốp đá vân mây",
  },
];

export const DEFAULT_HERO_BANNER_SRCS: readonly string[] = DEFAULT_HERO_BANNERS.map((b) => b.src);

/**
 * The backend answers `["/parner.jpg"]` when no hero list was ever saved (its default from the old carousel).
 * That photo is not part of the current hero design, so it counts as "not configured".
 */
const LEGACY_DEFAULT_SRC = "/parner.jpg";

/** The hero image list to show: the saved one, or the built-in kitchen photos when none was saved. */
export function resolveHeroBannerSrcs(saved: unknown): string[] {
  const list = Array.isArray(saved)
    ? saved.filter((s): s is string => typeof s === "string" && s.trim() !== "").map((s) => s.trim())
    : [];
  const unset = list.length === 0 || (list.length === 1 && list[0] === LEGACY_DEFAULT_SRC);
  return unset ? [...DEFAULT_HERO_BANNER_SRCS] : list;
}

/** Image paths → hero entries; built-in photos keep their caption and description. */
export function toHeroBanners(srcs: readonly string[]): HeroBanner[] {
  return srcs.map((src, i) => {
    const known = DEFAULT_HERO_BANNERS.find((b) => b.src === src);
    return known ?? { src, alt: `Không gian bếp TA HOUSE – ảnh ${i + 1}` };
  });
}

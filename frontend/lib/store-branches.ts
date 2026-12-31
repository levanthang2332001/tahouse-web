import type { StoreAddress } from "./types/store-settings";

/** A showroom other than the main one, as the storefront shows it. */
export interface StoreBranch {
  id: string;
  name: string;
  address: string;
  mapUrl: string;
  /** The branch's own number, "" when it uses the shared hotline */
  phone: string;
  /** Dialable form of phone for tel: links */
  phoneTel: string;
  images: string[];
}

/** Dialable form for `tel:` links: digits, keeping a leading "+" */
const toTel = (phone: string) => phone.trim().replace(/(?!^\+)\D/g, "");

const IMAGE_SRC_RE = /^(\/(?!\/)|https:\/\/)\S+$/i;

/** Google Maps search link for an address, used when a branch has no directions link of its own */
export const mapsSearchUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** The non-main addresses that have a name and an address, with only usable image paths. */
export function toStoreBranches(addresses: StoreAddress[], main: StoreAddress | undefined): StoreBranch[] {
  return addresses.flatMap((a, i) => {
    if (a === main) return [];
    const name = a.branchName?.trim();
    const address = a.address?.trim();
    if (!name || !address) return [];
    const images = (Array.isArray(a.images) ? a.images : [])
      .map((src) => (typeof src === "string" ? src.trim() : ""))
      .filter((src) => IMAGE_SRC_RE.test(src));
    const phone = a.phone?.trim() ?? "";
    return [
      {
        id: a.id?.trim() || `branch-${i}`,
        name,
        address,
        mapUrl: a.mapUrl?.trim() || mapsSearchUrl(address),
        phone,
        phoneTel: toTel(phone),
        images,
      },
    ];
  });
}

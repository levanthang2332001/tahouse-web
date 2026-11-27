import type { LucideIcon } from "lucide-react";
import {
  Box,
  Briefcase,
  Columns,
  CookingPot,
  Crown,
  DoorClosed,
  Droplets,
  Fan,
  Fingerprint,
  Flame,
  Home,
  Hotel,
  Lightbulb,
  Microwave,
  Refrigerator,
  Shield,
  Shirt,
  Soup,
  Sparkles,
  Vault,
  WashingMachine,
  Waves,
  Wine,
  Wrench,
} from "lucide-react";
import type { MENU_ICON_KEYS } from "@/lib/product-menu";

type MenuIconKey = (typeof MENU_ICON_KEYS)[number];

export const MENU_ICONS: Record<MenuIconKey, { icon: LucideIcon; label: string }> = {
  box: { icon: Box, label: "Hộp" },
  fingerprint: { icon: Fingerprint, label: "Vân tay" },
  crown: { icon: Crown, label: "Vương miện" },
  "door-closed": { icon: DoorClosed, label: "Cửa" },
  columns: { icon: Columns, label: "Khung nhôm" },
  shield: { icon: Shield, label: "Khiên" },
  hotel: { icon: Hotel, label: "Khách sạn" },
  vault: { icon: Vault, label: "Két sắt" },
  home: { icon: Home, label: "Nhà" },
  briefcase: { icon: Briefcase, label: "Văn phòng" },
  "cooking-pot": { icon: CookingPot, label: "Nồi" },
  flame: { icon: Flame, label: "Lửa / bếp" },
  waves: { icon: Waves, label: "Hút mùi" },
  microwave: { icon: Microwave, label: "Lò" },
  soup: { icon: Soup, label: "Chén bát" },
  droplets: { icon: Droplets, label: "Nước" },
  fan: { icon: Fan, label: "Quạt" },
  refrigerator: { icon: Refrigerator, label: "Tủ lạnh" },
  lightbulb: { icon: Lightbulb, label: "Đèn" },
  wrench: { icon: Wrench, label: "Phụ kiện" },
  shirt: { icon: Shirt, label: "Tủ áo" },
  "washing-machine": { icon: WashingMachine, label: "Máy giặt" },
  wine: { icon: Wine, label: "Rượu" },
  sparkles: { icon: Sparkles, label: "Nổi bật" },
};

export function getMenuIcon(key?: string): LucideIcon {
  return (key && MENU_ICONS[key as MenuIconKey]?.icon) || Box;
}

import { createElement } from "react";
import type { LucideProps } from "lucide-react";
import { getMenuIcon } from "@/lib/menu-icons";

/** Icon của nhóm/mục menu theo khóa lưu trong cấu hình (fallback: hộp) */
export default function MenuIcon({ name, ...props }: LucideProps & { name?: string }) {
  return createElement(getMenuIcon(name), props);
}

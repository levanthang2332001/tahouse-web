import { NextResponse } from "next/server";
import { getMergedProducts } from "@/lib/admin/product-store";
import { resolveProductMenu } from "@/lib/product-menu";
import { getCategoryNames, getProductMenuConfig } from "@/lib/server/product-menu";

/**
 * Menu danh mục trang /products đã tính sẵn số sản phẩm cho từng nhóm/mục
 * (gồm nhóm tự sinh cho danh mục chưa xếp). Client ẩn nhóm/mục có 0 sản phẩm.
 */
export async function GET() {
  try {
    const [config, products, categoryNames] = await Promise.all([
      getProductMenuConfig(),
      getMergedProducts(),
      getCategoryNames(),
    ]);
    const { menu } = resolveProductMenu(config, products, categoryNames);
    return NextResponse.json(menu, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("[GET /api/product-menu]", error);
    return NextResponse.json({ message: "Không thể tải menu danh mục" }, { status: 502 });
  }
}

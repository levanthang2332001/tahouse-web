import { cache } from "react";
import { backendFetch } from "@/lib/backend/client";
import { FALLBACK_STORE_INFO, toStoreInfo, type StoreInfo } from "@/lib/store-info";
import type { StoreSettings } from "@/lib/types/store-settings";

/** Bản tốt gần nhất, chỉ dùng khi backend lỗi */
let lastGood: StoreInfo | null = null;

/**
 * Public store contact details from `GET /settings`, memoized per request.
 *
 * Không cache giữa các request: trang đã được dựng sẵn (ISR, `revalidate` ở app/layout.tsx) và admin lưu
 * cấu hình sẽ gọi `revalidatePath`, nên lần dựng lại phải đọc dữ liệu mới. Cache 60s trong bộ nhớ trước đây
 * khiến trang dựng lại vẫn lấy link Facebook/SĐT cũ dù admin đã lưu thành công.
 * Never throws: on failure the last good value, or the hardcoded fallback, is served.
 */
export const getStoreInfo = cache(async (): Promise<StoreInfo> => {
  try {
    const settings = await backendFetch<StoreSettings>("/settings");
    const info = toStoreInfo(settings);
    lastGood = info;
    return info;
  } catch (error) {
    console.warn("[getStoreInfo] settings unavailable, using fallback:", error);
    return lastGood ?? FALLBACK_STORE_INFO;
  }
});

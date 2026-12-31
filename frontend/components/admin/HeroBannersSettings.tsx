"use client";

import BannerListSettings from "@/components/admin/BannerListSettings";
import { DEFAULT_HERO_BANNER_SRCS, resolveHeroBannerSrcs } from "@/lib/hero-banners";

// Khai báo ngoài component để tham chiếu ổn định (nằm trong deps của effect tải dữ liệu)
const FALLBACK = [...DEFAULT_HERO_BANNER_SRCS];

export default function HeroBannersSettings() {
  return (
    <BannerListSettings
      field="heroBanners"
      label="banner hero"
      title="Ảnh Hero Trang chủ"
      description="Ảnh lớn bên phải phần đầu trang chủ, kèm hàng ảnh nhỏ để khách chọn. Tối thiểu 1 ảnh, tối đa 10 ảnh (khuyến nghị 4 ảnh)."
      min={1}
      max={10}
      recommendedMin={4}
      fallback={FALLBACK}
      resolveSaved={resolveHeroBannerSrcs}
      uploadFolder="banners"
      uploadHint="Có thể chọn nhiều ảnh cùng lúc. Hỗ trợ JPG, PNG, WEBP (ảnh ngang, khung gần 4:3, nội dung chính ở giữa)."
      tipTitle="Cách hiển thị trên trang chủ:"
      tipBody={
        <p>
          Ảnh <strong>#1</strong> hiện lớn khi khách mở trang. Bên dưới là hàng ảnh nhỏ theo đúng thứ tự này, khách
          bấm vào ảnh nhỏ để đổi ảnh lớn; từ 5 ảnh trở lên hàng ảnh nhỏ cuộn ngang, chỉ 1 ảnh thì ẩn hàng ảnh nhỏ.
          Ảnh mới hiện trên trang chủ ngay ở lần tải trang tiếp theo sau khi lưu.
        </p>
      }
    />
  );
}

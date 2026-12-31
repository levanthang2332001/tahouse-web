"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Drill, Infinity as LongLasting, LayoutGrid, ListChecks } from "lucide-react";
import { useStoreInfo } from "@/context/StoreInfoContext";
import { toHeroBanners } from "@/lib/hero-banners";

// Same icon set (lucide) as the rest of the site: pick from options, install, lasting use
const CHECK_ITEMS = [
  { icon: ListChecks, label: "Chọn đúng" },
  { icon: Drill, label: "Lắp đúng" },
  { icon: LongLasting, label: "Sử dụng lâu dài" },
] as const;

export default function HeroSection() {
  // Admin-managed list (Cài đặt → Banner Hero), rendered on the server by the root layout
  const { heroBanners } = useStoreInfo();
  const banners = useMemo(() => toHeroBanners(heroBanners), [heroBanners]);
  const [picked, setPicked] = useState(0);
  // The list can shrink after a revalidation; never point past its end
  const active = picked < banners.length ? picked : 0;
  const style = banners[active];
  // Up to 4 thumbnails share the row; more than that scroll sideways, the next one peeking in at the edge
  const scrollPicker = banners.length > 4;

  return (
    <section className="w-full bg-cream">
      {/* One warm surface with the header and the stats strip below: no white/cream split */}
      <div className="grid lg:min-h-[640px] lg:grid-cols-2">
        {/* Left: message + CTAs */}
        {/* Outer padding lines the content up with the 1440px header container (px-12 inside it) */}
        <div className="flex flex-col justify-center gap-7 px-6 py-12 lg:py-[72px] lg:pr-14 lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-champagne-ink"
          >
            <span className="h-[1.5px] w-8 bg-champagne" />
            Smart living solutions
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="font-sans text-4xl font-bold leading-[1.15] tracking-tight text-navy sm:text-5xl xl:text-[64px]"
          >
            Thiết bị phù hợp cho từng gia đình
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-[470px] text-sm font-semibold leading-relaxed text-navy/80 md:text-base"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logoTAtitle1.svg"
              alt="TA HOUSE"
              className="relative top-[1px] mr-1 inline-block h-3.5 w-auto align-middle md:h-[15px]"
            />{" "}
            chuyên tư vấn giải pháp thiết bị bếp, phụ kiện tủ bếp và khóa điện
            tử phù hợp với nhu cầu sử dụng thực tế.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.27 }}
            className="flex flex-wrap items-center gap-x-5 gap-y-3.5 text-sm font-semibold text-navy"
          >
            {CHECK_ITEMS.map((item, i) => {
              const Icon = item.icon;
              return (
                <React.Fragment key={item.label}>
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      className="h-[5px] w-[5px] rounded-full bg-gray-light"
                    />
                  )}
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-green/20 bg-brand-green/10 text-brand-green">
                      <Icon size={16} />
                    </span>
                    <span className="tracking-wide">{item.label}</span>
                  </span>
                </React.Fragment>
              );
            })}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.33 }}
            className="flex flex-wrap items-center gap-3.5 pt-1.5"
          >
            <Link
              href="/contact"
              className="flex items-center gap-2.5 rounded-full bg-brand-green-deep px-7 py-4 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-brand-green-deeper"
            >
              Tư vấn giải pháp
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products"
              className="group flex items-center gap-2.5 rounded-full border border-gray-light bg-white px-7 py-4 text-xs font-bold uppercase tracking-wider text-navy shadow-sm transition-all hover:border-brand-green hover:text-brand-green"
            >
              Xem sản phẩm
              <LayoutGrid className="h-4 w-4 text-navy/70 transition-colors group-hover:text-brand-green" />
            </Link>
          </motion.div>
        </div>

        {/* Right: large kitchen photo + style picker */}
        <div className="flex flex-col justify-center gap-[18px] px-6 py-10 lg:pl-12 lg:pr-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          <div className="relative h-[260px] overflow-hidden rounded-[20px] sm:h-[360px] lg:h-[430px]">
            <AnimatePresence initial={false}>
              <motion.div
                key={style.src}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0"
              >
                <Image
                  src={style.src}
                  alt={style.alt}
                  fill
                  priority={active === 0}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-[50%_45%]"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {banners.length > 1 && (
            <div
              className={
                scrollPicker
                  ? // Padding keeps the selected outline (3px + 2px offset) inside the scroll box
                    "-mx-2 flex snap-x scroll-px-2 gap-3 overflow-x-auto px-2 pt-2 pb-2 [scrollbar-width:thin]"
                  : "grid gap-3"
              }
              style={scrollPicker ? undefined : { gridTemplateColumns: `repeat(${banners.length}, minmax(0, 1fr))` }}
              role="group"
              aria-label="Chọn phong cách bếp"
            >
              {banners.map((item, i) => {
                const selected = i === active;
                return (
                  <button
                    key={`${item.src}-${i}`}
                    type="button"
                    onClick={() => setPicked(i)}
                    aria-pressed={selected}
                    aria-label={item.label ?? `Xem ảnh ${i + 1}`}
                    className={`group flex flex-col gap-2 text-left ${
                      scrollPicker ? "w-[21%] min-w-[88px] shrink-0 snap-start" : "min-w-0"
                    }`}
                  >
                    <span
                      className={`relative block h-16 w-full overflow-hidden rounded-[10px] transition sm:h-[84px] ${
                        selected
                          ? "outline outline-[3px] outline-offset-2 outline-brand-green"
                          : "opacity-85 group-hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={item.src}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 25vw, 140px"
                        className="object-cover"
                      />
                    </span>
                    {item.label && (
                      <span
                        className={`text-[11px] leading-snug sm:text-xs ${
                          selected
                            ? "font-bold text-navy"
                            : "font-semibold text-navy/70 group-hover:text-navy"
                        }`}
                      >
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

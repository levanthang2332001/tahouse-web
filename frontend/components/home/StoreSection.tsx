"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, ImageOff, MapPin, Phone } from "lucide-react";
import { staggerContainer, fadeUp, fadeUpSlow } from "@/lib/motion-variants";
import { STORE_COPY, STORE_IMAGES } from "@/data/home-data";
import { useStoreInfo } from "@/context/StoreInfoContext";

export default function StoreSection() {
  const store = useStoreInfo();
  const [images, setImages] = useState<string[]>(
    Array.isArray(store.storeImages) && store.storeImages.length > 0
      ? store.storeImages
      : STORE_IMAGES,
  );
  const [active, setActive] = useState(0);
  const [locationIndex, setLocationIndex] = useState(0);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.storeImages) && data.storeImages.length > 0) {
          setImages(data.storeImages);
        }
      })
      .catch(() => {});
  }, []);

  // The main showroom first (album from the "Ảnh Showroom" tab), then each other branch with its own photos
  const locations = [
    { id: "main", name: store.showroomName, address: store.address, mapUrl: store.mapUrl, phone: "", phoneTel: "", images },
    ...store.branches,
  ];
  const location = locations[locationIndex] ?? locations[0];
  const gallery = location.images;
  const featured = gallery[active] ?? gallery[0];
  // A branch with its own number shows only that one; otherwise the shared hotline numbers
  const phones = location.phone
    ? [{ label: location.phone, tel: location.phoneTel }]
    : [
        { label: store.phone, tel: store.phoneTel },
        { label: store.phoneSecondary, tel: store.phoneSecondaryTel },
      ].filter((p) => p.label);
  const callTel = phones[0]?.tel ?? store.phoneTel;
  const selectLocation = (index: number) => {
    setLocationIndex(index);
    setActive(0);
  };

  return (
    <section
      id="store"
      className="w-full border-t border-gray-light/35 bg-cream py-20 lg:py-28"
    >
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="mx-auto max-w-[1440px] px-6 lg:px-12"
      >
        <motion.div variants={fadeUpSlow} className="mb-12 text-left">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-green-ink">
            {STORE_COPY.prefix}
          </p>
          <h2 className="mb-4 whitespace-normal font-sans text-3xl font-bold leading-tight text-navy sm:whitespace-nowrap md:text-4xl">
            {STORE_COPY.title}
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-navy/70">
            {STORE_COPY.desc}
          </p>
        </motion.div>

        {locations.length > 1 && (
          <motion.div
            variants={fadeUp}
            role="tablist"
            aria-label="Chọn showroom"
            className="-mx-6 mb-8 flex gap-2 overflow-x-auto px-6 pb-1 invisible-scrollbar lg:mx-0 lg:px-0"
          >
            {locations.map((loc, idx) => (
              <button
                key={loc.id}
                type="button"
                role="tab"
                aria-selected={idx === locationIndex}
                onClick={() => selectLocation(idx)}
                className={`shrink-0 cursor-pointer border px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  idx === locationIndex
                    ? "border-navy bg-navy text-cream"
                    : "border-navy/20 text-navy/75 hover:border-brand-green hover:text-brand-green"
                }`}
              >
                {loc.name}
              </button>
            ))}
          </motion.div>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div variants={fadeUp} className="lg:col-span-7">
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-gray-200 shadow-xs sm:max-h-[680px] sm:aspect-auto sm:h-[min(680px,85vw)]">
              {featured ? (
                <Image
                  key={featured}
                  src={featured}
                  alt={`${location.name} — ảnh ${active + 1}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 720px"
                  className="object-cover object-center"
                  priority={false}
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 bg-gray-100 text-navy/45">
                  <ImageOff className="h-10 w-10" strokeWidth={1.5} />
                  <span className="text-sm font-semibold">Ảnh {location.name} đang được cập nhật</span>
                </div>
              )}
            </div>

            <div className="mt-3 flex gap-2 sm:gap-2.5 overflow-x-auto py-1 invisible-scrollbar">
              {gallery.length > 1 && gallery.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`Xem ảnh ${location.name} ${idx + 1}`}
                  className={`relative h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-gray-200 transition-[box-shadow,opacity] sm:h-20 sm:w-14 cursor-pointer ${
                    active === idx
                      ? "ring-2 ring-brand-green ring-offset-2 ring-offset-cream"
                      : "opacity-90 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover object-center"
                  />
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="flex flex-col justify-center gap-8 lg:col-span-5"
          >
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-brand-green-ink">
                {store.tradeName}
              </p>
              <h3 className="font-sans text-2xl font-bold leading-tight text-navy sm:text-3xl">
                {location.name}
              </h3>
            </div>

            <ul className="space-y-5 text-sm leading-relaxed text-navy/80 sm:text-base">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-green" />
                <span>{location.address}</span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-green" />
                <span className="flex flex-col gap-1">
                  {phones.map((p) => (
                    <a key={p.tel} href={`tel:${p.tel}`} className="transition-colors hover:text-brand-green">
                      {p.label}
                    </a>
                  ))}
                </span>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-green" />
                <span>{store.workingHours}</span>
              </li>
            </ul>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href={location.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 bg-brand-green-deep px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-90"
              >
                {STORE_COPY.ctaDirections}
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={`tel:${callTel}`}
                className="inline-flex items-center justify-center gap-3 border border-navy px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-navy transition-all hover:bg-navy hover:text-cream"
              >
                {STORE_COPY.ctaCall}
              </a>
              <Link
                href={store.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 border border-navy/25 px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-navy/80 transition-colors hover:border-brand-green hover:text-brand-green"
              >
                {STORE_COPY.ctaZalo}
              </Link>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}

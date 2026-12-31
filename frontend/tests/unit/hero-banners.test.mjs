import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_HERO_BANNER_SRCS,
  resolveHeroBannerSrcs,
  toHeroBanners,
} from "../../lib/hero-banners.ts";

test("hero: nothing saved shows the built-in kitchen photos", () => {
  for (const saved of [undefined, null, [], "x", [""], ["  "]]) {
    assert.deepEqual(resolveHeroBannerSrcs(saved), [...DEFAULT_HERO_BANNER_SRCS]);
  }
});

test("hero: the backend's old default (/parner.jpg alone) counts as not configured", () => {
  assert.deepEqual(resolveHeroBannerSrcs(["/parner.jpg"]), [...DEFAULT_HERO_BANNER_SRCS]);
});

test("hero: an admin list is used as saved, in order", () => {
  const saved = ["https://pub-x.r2.dev/banners/a.jpg", "/parner.jpg", " /hero/bep-xam-kem.jpg "];
  assert.deepEqual(resolveHeroBannerSrcs(saved), [
    "https://pub-x.r2.dev/banners/a.jpg",
    "/parner.jpg",
    "/hero/bep-xam-kem.jpg",
  ]);
});

test("hero: built-in photos keep their caption, uploaded ones get none", () => {
  const [kitchen, uploaded] = toHeroBanners(["/hero/bep-xam-kem.jpg", "https://pub-x.r2.dev/banners/a.jpg"]);
  assert.equal(kitchen.label, "Xám kem hiện đại");
  assert.equal(uploaded.label, undefined);
  assert.match(uploaded.alt, /ảnh 2$/);
});

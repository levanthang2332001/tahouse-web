import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PRODUCT_MENU,
  ProductMenuError,
  UNASSIGNED_SECTION_ID,
  getMenuFilter,
  productMatchesItem,
  readProductMenu,
  resolveProductMenu,
  uniqueMenuId,
  validateProductMenu,
} from "../../lib/product-menu.ts";

const products = [
  { id: "1", category: "cua-go", subcategory: "", brand: "Kassler", brandSlug: "kassler" },
  { id: "2", category: "smart", subcategory: "ket-mini", brand: "Kassler", brandSlug: "kassler" },
  { id: "3", category: "ket-sat", subcategory: "ket-gia-dinh", brand: "Philips", brandSlug: "philips" },
  { id: "4", category: "tu-lanh", subcategory: "", brand: "Malloca", brandSlug: "malloca" },
  { id: "5", category: "phu-kien-tu-ao", subcategory: "", brand: "Eurogold", brandSlug: "eurogold" },
];

const ids = (menu, cat) => products.filter(getMenuFilter(menu, cat)).map((p) => p.id);

test("section = union of its items; brand-scoped items only match that brand", () => {
  const scoped = { categories: ["ket-sat", "smart"], brand: "kassler" };
  assert.equal(productMatchesItem(scoped, products[1]), true);
  assert.equal(productMatchesItem(scoped, products[2]), false);
  const { menu } = resolveProductMenu(DEFAULT_PRODUCT_MENU, products);
  assert.deepEqual(ids(menu, "lock-parent"), ["1"]);
  assert.deepEqual(ids(menu, "Smart"), ["2", "3"]);
  assert.deepEqual(ids(menu, "ket-kassler"), ["2"]);
  assert.deepEqual(ids(menu, "ket-philips"), ["3"]);
  // danh mục con khớp qua subcategory
  assert.deepEqual(ids(menu, "ket-mini"), ["2"]);
});

test("products in no item land in the auto 'unassigned' section and stay reachable", () => {
  const { menu, unassigned } = resolveProductMenu(DEFAULT_PRODUCT_MENU, products, { "tu-lanh": "Tủ lạnh" });
  assert.deepEqual(unassigned.map((c) => c.slug).sort(), ["phu-kien-tu-ao", "tu-lanh"]);
  const extras = menu.sections.find((s) => s.id === UNASSIGNED_SECTION_ID);
  assert.equal(extras.count, 2);
  assert.equal(extras.items.find((i) => i.id === "tu-lanh").name, "Tủ lạnh");
  assert.deepEqual(ids(menu, UNASSIGNED_SECTION_ID).sort(), ["4", "5"]);
  assert.deepEqual(ids(menu, "tu-lanh"), ["4"]);
});

test("moving a category into a section removes it from unassigned (admin-configurable)", () => {
  const config = structuredClone(DEFAULT_PRODUCT_MENU);
  config.sections.find((s) => s.id === "kitchen-group").items.push({ id: "tu-lanh", name: "Tủ lạnh", categories: ["tu-lanh"] });
  const { menu, unassigned } = resolveProductMenu(config, products);
  assert.deepEqual(unassigned.map((c) => c.slug), ["phu-kien-tu-ao"]);
  assert.ok(ids(menu, "kitchen-group").includes("4"));
});

test("hiding the unassigned section", () => {
  const config = { ...DEFAULT_PRODUCT_MENU, showUnassigned: false };
  const { menu } = resolveProductMenu(config, products);
  assert.equal(menu.sections.some((s) => s.id === UNASSIGNED_SECTION_ID), false);
});

test("unknown ?cat= falls back to a raw category slug; 'all' means no filter", () => {
  const { menu } = resolveProductMenu(DEFAULT_PRODUCT_MENU, products);
  assert.deepEqual(ids(menu, "cua-go"), ["1"]);
  assert.equal(getMenuFilter(menu, "all"), null);
  assert.deepEqual(ids(menu, "khong-ton-tai"), []);
});

test("validateProductMenu rejects duplicates, empty categories, reserved ids", () => {
  const base = () => structuredClone(DEFAULT_PRODUCT_MENU);
  assert.doesNotThrow(() => validateProductMenu(base()));

  const dup = base();
  dup.sections[1].items[0].id = "cua-go";
  assert.throws(() => validateProductMenu(dup), ProductMenuError);

  const empty = base();
  empty.sections[0].items[0].categories = [];
  assert.throws(() => validateProductMenu(empty), /ít nhất 1 danh mục/);

  const reserved = base();
  reserved.sections[0].id = "all";
  assert.throws(() => validateProductMenu(reserved), /dành riêng/);

  const badSlug = base();
  badSlug.sections[0].items[0].categories = ["a b"];
  assert.throws(() => validateProductMenu(badSlug), ProductMenuError);
});

test("readProductMenu falls back to default on missing or corrupt config", () => {
  assert.equal(readProductMenu(null), DEFAULT_PRODUCT_MENU);
  assert.equal(readProductMenu({ sections: "nope" }), DEFAULT_PRODUCT_MENU);
});

test("uniqueMenuId slugs Vietnamese names and avoids taken ids", () => {
  assert.equal(uniqueMenuId("Tủ lạnh", new Set()), "tu-lanh");
  assert.equal(uniqueMenuId("Tủ lạnh", new Set(["tu-lanh"])), "tu-lanh-2");
  assert.equal(uniqueMenuId("Đèn", new Set()), "den");
});

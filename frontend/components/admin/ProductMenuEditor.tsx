"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  ExternalLink,
  FolderPlus,
  Inbox,
  Loader2,
  MousePointerClick,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import MenuIcon from "@/components/MenuIcon";
import { CATEGORY_LABELS } from "@/data/catalog-taxonomy";
import { MENU_ICONS } from "@/lib/menu-icons";
import {
  DEFAULT_PRODUCT_MENU,
  ProductMenuError,
  collectMenuIds,
  productMatchesItem,
  readProductMenu,
  resolveProductMenu,
  uniqueMenuId,
  validateProductMenu,
  type MenuProduct,
  type ProductMenuConfig,
} from "@/lib/product-menu";
import type { Brand, Product } from "@/lib/types/product";
import type { StoreSettings } from "@/lib/types/store-settings";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Editor state: như ProductMenuConfig nhưng có `key` cố định cho React và cờ `isNew`
// (mục mới được đặt id theo tên cho tới lần lưu đầu; mục đã lưu giữ nguyên id để link cũ không hỏng)
// ---------------------------------------------------------------------------

type EditorItem = {
  key: string;
  id: string;
  name: string;
  icon?: string;
  categories: string[];
  brand?: string;
  isNew?: boolean;
};

type EditorSection = {
  key: string;
  id: string;
  title: string;
  icon?: string;
  items: EditorItem[];
  isNew?: boolean;
};

type EditorState = {
  sections: EditorSection[];
  showUnassigned: boolean;
  unassignedTitle: string;
};

type Selection = { type: "section"; key: string } | { type: "item"; sectionKey: string; key: string } | null;

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

function toEditor(config: ProductMenuConfig): EditorState {
  return {
    showUnassigned: config.showUnassigned,
    unassignedTitle: config.unassignedTitle,
    sections: config.sections.map((section) => ({
      key: nextKey(),
      id: section.id,
      title: section.title,
      icon: section.icon,
      items: section.items.map((entry) => ({
        key: nextKey(),
        id: entry.id,
        name: entry.name,
        icon: entry.icon,
        categories: [...entry.categories],
        brand: entry.brand,
      })),
    })),
  };
}

function toConfig(state: EditorState): ProductMenuConfig {
  return {
    showUnassigned: state.showUnassigned,
    unassignedTitle: state.unassignedTitle,
    sections: state.sections.map((section) => ({
      id: section.id,
      title: section.title,
      ...(section.icon ? { icon: section.icon } : {}),
      items: section.items.map((entry) => ({
        id: entry.id,
        name: entry.name,
        categories: entry.categories,
        ...(entry.icon ? { icon: entry.icon } : {}),
        ...(entry.brand ? { brand: entry.brand } : {}),
      })),
    })),
  };
}

const serialize = (state: EditorState) => JSON.stringify(toConfig(state));

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Giữ lựa chọn sau khi nạp lại state (key mới) bằng cách so theo id */
function remapSelection(selection: Selection, from: EditorState, to: EditorState): Selection {
  if (!selection) return null;
  const fromSection = from.sections.find((s) =>
    selection.type === "section" ? s.key === selection.key : s.key === selection.sectionKey,
  );
  const toSection = fromSection && to.sections.find((s) => s.id === fromSection.id);
  if (!fromSection || !toSection) return null;
  if (selection.type === "section") return { type: "section", key: toSection.key };
  const fromItem = fromSection.items.find((i) => i.key === selection.key);
  const toItem = fromItem && toSection.items.find((i) => i.id === fromItem.id);
  return toItem ? { type: "item", sectionKey: toSection.key, key: toItem.key } : { type: "section", key: toSection.key };
}

type CategoryOption = { slug: string; name: string; count: number };

// ---------------------------------------------------------------------------

export default function ProductMenuEditor() {
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<EditorState>(() => toEditor(DEFAULT_PRODUCT_MENU));
  const [savedSnapshot, setSavedSnapshot] = useState(() => serialize(toEditor(DEFAULT_PRODUCT_MENU)));
  const [savedState, setSavedState] = useState<EditorState | null>(null);
  const [isCustom, setIsCustom] = useState(false);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selection, setSelection] = useState<Selection>(null);
  const [confirm, setConfirm] = useState<
    { kind: "reset" } | { kind: "delete-section"; key: string; title: string; itemCount: number } | null
  >(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [settingsRes, productsRes, brandsRes] = await Promise.all([
          fetch("/api/admin/settings", { cache: "no-store" }),
          fetch("/api/products?limit=100000", { cache: "no-store" }),
          fetch("/api/brands", { cache: "no-store" }),
        ]);
        const settingsData = await settingsRes.json();
        if (!settingsRes.ok) throw new Error(settingsData.message || "Không thể tải cấu hình menu");
        if (!productsRes.ok) throw new Error("Không thể tải danh sách sản phẩm");
        if (!brandsRes.ok) throw new Error("Không thể tải danh sách thương hiệu");
        const productsData = (await productsRes.json()) as { items: Product[] };
        const brandsData = (await brandsRes.json()) as Brand[];
        if (cancelled) return;

        const saved = (settingsData.settings as StoreSettings | undefined)?.productMenu ?? null;
        const editor = toEditor(readProductMenu(saved));
        setState(editor);
        setSavedState(editor);
        setSavedSnapshot(serialize(editor));
        setIsCustom(saved !== null);
        setProducts(productsData.items ?? []);
        setBrands(Array.isArray(brandsData) ? brandsData : []);
      } catch (err) {
        if (!cancelled) {
          // Không cho chỉnh khi chưa tải được: lưu lúc này sẽ ghi đè menu thật bằng menu mặc định
          setLoadFailed(true);
          toast.error(err instanceof Error ? err.message : "Lỗi khi tải menu sản phẩm");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const config = useMemo(() => toConfig(state), [state]);
  const dirty = useMemo(() => JSON.stringify(config) !== savedSnapshot, [config, savedSnapshot]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Tên danh mục: tên admin đặt ở thương hiệu → nhãn có sẵn → slug
  const categoryNames = useMemo(() => {
    const names: Record<string, string> = { ...CATEGORY_LABELS };
    for (const brand of brands) {
      for (const category of brand.categories ?? []) {
        if (category.slug && category.name?.trim()) names[category.slug] = category.name.trim();
        for (const sub of (category as { subcategories?: { slug: string; name: string }[] }).subcategories ?? []) {
          if (sub.slug && sub.name?.trim() && !names[sub.slug]) names[sub.slug] = sub.name.trim();
        }
      }
    }
    return names;
  }, [brands]);

  // Mọi slug có thể chọn: danh mục + danh mục con của sản phẩm thật, và danh mục đã khai báo ở thương hiệu
  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const counts = new Map<string, number>();
    const brandsOf = new Map<string, Set<string>>();
    const bump = (slug: string | null | undefined, brand: string | null | undefined) => {
      const s = slug?.trim();
      if (!s) return;
      counts.set(s, (counts.get(s) ?? 0) + 1);
      if (brand) brandsOf.set(s, (brandsOf.get(s) ?? new Set()).add(brand));
    };
    for (const product of products) {
      bump(product.category, product.brand);
      if (product.subcategory && product.subcategory !== product.category) bump(product.subcategory, product.brand);
    }
    for (const brand of brands) {
      for (const category of brand.categories ?? []) {
        if (category.slug && !counts.has(category.slug)) counts.set(category.slug, 0);
      }
    }
    const options = [...counts.entries()].map(([slug, count]) => ({ slug, count, name: categoryNames[slug] || slug }));
    // Hai danh mục khác nhau nhưng trùng tên (vd. "Két Sắt Thông Minh" của Kassler và của Philips)
    // → ghi thêm tên hãng để người dùng phân biệt được
    const nameCounts = new Map<string, number>();
    for (const option of options) nameCounts.set(option.name, (nameCounts.get(option.name) ?? 0) + 1);
    return options
      .map((option) => {
        if ((nameCounts.get(option.name) ?? 0) < 2) return option;
        const owners = [...(brandsOf.get(option.slug) ?? [])];
        const suffix = owners.length > 0 ? owners.slice(0, 2).join(", ") + (owners.length > 2 ? "…" : "") : option.slug;
        return { ...option, name: `${option.name} – ${suffix}` };
      })
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, [products, brands, categoryNames]);

  const categoryBySlug = useMemo(
    () => new Map(categoryOptions.map((option) => [option.slug, option])),
    [categoryOptions],
  );

  const brandOptions = useMemo(
    () =>
      brands
        .filter((brand) => (brand.productCount ?? 0) > 0)
        .map((brand) => ({ value: brand.slug, label: `${brand.name} (${brand.productCount})` })),
    [brands],
  );
  const brandName = (slug?: string) => brands.find((b) => b.slug === slug)?.name ?? slug;

  const resolved = useMemo(
    () => resolveProductMenu(config, products, categoryNames),
    [config, products, categoryNames],
  );

  // Sản phẩm bị xếp vào nhiều nhóm (thường do 2 mục ở 2 nhóm cùng chọn 1 danh mục)
  const overlaps = useMemo(() => {
    const pairCounts = new Map<string, number>();
    for (const product of products) {
      const hits = config.sections
        .filter((section) => section.items.some((entry) => productMatchesItem(entry, product)))
        .map((section) => section.title || section.id);
      for (let i = 0; i < hits.length; i++) {
        for (let j = i + 1; j < hits.length; j++) {
          const key = `${hits[i]}\u0000${hits[j]}`;
          pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
        }
      }
    }
    return [...pairCounts.entries()]
      .map(([key, count]) => {
        const [a, b] = key.split("\u0000");
        return { a, b, count };
      })
      .sort((x, y) => y.count - x.count);
  }, [config, products]);

  const validationError = useMemo(() => {
    try {
      validateProductMenu(config);
      return null;
    } catch (error) {
      return error instanceof ProductMenuError ? error.message : "Cấu hình menu không hợp lệ";
    }
  }, [config]);

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  const takenIds = (exceptKey?: string) => {
    const ids = new Set<string>();
    for (const section of state.sections) {
      if (section.key !== exceptKey) ids.add(section.id.toLowerCase());
      for (const entry of section.items) if (entry.key !== exceptKey) ids.add(entry.id.toLowerCase());
    }
    return ids;
  };

  const updateSection = (key: string, patch: Partial<EditorSection>) =>
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((section) => (section.key === key ? { ...section, ...patch } : section)),
    }));

  const updateItem = (sectionKey: string, itemKey: string, patch: Partial<EditorItem>) =>
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((section) =>
        section.key !== sectionKey
          ? section
          : { ...section, items: section.items.map((entry) => (entry.key === itemKey ? { ...entry, ...patch } : entry)) },
      ),
    }));

  const addSection = () => {
    const key = nextKey();
    setState((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        { key, id: uniqueMenuId("nhom-moi", collectMenuIds(toConfig(prev))), title: "", icon: "box", items: [], isNew: true },
      ],
    }));
    setExpanded((prev) => ({ ...prev, [key]: true }));
    setSelection({ type: "section", key });
  };

  const addItem = (sectionKey: string, preset?: { name: string; categories: string[] }) => {
    const key = nextKey();
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((section) =>
        section.key !== sectionKey
          ? section
          : {
              ...section,
              items: [
                ...section.items,
                {
                  key,
                  id: uniqueMenuId(preset?.categories[0] || preset?.name || "muc-moi", collectMenuIds(toConfig(prev))),
                  name: preset?.name ?? "",
                  icon: "box",
                  categories: preset?.categories ?? [],
                  isNew: true,
                },
              ],
            },
      ),
    }));
    setExpanded((prev) => ({ ...prev, [sectionKey]: true }));
    setSelection({ type: "item", sectionKey, key });
  };

  const removeSection = (key: string) => {
    setState((prev) => ({ ...prev, sections: prev.sections.filter((section) => section.key !== key) }));
    setSelection(null);
  };

  const removeItem = (sectionKey: string, itemKey: string) => {
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((section) =>
        section.key !== sectionKey ? section : { ...section, items: section.items.filter((entry) => entry.key !== itemKey) },
      ),
    }));
    setSelection({ type: "section", key: sectionKey });
  };

  const moveItemToSection = (fromKey: string, itemKey: string, toKey: string) => {
    if (fromKey === toKey) return;
    setState((prev) => {
      const entry = prev.sections.find((s) => s.key === fromKey)?.items.find((i) => i.key === itemKey);
      if (!entry) return prev;
      return {
        ...prev,
        sections: prev.sections.map((section) => {
          if (section.key === fromKey) return { ...section, items: section.items.filter((i) => i.key !== itemKey) };
          if (section.key === toKey) return { ...section, items: [...section.items, entry] };
          return section;
        }),
      };
    });
    setExpanded((prev) => ({ ...prev, [toKey]: true }));
    setSelection({ type: "item", sectionKey: toKey, key: itemKey });
  };

  const moveSection = (index: number, delta: number) =>
    setState((prev) => ({ ...prev, sections: move(prev.sections, index, delta) }));

  const moveItem = (sectionKey: string, index: number, delta: number) =>
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((section) =>
        section.key !== sectionKey ? section : { ...section, items: move(section.items, index, delta) },
      ),
    }));

  // ---------------------------------------------------------------------------
  // Persist
  // ---------------------------------------------------------------------------

  const persist = async (productMenu: ProductMenuConfig | null) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productMenu }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể lưu menu sản phẩm");
      const saved = (data.settings as StoreSettings | undefined)?.productMenu ?? null;
      // Backend cũ bỏ qua field lạ nhưng vẫn trả 200 → so lại để không báo "đã lưu" giả
      if (productMenu !== null && saved === null) {
        throw new Error("Máy chủ chưa lưu được menu (backend có thể chưa được cập nhật)");
      }
      const editor = toEditor(readProductMenu(saved));
      setSelection((current) => remapSelection(current, state, editor));
      setState(editor);
      setSavedState(editor);
      setSavedSnapshot(serialize(editor));
      setIsCustom(saved !== null);
      toast.success(productMenu === null ? "Đã khôi phục menu mặc định" : "Đã lưu menu sản phẩm");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi lưu menu sản phẩm");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (validationError) {
      toast.error(validationError);
      return;
    }
    void persist(validateProductMenu(config));
  };

  const handleUndo = () => {
    if (!savedState) return;
    setSelection((current) => remapSelection(current, state, savedState));
    setState(savedState);
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-light bg-white py-20 text-sm text-navy/60">
        <Loader2 size={18} className="animate-spin" /> Đang tải menu sản phẩm...
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Không tải được cấu hình menu hoặc dữ liệu sản phẩm nên chưa thể chỉnh sửa (để tránh ghi đè menu đang dùng).
        Hãy tải lại trang.
      </div>
    );
  }

  const sectionIndexByKey = new Map(state.sections.map((s, i) => [s.key, i]));
  const sectionCount = (key: string) => resolved.menu.sections[sectionIndexByKey.get(key) ?? -1]?.count ?? 0;
  const itemCount = (sectionKey: string, itemIndex: number) =>
    resolved.menu.sections[sectionIndexByKey.get(sectionKey) ?? -1]?.items[itemIndex]?.count ?? 0;
  const categoryLabel = (slug: string) => categoryBySlug.get(slug)?.name ?? slug;

  const selectedSection =
    selection && state.sections.find((s) => s.key === (selection.type === "section" ? selection.key : selection.sectionKey));
  const selectedItemIndex =
    selection?.type === "item" && selectedSection ? selectedSection.items.findIndex((i) => i.key === selection.key) : -1;
  const selectedItem = selectedItemIndex >= 0 ? selectedSection?.items[selectedItemIndex] : undefined;
  const unassignedTotal = resolved.unassigned.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <div className={cn("space-y-5", dirty && "pb-20")}>
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-navy sm:text-2xl">Menu sản phẩm</h1>
            <Badge
              variant="outline"
              className={
                isCustom
                  ? "border-brand-green/30 bg-brand-green/10 font-bold text-brand-green"
                  : "border-navy/15 bg-white font-bold text-navy/55"
              }
            >
              {isCustom ? "Đang dùng menu tùy chỉnh" : "Đang dùng menu mặc định"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-navy/60">
            Đây là cột danh mục bên trái trang sản phẩm trên website.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 text-xs font-semibold text-navy/60"
            disabled={saving || (!isCustom && !dirty)}
            onClick={() => setConfirm({ kind: "reset" })}
          >
            <RotateCcw size={14} /> Khôi phục mặc định
          </Button>
          <Link
            href="/products"
            target="_blank"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-gray-light bg-white px-3 text-xs font-semibold text-navy transition-colors hover:border-brand-green hover:text-brand-green"
          >
            <ExternalLink size={14} /> Xem trang sản phẩm
          </Link>
        </div>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3">
        {[
          ["Bấm vào một nhóm hoặc mục", "ở danh sách bên trái"],
          ["Sửa tên, danh mục, thứ tự", "ở khung bên phải"],
          ["Bấm nút “Lưu thay đổi”", "ở cuối màn hình"],
        ].map(([title, sub], index) => (
          <li key={title} className="flex items-center gap-3 rounded-2xl border border-gray-light bg-white px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-green text-sm font-black text-white">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-navy">{title}</span>
              <span className="block text-xs text-navy/50">{sub}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* ---------------- Tree ---------------- */}
        <div className="overflow-hidden rounded-2xl border border-gray-light bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-gray-light/70 px-4 py-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-navy/45">
              {state.sections.length} nhóm · {state.sections.reduce((n, s) => n + s.items.length, 0)} mục
            </span>
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-bold" onClick={addSection}>
              <FolderPlus size={14} /> Thêm nhóm
            </Button>
          </div>

          <div className="divide-y divide-gray-light/60">
            {state.sections.map((section, si) => {
              const isOpen = expanded[section.key] ?? false;
              const isSelected = selection?.type === "section" && selection.key === section.key;
              const count = sectionCount(section.key);
              return (
                <div key={section.key}>
                  {/* Section row */}
                  <div
                    className={cn(
                      "group flex items-center gap-2 px-2 py-2 transition-colors",
                      isSelected ? "bg-brand-green/10" : "hover:bg-neutral/25",
                    )}
                  >
                    <button
                      type="button"
                      aria-label={isOpen ? "Thu gọn" : "Mở rộng"}
                      onClick={() => setExpanded((prev) => ({ ...prev, [section.key]: !isOpen }))}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-navy/40 hover:bg-neutral/40 hover:text-navy"
                    >
                      <ChevronRight size={16} className={cn("transition-transform", isOpen && "rotate-90")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelection({ type: "section", key: section.key });
                        setExpanded((prev) => ({ ...prev, [section.key]: true }));
                      }}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-green/10 text-brand-green">
                        <MenuIcon name={section.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-sm font-extrabold uppercase tracking-wide",
                            section.title ? "text-navy" : "italic text-navy/35",
                          )}
                        >
                          {section.title || "Nhóm chưa đặt tên"}
                        </span>
                        <span className="block text-xs text-navy/45">{section.items.length} mục bên trong</span>
                      </span>
                    </button>
                    <CountPill count={count} />
                    <div className="flex shrink-0 items-center">
                      <IconButton label="Chuyển lên trên" disabled={si === 0} onClick={() => moveSection(si, -1)}>
                        <ArrowUp size={14} />
                      </IconButton>
                      <IconButton label="Chuyển xuống dưới" disabled={si === state.sections.length - 1} onClick={() => moveSection(si, 1)}>
                        <ArrowDown size={14} />
                      </IconButton>
                    </div>
                  </div>

                  {/* Items */}
                  {isOpen && (
                    <div className="border-t border-gray-light/40 bg-cream/25 py-1 pl-10 pr-2">
                      {section.items.map((entry, ii) => {
                        const itemSelected = selection?.type === "item" && selection.key === entry.key;
                        const n = itemCount(section.key, ii);
                        return (
                          <div
                            key={entry.key}
                            className={cn(
                              "group flex items-center gap-2 rounded-xl px-2 py-2 transition-colors",
                              itemSelected ? "bg-brand-green/12 ring-1 ring-brand-green/30" : "hover:bg-white",
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => setSelection({ type: "item", sectionKey: section.key, key: entry.key })}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                            >
                              <MenuIcon name={entry.icon} size={14} className="shrink-0 text-brand-green" />
                              <span className="min-w-0 flex-1">
                                <span className={cn("block truncate text-sm font-semibold", entry.name ? "text-navy" : "italic text-navy/35")}>
                                  {entry.name || "Mục chưa đặt tên"}
                                </span>
                                <span className="block truncate text-xs text-navy/45">
                                  {entry.categories.length === 0 ? (
                                    <span className="font-semibold text-rose-500">Chưa chọn danh mục</span>
                                  ) : (
                                    <>Gồm: {entry.categories.map(categoryLabel).join(", ")}</>
                                  )}
                                  {entry.brand && <span className="font-semibold text-navy/60"> · chỉ hãng {brandName(entry.brand)}</span>}
                                </span>
                              </span>
                            </button>
                            <CountPill count={n} subtle />
                            <div className="flex shrink-0 items-center">
                              <IconButton label="Chuyển lên trên" disabled={ii === 0} onClick={() => moveItem(section.key, ii, -1)}>
                                <ArrowUp size={13} />
                              </IconButton>
                              <IconButton
                                label="Chuyển xuống dưới"
                                disabled={ii === section.items.length - 1}
                                onClick={() => moveItem(section.key, ii, 1)}
                              >
                                <ArrowDown size={13} />
                              </IconButton>
                            </div>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => addItem(section.key)}
                        className="my-1 flex w-full cursor-pointer items-center gap-2 rounded-xl border border-dashed border-navy/15 px-3 py-2 text-left text-sm font-semibold text-navy/55 hover:border-brand-green hover:bg-white hover:text-brand-green"
                      >
                        <Plus size={15} /> Thêm mục vào nhóm này
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Unassigned — mirrors the auto section on the website */}
            <div className="bg-amber-50/40">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Inbox size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-extrabold uppercase tracking-wide text-navy">
                    Sản phẩm chưa có chỗ trong menu
                  </div>
                  <div className="text-xs text-navy/55">
                    {resolved.unassigned.length === 0
                      ? "Tốt! Mọi sản phẩm đều đã có chỗ trong menu."
                      : state.showUnassigned
                        ? `Đang tạm hiện ở nhóm “${state.unassignedTitle || "DANH MỤC MỚI"}”. Chọn nhóm phù hợp để đưa vào.`
                        : "Khách đang không thấy các sản phẩm này trong menu. Chọn nhóm để đưa vào."}
                  </div>
                </div>
                <CountPill count={unassignedTotal} tone="amber" />
              </div>
              {resolved.unassigned.length > 0 && (
                <div className="space-y-1 pb-3 pl-14 pr-4">
                  {resolved.unassigned.map((category) => (
                    <div key={category.slug} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-amber-200/70">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-navy">{category.name}</div>
                        <div className="text-xs text-navy/45">{category.count} sản phẩm</div>
                      </div>
                      <Select
                        value=""
                        aria-label={`Xếp ${category.name} vào nhóm`}
                        onChange={(event) => {
                          if (event.target.value) addItem(event.target.value, { name: category.name, categories: [category.slug] });
                        }}
                        className="h-9 w-48 text-sm"
                      >
                        <option value="">Đưa vào nhóm…</option>
                        {state.sections.map((section) => (
                          <option key={section.key} value={section.key}>
                            {section.title || "Nhóm chưa đặt tên"}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ---------------- Detail panel ---------------- */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-gray-light bg-white shadow-xs">
            {selectedItem && selectedSection ? (
              <Panel
                eyebrow={selectedSection.title || "Nhóm chưa đặt tên"}
                title={selectedItem.name || "Mục mới"}
                count={itemCount(selectedSection.key, selectedItemIndex)}
                onClose={() => setSelection(null)}
              >
                <Field label="Tên mục">
                  <Input
                    autoFocus={selectedItem.isNew}
                    value={selectedItem.name}
                    placeholder="vd. Khóa cửa gỗ"
                    onChange={(event) =>
                      updateItem(selectedSection.key, selectedItem.key, {
                        name: event.target.value,
                        ...(selectedItem.isNew
                          ? { id: uniqueMenuId(event.target.value || "muc-moi", takenIds(selectedItem.key)) }
                          : {}),
                      })
                    }
                    className="h-10"
                  />
                </Field>

                <Field label="Gồm những loại sản phẩm nào" hint="Mục này sẽ hiện tất cả sản phẩm thuộc các loại dưới đây.">
                  <div className="space-y-2">
                    {selectedItem.categories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedItem.categories.map((slug) => {
                          const option = categoryBySlug.get(slug);
                          const empty = !option || option.count === 0;
                          return (
                            <span
                              key={slug}
                              title={slug}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-lg py-1 pl-2.5 pr-1.5 text-xs font-semibold",
                                empty ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200" : "bg-neutral/40 text-navy",
                              )}
                            >
                              {option?.name ?? slug}
                              <span className="font-normal text-navy/45">{option?.count ?? 0}</span>
                              <button
                                type="button"
                                aria-label={`Bỏ ${option?.name ?? slug}`}
                                className="flex h-4 w-4 cursor-pointer items-center justify-center rounded text-navy/40 hover:bg-white hover:text-rose-600"
                                onClick={() =>
                                  updateItem(selectedSection.key, selectedItem.key, {
                                    categories: selectedItem.categories.filter((c) => c !== slug),
                                  })
                                }
                              >
                                <X size={11} />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <Select
                      value=""
                      onChange={(event) => {
                        const slug = event.target.value;
                        if (!slug) return;
                        const fillName = selectedItem.isNew && !selectedItem.name.trim();
                        updateItem(selectedSection.key, selectedItem.key, {
                          categories: [...selectedItem.categories, slug],
                          // Mục mới chưa đặt tên → lấy tên danh mục đầu tiên
                          ...(fillName ? { name: categoryLabel(slug), id: uniqueMenuId(slug, takenIds(selectedItem.key)) } : {}),
                        });
                      }}
                      className="h-10 text-sm"
                    >
                      <option value="">+ Chọn thêm loại sản phẩm…</option>
                      {categoryOptions
                        .filter((option) => !selectedItem.categories.includes(option.slug))
                        .map((option) => (
                          <option key={option.slug} value={option.slug}>
                            {option.name} ({option.count} sản phẩm)
                          </option>
                        ))}
                    </Select>
                    {selectedItem.categories.length === 0 && (
                      <p className="text-xs font-semibold text-rose-600">Hãy chọn ít nhất 1 loại sản phẩm.</p>
                    )}
                  </div>
                </Field>

                <Field label="Chỉ hiện sản phẩm của hãng" hint="Để “Tất cả hãng” nếu không cần giới hạn.">
                  <Select
                    value={selectedItem.brand ?? ""}
                    onChange={(event) =>
                      updateItem(selectedSection.key, selectedItem.key, { brand: event.target.value || undefined })
                    }
                    className="h-10 text-sm"
                  >
                    <option value="">Tất cả hãng</option>
                    {selectedItem.brand && !brandOptions.some((option) => option.value === selectedItem.brand) && (
                      <option value={selectedItem.brand}>{selectedItem.brand} (0)</option>
                    )}
                    {brandOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div className="space-y-4">
                  <Field label="Nằm trong nhóm">
                    <Select
                      value={selectedSection.key}
                      onChange={(event) => moveItemToSection(selectedSection.key, selectedItem.key, event.target.value)}
                      className="h-10 text-sm"
                    >
                      {state.sections.map((section) => (
                        <option key={section.key} value={section.key}>
                          {section.title || "Nhóm chưa đặt tên"}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Biểu tượng">
                    <IconSelect
                      value={selectedItem.icon}
                      onChange={(icon) => updateItem(selectedSection.key, selectedItem.key, { icon })}
                    />
                  </Field>
                </div>

                <LinkInfo id={selectedItem.id} />

                <div className="flex justify-end border-t border-gray-light/60 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => removeItem(selectedSection.key, selectedItem.key)}
                  >
                    <Trash2 size={14} /> Xóa mục này
                  </Button>
                </div>
              </Panel>
            ) : selectedSection ? (
              <Panel
                eyebrow="Nhóm"
                title={selectedSection.title || "Nhóm mới"}
                count={sectionCount(selectedSection.key)}
                onClose={() => setSelection(null)}
              >
                <Field label="Tên nhóm">
                  <Input
                    autoFocus={selectedSection.isNew}
                    value={selectedSection.title}
                    placeholder="vd. KHÓA ĐIỆN TỬ"
                    onChange={(event) =>
                      updateSection(selectedSection.key, {
                        title: event.target.value,
                        ...(selectedSection.isNew
                          ? { id: uniqueMenuId(event.target.value || "nhom-moi", takenIds(selectedSection.key)) }
                          : {}),
                      })
                    }
                    className="h-10 font-bold uppercase"
                  />
                </Field>
                <Field label="Biểu tượng">
                  <IconSelect value={selectedSection.icon} onChange={(icon) => updateSection(selectedSection.key, { icon })} />
                </Field>
                <p className="rounded-xl bg-neutral/25 px-3 py-2 text-xs leading-relaxed text-navy/60">
                  Bấm tên nhóm trên website sẽ hiện tất cả sản phẩm của {selectedSection.items.length} mục trong nhóm.
                </p>
                <LinkInfo id={selectedSection.id} />
                <div className="flex items-center justify-between gap-2 border-t border-gray-light/60 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs font-bold"
                    onClick={() => addItem(selectedSection.key)}
                  >
                    <Plus size={14} /> Thêm mục mới
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() =>
                      selectedSection.items.length === 0
                        ? removeSection(selectedSection.key)
                        : setConfirm({
                            kind: "delete-section",
                            key: selectedSection.key,
                            title: selectedSection.title || "Nhóm chưa đặt tên",
                            itemCount: selectedSection.items.length,
                          })
                    }
                  >
                    <Trash2 size={14} /> Xóa nhóm này
                  </Button>
                </div>
              </Panel>
            ) : (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green">
                  <MousePointerClick size={20} />
                </span>
                <p className="mt-3 text-base font-bold text-navy">Bấm vào một nhóm hoặc mục bên trái</p>
                <p className="mt-1 text-sm leading-relaxed text-navy/55">
                  Khung này sẽ hiện ra để bạn sửa tên, chọn loại sản phẩm hoặc xóa.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-light bg-white px-4 py-3 shadow-xs">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy">
              <input
                type="checkbox"
                checked={state.showUnassigned}
                onChange={(event) => setState((prev) => ({ ...prev, showUnassigned: event.target.checked }))}
                className="h-4 w-4 accent-[#7AB648]"
              />
              Tạm hiện sản phẩm chưa có chỗ trong một nhóm riêng
            </label>
            {state.showUnassigned && (
              <Input
                value={state.unassignedTitle}
                placeholder="DANH MỤC MỚI"
                aria-label="Tên nhóm tạm"
                onChange={(event) => setState((prev) => ({ ...prev, unassignedTitle: event.target.value }))}
                className="mt-2 h-9 text-xs font-bold uppercase"
              />
            )}
          </div>

          {overlaps.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <div className="flex items-center gap-2 font-extrabold">
                <AlertTriangle size={14} /> Có sản phẩm đang hiện ở 2 nhóm
              </div>
              <ul className="mt-1.5 space-y-0.5">
                {overlaps.slice(0, 5).map((entry) => (
                  <li key={`${entry.a}-${entry.b}`}>
                    {entry.count} sản phẩm vừa ở “{entry.a}” vừa ở “{entry.b}”
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Sticky save bar */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-light bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(6,43,61,0.08)] backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              {validationError ? (
                <>
                  <AlertTriangle size={15} className="shrink-0 text-amber-600" />
                  <span className="truncate font-semibold text-amber-800">{validationError}</span>
                </>
              ) : (
                <span className="text-sm font-semibold text-navy/80">Bạn có thay đổi chưa lưu. Bấm “Lưu thay đổi” để cập nhật website.</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 text-sm font-semibold" disabled={saving} onClick={handleUndo}>
                <Undo2 size={14} /> Bỏ thay đổi
              </Button>
              <Button
                type="button"
                variant="brand"
                size="sm"
                className="h-11 gap-1.5 px-6 text-sm font-bold"
                disabled={saving || Boolean(validationError)}
                onClick={handleSave}
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Lưu thay đổi
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === "reset" ? "Khôi phục menu mặc định?" : `Xóa nhóm “${confirm?.kind === "delete-section" ? confirm.title : ""}”?`}
        description={
          confirm?.kind === "reset"
            ? "Menu tùy chỉnh sẽ bị xóa và website dùng lại menu mặc định ngay. Không thể hoàn tác."
            : `Nhóm có ${confirm?.kind === "delete-section" ? confirm.itemCount : 0} mục. Sản phẩm của các mục này sẽ chuyển sang nhóm tự động. Thay đổi chỉ áp dụng khi bấm “Lưu thay đổi”.`
        }
        confirmText={confirm?.kind === "reset" ? "Khôi phục" : "Xóa nhóm"}
        loading={saving}
        onConfirm={() => {
          if (confirm?.kind === "reset") void persist(null);
          if (confirm?.kind === "delete-section") removeSection(confirm.key);
          setConfirm(null);
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

function CountPill({ count, subtle, tone }: { count: number; subtle?: boolean; tone?: "amber" }) {
  return (
    <span
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
        tone === "amber"
          ? "bg-amber-100 text-amber-800"
          : count === 0
            ? "bg-rose-50 text-rose-500"
            : subtle
              ? "text-navy/50"
              : "bg-brand-green/10 text-brand-green",
      )}
      title={count === 0 ? "Chưa có sản phẩm — sẽ bị ẩn trên website" : `${count} sản phẩm`}
    >
      {count === 0 ? "Trống – đang ẩn" : `${count} sản phẩm`}
    </span>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-navy/50 transition-colors hover:bg-neutral/50 hover:text-navy disabled:cursor-not-allowed disabled:opacity-20"
    >
      {children}
    </button>
  );
}

function Panel({
  eyebrow,
  title,
  count,
  onClose,
  children,
}: {
  eyebrow: string;
  title: string;
  count: number;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start gap-3 border-b border-gray-light/70 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[10px] font-extrabold uppercase tracking-wider text-navy/40">{eyebrow}</div>
          <div className="truncate text-base font-black text-navy">{title}</div>
        </div>
        <CountPill count={count} />
        <button
          type="button"
          aria-label="Đóng"
          onClick={onClose}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-navy/40 hover:bg-neutral/40 hover:text-navy"
        >
          <X size={15} />
        </button>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-navy/50">{label}</div>
      {children}
      {hint && <p className="mt-1 text-[11px] text-navy/45">{hint}</p>}
    </div>
  );
}

/** Thông tin kỹ thuật, ẩn mặc định để không làm rối người dùng */
function LinkInfo({ id }: { id: string }) {
  return (
    <details className="text-xs text-navy/45">
      <summary className="cursor-pointer select-none font-semibold hover:text-navy/70">Đường dẫn trên website</summary>
      <code className="mt-1.5 block break-all rounded bg-neutral/40 px-2 py-1 text-navy/70">/products?cat={id}</code>
      <span className="mt-1 block">Đường dẫn không đổi khi bạn đổi tên, nên các link đã chia sẻ vẫn mở đúng.</span>
    </details>
  );
}

const ICON_OPTIONS = Object.entries(MENU_ICONS).map(([value, { label }]) => ({ value, label }));

function IconSelect({ value, onChange }: { value?: string; onChange: (icon: string) => void }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-green">
        <MenuIcon name={value} size={15} />
      </span>
      <Select
        value={value ?? "box"}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Icon"
        className="h-9 pl-9 text-xs"
        options={ICON_OPTIONS}
      />
    </div>
  );
}

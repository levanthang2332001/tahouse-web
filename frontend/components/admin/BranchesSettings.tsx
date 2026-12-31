"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Building2, Loader2, Map as MapIcon, MapPin, Phone, Plus, RefreshCw, RotateCcw, Store, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { BranchImagesEditor } from "@/components/admin/BranchImagesEditor";
import type { StoreAddress, StoreSettings } from "@/lib/types/store-settings";

type Errors = Record<string, string>;

const URL_RE = /^https?:\/\/\S+$/i;
const PHONE_RE = /^[0-9+().\s-]{6,20}$/;

/** The main showroom is the one marked main (first entry as fallback); every other address is a branch */
const mainIndexOf = (addresses: StoreAddress[]) =>
  addresses.length === 0 ? -1 : Math.max(addresses.findIndex((a) => a.isMain), 0);

const copy = (addresses: StoreAddress[] | undefined) =>
  (addresses ?? []).map((a) => ({ ...a, mapUrl: a.mapUrl ?? "", phone: a.phone ?? "", images: [...(a.images ?? [])] }));

/** Stable id for a branch added here (only called from the "Thêm chi nhánh" click) */
const newBranchId = () => `addr-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function validate(addresses: StoreAddress[]): Errors {
  const errors: Errors = {};
  const main = mainIndexOf(addresses);
  addresses.forEach((a, i) => {
    if (i === main) return;
    if (!a.branchName.trim()) errors[`branch.${i}`] = "Không được để trống";
    if (!a.address.trim()) errors[`addr.${i}`] = "Không được để trống";
    const map = a.mapUrl?.trim();
    if (map && !URL_RE.test(map)) errors[`map.${i}`] = "Link phải bắt đầu bằng https://";
    const phone = a.phone?.trim();
    if (phone && !PHONE_RE.test(phone)) errors[`phone.${i}`] = "Số điện thoại không hợp lệ";
  });
  return errors;
}

/** The images the server kept for each branch, to tell a real save from an old backend that drops them */
const imagesById = (addresses: StoreAddress[]) =>
  JSON.stringify(addresses.map((a) => [a.id ?? "", a.branchName.trim(), a.images ?? []]));

function Field({
  label,
  error,
  icon: Icon,
  iconClassName,
  children,
}: {
  label: string;
  error?: string;
  icon: React.ElementType;
  iconClassName: string;
  children: React.ReactElement<{ className?: string }>;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block truncate text-xs font-semibold text-navy/80">{label}</span>
      <span className="relative block">
        <Icon size={17} className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${iconClassName}`} />
        {React.cloneElement(children, { className: `pl-11 ${children.props.className ?? ""}` })}
      </span>
      {error && (
        <span className="flex items-center gap-1 text-xs text-[#c0283a]">
          <AlertCircle size={12} /> {error}
        </span>
      )}
    </label>
  );
}

/**
 * Showrooms other than the main one: name, address, directions link and photos. The storefront shows them as
 * tabs in the homepage showroom section, and lists them on the contact page and in the footer.
 */
export default function BranchesSettings() {
  const [loaded, setLoaded] = useState<StoreAddress[] | null>(null);
  const [addresses, setAddresses] = useState<StoreAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể tải danh sách chi nhánh");
      const list = copy((data.settings as StoreSettings).addresses);
      setLoaded(list);
      setAddresses(copy(list));
      setErrors({});
    } catch (err) {
      // Không cho sửa khi chưa tải được: lưu lúc này sẽ ghi đè địa chỉ thật
      setLoadError(err instanceof Error ? err.message : "Không thể tải danh sách chi nhánh");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch on mount; the setState calls happen after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const dirty = loaded !== null && JSON.stringify(addresses) !== JSON.stringify(loaded);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const update = (next: StoreAddress[]) => {
    setAddresses(next);
    // Once errors are shown, clear them as soon as the field is fixed (keys are by position)
    if (Object.keys(errors).length > 0) setErrors(validate(next));
  };
  const setBranch = (index: number, changes: Partial<StoreAddress>) =>
    update(addresses.map((a, i) => (i === index ? { ...a, ...changes } : a)));

  const handleSave = async () => {
    const nextErrors = validate(addresses);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Vui lòng kiểm tra lại các ô được đánh dấu đỏ");
      requestAnimationFrame(() =>
        document.querySelector("[data-branches] [aria-invalid='true']")?.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể lưu chi nhánh");
      const saved = copy((data.settings as StoreSettings | undefined)?.addresses);
      setLoaded(saved);
      setAddresses(copy(saved));
      // Backend cũ bỏ field lạ nhưng vẫn trả 200 → so ảnh trả về để không báo "đã lưu" giả
      if (imagesById(saved) !== imagesById(addresses)) {
        toast.warning("Đã lưu tên và địa chỉ, nhưng máy chủ chưa lưu ảnh chi nhánh (backend cần được cập nhật).");
      } else {
        toast.success("Đã lưu chi nhánh");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu chi nhánh");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-6 flex items-center justify-center gap-2 rounded-3xl border border-gray-light/80 bg-white p-10 text-sm text-navy/70">
        <Loader2 size={16} className="animate-spin" /> Đang tải chi nhánh...
      </div>
    );
  }

  if (loadError || !loaded) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#c0283a]/20 bg-[#c0283a]/5 p-5 text-sm text-[#c0283a]">
        <span className="flex items-center gap-2 font-medium">
          <AlertCircle size={16} /> {loadError || "Không có dữ liệu chi nhánh"}
        </span>
        <Button type="button" variant="outline" size="sm" onClick={load} className="gap-1.5 bg-white text-xs font-semibold">
          <RefreshCw size={13} /> Thử lại
        </Button>
      </div>
    );
  }

  const mainIndex = mainIndexOf(addresses);
  const branchIndexes = addresses.flatMap((_, i) => (i === mainIndex ? [] : [i]));
  const invalid = (key: string) =>
    errors[key] ? { "aria-invalid": true as const, className: "border-[#c0283a] focus-visible:ring-[#c0283a]" } : {};

  return (
    <section data-branches className="mt-6 space-y-4 rounded-3xl border border-gray-light/80 bg-white p-6 shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#db2777]/10 text-[#db2777]">
            <Building2 size={21} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-navy">Chi nhánh khác</h2>
            <p className="text-xs text-navy/60">
              Showroom ngoài {addresses[mainIndex]?.branchName || "trụ sở chính"}: khách chọn chi nhánh ở khu Showroom trang chủ,
              xem ở trang Liên hệ và chân trang
            </p>
          </div>
        </div>
      </header>

      {branchIndexes.length === 0 && (
        <p className="rounded-2xl border border-dashed border-gray-light bg-[#FAF9F5] px-4 py-5 text-center text-xs text-navy/60">
          Chưa có chi nhánh nào khác. Bấm &quot;Thêm chi nhánh&quot; để thêm địa chỉ và ảnh cho chi nhánh mới.
        </p>
      )}

      {branchIndexes.map((i, n) => {
        const b = addresses[i];
        return (
          <div key={b.id ?? i} className="space-y-4 rounded-2xl border border-gray-light/80 bg-[#FCFBF8] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-navy">
                Chi nhánh {n + 1}
                {b.branchName.trim() && <span className="font-semibold text-navy/60"> · {b.branchName.trim()}</span>}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => update(addresses.filter((_, j) => j !== i))}
                className="h-8 gap-1.5 text-xs font-semibold text-[#c0283a] hover:bg-[#c0283a]/10 hover:text-[#c0283a]"
              >
                <Trash2 size={13} /> Xoá chi nhánh
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label="Tên chi nhánh" icon={Store} iconClassName="text-[#db2777]" error={errors[`branch.${i}`]}>
                <Input
                  value={b.branchName}
                  placeholder="VD: Showroom Quận 7"
                  onChange={(e) => setBranch(i, { branchName: e.target.value })}
                  {...invalid(`branch.${i}`)}
                />
              </Field>
              <Field label="Địa chỉ" icon={MapPin} iconClassName="text-[#c0283a]" error={errors[`addr.${i}`]}>
                <Input
                  value={b.address}
                  placeholder="Số nhà, đường, phường, quận, tỉnh/thành"
                  onChange={(e) => setBranch(i, { address: e.target.value })}
                  {...invalid(`addr.${i}`)}
                />
              </Field>
              <Field label="Số điện thoại (không bắt buộc)" icon={Phone} iconClassName="text-[#3f8f1f]" error={errors[`phone.${i}`]}>
                <Input
                  type="tel"
                  inputMode="tel"
                  value={b.phone ?? ""}
                  placeholder="Trống = dùng hotline chung"
                  onChange={(e) => setBranch(i, { phone: e.target.value })}
                  {...invalid(`phone.${i}`)}
                />
              </Field>
              <Field label="Link chỉ đường (không bắt buộc)" icon={MapIcon} iconClassName="text-[#c2700a]" error={errors[`map.${i}`]}>
                <Input
                  type="url"
                  value={b.mapUrl ?? ""}
                  placeholder="https://maps.app.goo.gl/..."
                  onChange={(e) => setBranch(i, { mapUrl: e.target.value })}
                  {...invalid(`map.${i}`)}
                />
              </Field>
            </div>
            <BranchImagesEditor
              images={b.images ?? []}
              branchName={b.branchName.trim()}
              onChange={(images) => setBranch(i, { images })}
            />
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-light/60 pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            update([
              ...addresses,
              { id: newBranchId(), branchName: "", address: "", mapUrl: "", isMain: false, images: [] },
            ])
          }
          className="gap-1.5 bg-white text-xs font-semibold"
        >
          <Plus size={13} /> Thêm chi nhánh
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs ${dirty ? "font-semibold text-amber-700" : "text-navy/50"}`}>
            {dirty ? "Có thay đổi chưa lưu" : "Đã lưu"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!dirty || saving}
            onClick={() => {
              setAddresses(copy(loaded));
              setErrors({});
            }}
            className="gap-1.5 bg-white text-xs font-semibold"
          >
            <RotateCcw size={13} /> Hoàn tác
          </Button>
          <Button type="button" variant="brand" size="sm" disabled={!dirty || saving} onClick={handleSave} className="gap-1.5 text-xs font-bold">
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" /> Đang lưu...
              </>
            ) : (
              "Lưu chi nhánh"
            )}
          </Button>
        </div>
      </div>
      {branchIndexes.length > 0 && (
        <p className="text-[11px] text-navy/50">
          Không có số điện thoại thì chi nhánh hiện hotline chung. Không có link chỉ đường thì nút &quot;Chỉ đường&quot; tự
          mở Google Maps theo địa chỉ. Chi nhánh chưa có ảnh sẽ hiện ảnh giữ chỗ.
        </p>
      )}
    </section>
  );
}

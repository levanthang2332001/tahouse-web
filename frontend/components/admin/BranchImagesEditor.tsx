"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { summarizeUploadErrors, uploadAdminFile } from "@/lib/admin/upload-client";

export const MAX_BRANCH_IMAGES = 20;
const MAX_BYTES = 15 * 1024 * 1024;

/**
 * Photos of one branch: upload several at once, reorder, remove. The first photo is the cover.
 * Changes only reach the site when the settings form is saved.
 */
export function BranchImagesEditor({
  images,
  onChange,
  branchName,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  branchName: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const room = MAX_BRANCH_IMAGES - images.length;

  const upload = async (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (picked.length === 0) return;
    const errors: string[] = [];
    const files = picked.filter((file) => {
      if (!file.type.startsWith("image/")) errors.push(`${file.name}: không phải tệp ảnh`);
      else if (file.size > MAX_BYTES) errors.push(`${file.name}: lớn hơn 15 MB`);
      else return true;
      return false;
    });
    if (files.length > room) {
      errors.push(`chỉ thêm được ${room} ảnh nữa (tối đa ${MAX_BRANCH_IMAGES} ảnh mỗi chi nhánh)`);
      files.splice(room);
    }

    const uploaded: string[] = [];
    setUploading({ done: 0, total: files.length });
    for (const file of files) {
      try {
        uploaded.push(await uploadAdminFile(file, { folder: "store" }));
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `${file.name}: lỗi tải lên`);
      }
      setUploading((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setUploading(null);

    if (uploaded.length > 0) {
      onChange([...images, ...uploaded]);
      toast.success(`Đã tải ${uploaded.length} ảnh cho ${branchName || "chi nhánh"}. Bấm "Lưu thay đổi" để áp dụng.`);
    }
    if (errors.length > 0) toast.error(summarizeUploadErrors(errors));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-navy/80">
        <span>
          Ảnh chi nhánh <span className="font-normal text-navy/50">({images.length}/{MAX_BRANCH_IMAGES})</span>
        </span>
        {images.length > 1 && <span className="font-normal text-navy/50">Ảnh đầu tiên là ảnh đại diện</span>}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {images.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-gray-light/80 bg-gray-100"
          >
            <Image src={src} alt={`${branchName} — ảnh ${i + 1}`} fill sizes="160px" className="object-cover" unoptimized />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#3f741b]">
                <Star size={10} className="fill-current" /> Đại diện
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <span className="flex gap-1">
                <IconButton label="Chuyển ảnh sang trái" disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <ArrowLeft size={12} />
                </IconButton>
                <IconButton label="Chuyển ảnh sang phải" disabled={i === images.length - 1} onClick={() => move(i, i + 1)}>
                  <ArrowRight size={12} />
                </IconButton>
              </span>
              <IconButton label="Xoá ảnh" danger onClick={() => onChange(images.filter((_, j) => j !== i))}>
                <Trash2 size={12} />
              </IconButton>
            </div>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading !== null}
            className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-light bg-[#FAF9F5] text-[11px] font-semibold text-navy/60 transition-colors hover:border-brand-green hover:text-brand-green disabled:cursor-wait"
          >
            {uploading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang tải {uploading.done}/{uploading.total}
              </>
            ) : (
              <>
                <ImagePlus size={18} />
                Thêm ảnh
              </>
            )}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-navy shadow-sm transition-colors disabled:opacity-30 ${
        danger ? "hover:bg-[#c0283a] hover:text-white" : "hover:bg-white"
      }`}
    >
      {children}
    </button>
  );
}

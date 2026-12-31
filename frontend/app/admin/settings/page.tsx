"use client";

import React, { useState } from "react";
import {
  User,
  Key,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Server,
  RefreshCw,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StoreSettingsForm from "@/components/admin/StoreSettingsForm";
import HeroBannersSettings from "@/components/admin/HeroBannersSettings";
import StoreImagesSettings from "@/components/admin/StoreImagesSettings";
import BranchesSettings from "@/components/admin/BranchesSettings";
import PromoBannersSettings from "@/components/admin/PromoBannersSettings";

export default function AdminSettingsPage() {
  const { user, login, logout } = useAdminAuth();

  // Profile Form State
  const [fullName, setFullName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [prevUserId, setPrevUserId] = useState(user?.id);
  const [savingProfile, setSavingProfile] = useState(false);

  // Security Form State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // System Ping State
  const [pingStatus, setPingStatus] = useState<"idle" | "testing" | "ok" | "error">("idle");
  const [pingLatency, setPingLatency] = useState<number | null>(null);

  if (user && user.id !== prevUserId) {
    setPrevUserId(user.id);
    setFullName(user.name || "");
    setEmail(user.email || "");
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Không thể cập nhật hồ sơ");
      }

      if (data.user) {
        login(data.user);
      }

      toast.success("Cập nhật thông tin quản trị viên thành công!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi cập nhật hồ sơ");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có tối thiểu 6 ký tự");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Xác nhận mật khẩu mới không trùng khớp");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Đổi mật khẩu thất bại");
      }

      toast.success("Đổi mật khẩu thành công! Vui lòng ghi nhớ mật khẩu mới.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi khi đổi mật khẩu");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    if (
      !confirm(
        "Bạn có chắc muốn đăng xuất khỏi TẤT CẢ các thiết bị? Mọi phiên làm việc khác sẽ bị thu hồi.",
      )
    ) {
      return;
    }

    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      toast.success("Đã đăng xuất khỏi tất cả thiết bị thành công");
      logout();
    } catch {
      toast.error("Không thể hoàn tất đăng xuất toàn bộ");
    }
  };

  const testBackendConnection = async () => {
    setPingStatus("testing");
    const start = Date.now();
    try {
      const res = await fetch("/api/brands", { cache: "no-store" });
      const latency = Date.now() - start;
      if (res.ok) {
        setPingLatency(latency);
        setPingStatus("ok");
        toast.success(`Kết nối Backend thành công! Độ trễ: ${latency}ms`);
      } else {
        setPingStatus("error");
        toast.error("Không thể kết nối đến máy chủ Backend");
      }
    } catch {
      setPingStatus("error");
      toast.error("Lỗi mạng khi kiểm tra kết nối Backend");
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-black text-navy tracking-tight">
            Cài đặt & Tài khoản Quản trị
          </h1>
          <Badge variant="outline" className="bg-brand-green/10 text-brand-green border-brand-green/30 font-bold">
            {user?.role || "superadmin"}
          </Badge>
        </div>
        <p className="text-xs sm:text-sm text-navy/60 mt-1">
          Thông tin liên hệ của cửa hàng, hồ sơ quản trị viên và kết nối hệ thống Backend
        </p>
      </div>

      <Tabs defaultValue="store">
        <TabsList>
          <TabsTrigger value="store">Thông tin cửa hàng</TabsTrigger>
          <TabsTrigger value="banners">Banner Hero (Trang chủ)</TabsTrigger>
          <TabsTrigger value="store-images">Showroom & Chi nhánh</TabsTrigger>
          <TabsTrigger value="promo-banners">Banner Ưu đãi (Sản phẩm)</TabsTrigger>
          <TabsTrigger value="account">Tài khoản & bảo mật</TabsTrigger>
        </TabsList>

        <TabsContent value="store">
          <StoreSettingsForm />
        </TabsContent>

        <TabsContent value="banners">
          <HeroBannersSettings />
        </TabsContent>

        <TabsContent value="store-images">
          <StoreImagesSettings />
          <BranchesSettings />
        </TabsContent>

        <TabsContent value="promo-banners">
          <PromoBannersSettings />
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="rounded-3xl bg-white border border-gray-light/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-gray-light/60">
            <div className="h-10 w-10 rounded-2xl bg-brand-green/10 text-brand-green flex items-center justify-center font-bold">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-navy">Thông tin tài khoản</h2>
              <p className="text-xs text-navy/50">Họ tên hiển thị và email liên kết</p>
            </div>
          </div>



          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Tên tài khoản (Username)</label>
              <Input
                type="text"
                value={user?.username || "admin"}
                disabled
                className="text-xs bg-slate-50 cursor-not-allowed font-mono text-navy/60"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Họ và tên hiển thị</label>
              <Input
                type="text"
                placeholder="VD: Quản Trị Viên TA House"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="text-xs font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Email liên hệ</label>
              <Input
                type="email"
                placeholder="admin@tahouse.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-xs font-medium"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="brand"
                size="sm"
                disabled={savingProfile}
                className="text-xs font-bold gap-1.5 w-full sm:w-auto"
              >
                {savingProfile ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <span>Lưu thông tin hồ sơ</span>
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Security & Password Card */}
        <div className="rounded-3xl bg-white border border-gray-light/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-gray-light/60">
            <div className="h-10 w-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Key size={20} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-navy">Bảo mật & Đổi mật khẩu</h2>
              <p className="text-xs text-navy/50">Cập nhật mật khẩu tài khoản quản trị</p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Mật khẩu hiện tại</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Mật khẩu mới (Tối thiểu 6 ký tự)</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-navy">Xác nhận mật khẩu mới</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="brand"
                size="sm"
                disabled={changingPassword}
                className="text-xs font-bold gap-1.5 w-full sm:w-auto"
              >
                {changingPassword ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <span>Cập nhật mật khẩu mới</span>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Backend & Sessions Management Card */}
      <div className="rounded-3xl bg-white border border-gray-light/80 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-gray-light/60">
          <div className="h-10 w-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Server size={20} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-navy">Hệ thống Backend & Phiên đăng nhập</h2>
            <p className="text-xs text-navy/50">Trạng thái kết nối máy chủ REST API và quản lý phiên</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Health check */}
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-gray-light/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-navy">Kết nối Backend API:</span>
              {pingStatus === "ok" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-green">
                  <CheckCircle2 size={13} /> {pingLatency}ms (Online)
                </span>
              ) : pingStatus === "error" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-600">
                  <AlertCircle size={13} /> Lỗi kết nối
                </span>
              ) : (
                <span className="text-[11px] text-navy/50">Chưa kiểm tra</span>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={testBackendConnection}
              disabled={pingStatus === "testing"}
              className="text-xs font-semibold gap-1.5 w-full bg-white h-8"
            >
              <RefreshCw size={13} className={pingStatus === "testing" ? "animate-spin" : ""} />
              <span>Kiểm tra độ trễ máy chủ</span>
            </Button>
          </div>

          {/* Session Revoke */}
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-gray-light/80 space-y-3">
            <div>
              <span className="text-xs font-bold text-navy block">Phiên đăng nhập đa thiết bị:</span>
              <span className="text-[11px] text-navy/50">
                Thu hồi toàn bộ Refresh Token trên các trình duyệt và thiết bị khác.
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogoutAll}
              className="text-xs font-bold gap-1.5 w-full bg-white text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 h-8"
            >
              <LogOut size={13} />
              <span>Đăng xuất tất cả thiết bị</span>
            </Button>
          </div>
        </div>
      </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

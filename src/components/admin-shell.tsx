"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Gift,
  PlayCircle,
  Trophy,
  BarChart3,
  Settings,
  Monitor,
  Menu,
  X,
  LogOut,
  Wifi,
  WifiOff,
  UserCircle2,
  ShieldCheck,
} from "lucide-react";
import { MasqueradeMaskAccent } from "./masquerade-art";
import { usePrototypeStore } from "@/context/prototype-store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/participants", label: "Peserta", icon: Users },
  { href: "/admin/prizes", label: "Hadiah", icon: Gift },
  { href: "/admin/draw", label: "Undian", icon: PlayCircle },
  { href: "/admin/winners", label: "Pemenang", icon: Trophy },
  { href: "/admin/reports", label: "Laporan", icon: BarChart3 },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings, adminOnly: true },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { supabaseMode, currentUser, setMockRole, eventSettings, realtimeConnected } =
    usePrototypeStore();

  const handleSignOut = async () => {
    if (supabaseMode) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="relative flex h-full flex-col overflow-hidden border-r border-[#D8B66A]/15 bg-[#0E0C12]">
      {/* Subtle top burgundy aura */}
      <div
        className="pointer-events-none absolute -top-16 left-1/2 h-40 w-44 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #651B2A 0%, transparent 70%)" }}
      />

      {/* Decorative masquerade accent (not a brand logo) */}
      <div className="relative flex items-center justify-center px-6 pb-5 pt-7">
        <MasqueradeMaskAccent className="h-8 w-16 opacity-95" />
      </div>

      <div className="mx-5 mb-4 h-px bg-gradient-to-r from-transparent via-[#D8B66A]/25 to-transparent" />

      {/* Navigation */}
      <nav className="relative flex-1 space-y-1 px-3" aria-label="Menu Utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          const lockedForOperator = item.adminOnly && currentUser.role !== "admin";

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "burgundy-pill-bg border border-[#D8B66A]/25 text-[#F7F1E5] shadow-[0_6px_20px_rgba(74,16,27,0.45)]"
                  : "border border-transparent text-[#A7A0A0] hover:bg-white/[0.03] hover:text-[#F7F1E5]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 transition ${
                    active ? "text-[#F4D995]" : "text-[#A7A0A0] group-hover:text-[#D8B66A]"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {lockedForOperator && (
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#A7A0A0]">
                  Admin
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom operator card + subtle burgundy/gold ribbon flourish */}
      <div className="relative mt-auto border-t border-[#D8B66A]/15 p-4">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-35"
          style={{
            background:
              "radial-gradient(120% 85% at 80% 100%, rgba(101,27,42,0.85) 0%, rgba(216,182,106,0.18) 45%, transparent 75%)",
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8B66A]/30 bg-[#151319] text-[#D8B66A]">
            <UserCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#F7F1E5]">{currentUser.name}</p>
            <p className="flex items-center gap-1 text-xs capitalize text-[#D8B66A]">
              <ShieldCheck className="h-3 w-3" />
              {currentUser.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Keluar ke halaman login"
            className="rounded-lg p-1.5 text-[#A7A0A0] transition hover:bg-white/5 hover:text-[#F7F1E5]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Prototype quick role toggle (hidden when real Supabase Auth is active) */}
        {!supabaseMode && (
          <div className="relative mt-3 flex items-center justify-between rounded-lg border border-[#D8B66A]/15 bg-[#151319]/80 px-2.5 py-1.5 text-[11px]">
            <span className="text-[#A7A0A0]">Simulasi Peran:</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMockRole("admin")}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  currentUser.role === "admin"
                    ? "bg-[#D8B66A] text-[#08090C]"
                    : "text-[#A7A0A0] hover:text-[#F7F1E5]"
                }`}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => setMockRole("operator")}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  currentUser.role === "operator"
                    ? "bg-[#D8B66A] text-[#08090C]"
                    : "text-[#A7A0A0] hover:text-[#F7F1E5]"
                }`}
              >
                Operator
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#08090C] text-[#F7F1E5]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw]">{sidebarContent}</div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="relative z-10 ml-2 mt-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#D8B66A]/30 bg-[#151319] text-[#F7F1E5]"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top operational bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#D8B66A]/12 bg-[#08090C]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#D8B66A]/20 p-2 text-[#D8B66A] lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-[#D8B66A]/30 bg-[#4A101B]/45 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#F4D995]">
                {supabaseMode ? "SUPABASE LIVE" : "UI PROTOTYPE · MOCK DATA"}
              </span>
              <span className="hidden text-xs text-[#A7A0A0] sm:inline">
                Kode Acara: <strong className="font-mono text-[#F7F1E5]">{eventSettings.event_code}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                realtimeConnected
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {realtimeConnected ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Stage Sync Siap</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Terputus (Simulasi)</span>
                </>
              )}
            </div>

            <Link
              href={`/stage/${eventSettings.event_code}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8B66A]/30 bg-[#151319] px-3.5 py-1.5 text-xs font-medium text-[#F4D995] transition hover:border-[#D8B66A]/60 hover:bg-[#1E1924]"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Buka Layar Panggung</span>
            </Link>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

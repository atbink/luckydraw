"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  Gift,
  CheckCircle2,
  Hourglass,
  Trophy,
  Upload,
  PlusCircle,
  Monitor,
  Play,
  Activity,
  Wifi,
  ArrowUpRight,
} from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";

export default function DashboardPage() {
  const {
    participants,
    prizes,
    winners,
    auditLogs,
    eventSettings,
    realtimeConnected,
    stagePayload,
  } = usePrototypeStore();

  const confirmedWinners = winners.filter((w) => w.status === "confirmed");
  const drawnPrizes = prizes.filter((p) => p.status === "completed").length;
  const remainingPrizes = prizes.filter((p) => p.status === "active").length;

  const stats = [
    {
      label: "Total Peserta",
      value: participants.length.toLocaleString("id-ID"),
      sub: `${participants.filter((p) => !p.has_won).length} kandidat belum menang`,
      icon: Users,
    },
    {
      label: "Total Hadiah",
      value: prizes.length.toString(),
      sub: `${prizes.reduce((acc, p) => acc + p.winner_quota, 0)} total kuota pemenang`,
      icon: Gift,
    },
    {
      label: "Sudah Diundi",
      value: drawnPrizes.toString(),
      sub: `${confirmedWinners.length} pemenang terkonfirmasi`,
      icon: CheckCircle2,
    },
    {
      label: "Sisa Hadiah",
      value: remainingPrizes.toString(),
      sub: `Status panggung: ${stagePayload.state.replace("_", " ")}`,
      icon: Hourglass,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A7A0A0]">
            Kelola peserta, hadiah, pemenang, dan proses pengundian secara terpusat.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#D8B66A]/20 bg-[#151319] px-3.5 py-2 text-xs">
          <Wifi className={`h-3.5 w-3.5 ${realtimeConnected ? "text-emerald-400" : "text-amber-400"}`} />
          <span className="text-[#A7A0A0]">Realtime Stage:</span>
          <span className="font-medium text-[#F7F1E5]">
            {realtimeConnected ? "Terhubung (Prototype Sync)" : "Terputus"}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="luxury-card group rounded-2xl p-5 transition hover:border-[#D8B66A]/35"
            >
              <div className="flex items-start justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                  {stat.label}
                </p>
                <div className="rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] p-2 text-[#D8B66A]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-sans text-3xl font-bold tabular-nums text-[#F7F1E5]">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs text-[#A7A0A0]">{stat.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section className="luxury-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#F7F1E5]">Aksi Cepat</h2>
            <p className="text-xs text-[#A7A0A0]">
              Pintasan operasional untuk persiapan acara dan kendali layar panggung.
            </p>
          </div>
          <span className="hidden rounded-full border border-[#D8B66A]/20 bg-[#0E0C12] px-3 py-1 text-xs text-[#D8B66A] sm:inline-flex sm:items-center sm:gap-1.5">
            <Trophy className="h-3.5 w-3.5" />
            {confirmedWinners.length} Pemenang Tercatat
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/admin/participants?action=import"
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#D8B66A]/20 bg-[#1C1821]/80 px-4 py-6 text-center transition hover:border-[#D8B66A]/50 hover:bg-[#221D28]"
          >
            <Upload className="h-6 w-6 text-[#D8B66A]" />
            <div>
              <p className="text-sm font-semibold text-[#F7F1E5]">Import Peserta</p>
              <p className="mt-0.5 text-xs text-[#A7A0A0]">CSV / Excel</p>
            </div>
          </Link>

          <Link
            href="/admin/prizes?action=add"
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#D8B66A]/20 bg-[#1C1821]/80 px-4 py-6 text-center transition hover:border-[#D8B66A]/50 hover:bg-[#221D28]"
          >
            <PlusCircle className="h-6 w-6 text-[#D8B66A]" />
            <div>
              <p className="text-sm font-semibold text-[#F7F1E5]">Tambah Hadiah</p>
              <p className="mt-0.5 text-xs text-[#A7A0A0]">Atur kuota & urutan</p>
            </div>
          </Link>

          <Link
            href={`/stage/${eventSettings.event_code}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#D8B66A]/20 bg-[#1C1821]/80 px-4 py-6 text-center transition hover:border-[#D8B66A]/50 hover:bg-[#221D28]"
          >
            <Monitor className="h-6 w-6 text-[#D8B66A]" />
            <div>
              <p className="flex items-center justify-center gap-1 text-sm font-semibold text-[#F7F1E5]">
                Buka Layar Panggung
                <ArrowUpRight className="h-3.5 w-3.5 text-[#D8B66A]" />
              </p>
              <p className="mt-0.5 text-xs text-[#A7A0A0]">Fullscreen 16:9 LED</p>
            </div>
          </Link>

          <Link
            href="/admin/draw"
            className="gold-button-bg flex flex-col items-center justify-center gap-2.5 rounded-2xl px-4 py-6 text-center text-[#08090C] shadow-[0_12px_30px_rgba(216,182,106,0.28)] transition"
          >
            <Play className="h-6 w-6 fill-[#08090C]" />
            <div>
              <p className="text-sm font-bold">Mulai Undian</p>
              <p className="mt-0.5 text-xs text-[#2B1F09]">Buka konsol pengundian</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Bottom 2-column grid: Recent Activity & Prize Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="luxury-card rounded-2xl p-6 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#F7F1E5]">
              <Activity className="h-4 w-4 text-[#D8B66A]" />
              Aktivitas Terbaru
            </h2>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-[#D8B66A] hover:text-[#F4D995]"
            >
              Lihat Audit Log →
            </Link>
          </div>

          {auditLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8B66A]/20 py-10 text-center text-sm text-[#A7A0A0]">
              Belum ada aktivitas tercatat.
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-white/5 bg-[#0E0C12]/80 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#4A101B]/60 px-2 py-0.5 font-mono text-[10px] font-medium text-[#F4D995]">
                        {log.action}
                      </span>
                      <span className="text-xs font-medium text-[#F7F1E5]">
                        {log.actor_name}
                      </span>
                      <span className="text-[11px] uppercase text-[#A7A0A0]">
                        ({log.actor_role})
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#A7A0A0]">{log.entity_label}</p>
                    {log.reason && (
                      <p className="mt-1 text-[11px] italic text-amber-300/90">
                        Alasan: {log.reason}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#A7A0A0]">
                    {new Date(log.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="luxury-card rounded-2xl p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#F7F1E5]">
              Antrean Hadiah
            </h2>
            <Link
              href="/admin/prizes"
              className="text-xs font-medium text-[#D8B66A] hover:text-[#F4D995]"
            >
              Kelola →
            </Link>
          </div>

          <div className="space-y-3">
            {[...prizes]
              .sort((a, b) => a.display_order - b.display_order)
              .map((prize) => {
                const pct = Math.min(100, Math.round((prize.winners_drawn / prize.winner_quota) * 100));
                return (
                  <div
                    key={prize.id}
                    className="rounded-xl border border-white/5 bg-[#0E0C12]/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#F7F1E5]">{prize.name}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          prize.status === "completed"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : prize.status === "active"
                            ? "bg-[#D8B66A]/15 text-[#F4D995]"
                            : "bg-white/10 text-[#A7A0A0]"
                        }`}
                      >
                        {prize.status === "completed"
                          ? "Selesai"
                          : prize.status === "active"
                          ? "Aktif"
                          : "Nonaktif"}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-[#A7A0A0]">
                      <span>Urutan #{prize.display_order}</span>
                      <span className="tabular-nums">
                        {prize.winners_drawn} / {prize.winner_quota} pemenang
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#D8B66A] to-[#F4D995]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      </div>
    </div>
  );
}

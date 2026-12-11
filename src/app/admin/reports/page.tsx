"use client";

import React, { useMemo, useState } from "react";
import { Download, FileText, Users, Gift, Trophy, History } from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";

export default function ReportsPage() {
  const { participants, prizes, winners, auditLogs, eventSettings, pushToast } = usePrototypeStore();

  const [prizeFilter, setPrizeFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredWinners = useMemo(() => {
    return winners.filter((w) => {
      if (prizeFilter !== "all" && w.prize_id !== prizeFilter) return false;
      if (methodFilter !== "all" && w.method !== methodFilter) return false;
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      return true;
    });
  }, [winners, prizeFilter, methodFilter, statusFilter]);

  const downloadCsv = (filename: string, csvContent: string, label: string) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: `${label} berhasil diekspor`, variant: "success" });
  };

  const exportParticipants = () => {
    const header = "ticket_number,full_name,department,email,phone,has_won";
    const rows = participants.map((p) =>
      [p.ticket_number, `"${p.full_name}"`, `"${p.department || ""}"`, p.email || "", p.phone || "", p.has_won].join(",")
    );
    downloadCsv(`${eventSettings.event_code}-participants.csv`, [header, ...rows].join("\n"), "Daftar Peserta");
  };

  const exportPrizes = () => {
    const header = "display_order,name,winner_quota,winners_drawn,status";
    const rows = prizes.map((p) =>
      [p.display_order, `"${p.name}"`, p.winner_quota, p.winners_drawn, p.status].join(",")
    );
    downloadCsv(`${eventSettings.event_code}-prizes.csv`, [header, ...rows].join("\n"), "Ringkasan Hadiah");
  };

  const exportWinners = () => {
    const header = "ticket_number,full_name,prize,method,status,confirmed_by,confirmed_at";
    const rows = filteredWinners.map((w) =>
      [
        w.ticket_number,
        `"${w.full_name}"`,
        `"${w.prize_name}"`,
        w.method === "predetermined" ? "ADMIN-SELECTED" : "RANDOM",
        w.status,
        `"${w.confirmed_by}"`,
        w.confirmed_at,
      ].join(",")
    );
    downloadCsv(`${eventSettings.event_code}-winners.csv`, [header, ...rows].join("\n"), "Daftar Pemenang");
  };

  const exportAudit = () => {
    const header = "timestamp,actor,role,action,entity_type,details,reason";
    const rows = auditLogs.map((l) =>
      [
        l.created_at,
        `"${l.actor_name}"`,
        l.actor_role,
        l.action,
        l.entity_type,
        `"${l.entity_label}"`,
        `"${l.reason || ""}"`,
      ].join(",")
    );
    downloadCsv(`${eventSettings.event_code}-audit-log.csv`, [header, ...rows].join("\n"), "Riwayat Audit");
  };

  const exportCards = [
    {
      title: "Daftar Peserta",
      count: `${participants.length} baris`,
      desc: "Termasuk status kelayakan dan metadata acara.",
      icon: Users,
      onExport: exportParticipants,
    },
    {
      title: "Ringkasan Hadiah",
      count: `${prizes.length} kategori`,
      desc: "Kuota pemenang, progres undian, dan urutan.",
      icon: Gift,
      onExport: exportPrizes,
    },
    {
      title: "Daftar Pemenang",
      count: `${filteredWinners.length} catatan`,
      desc: "Tercatat metode RANDOM vs ADMIN-SELECTED.",
      icon: Trophy,
      onExport: exportWinners,
    },
    {
      title: "Riwayat Undian & Audit",
      count: `${auditLogs.length} log`,
      desc: "Jejak aksi operator, konfirmasi, dan pembatalan.",
      icon: History,
      onExport: exportAudit,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
          Laporan & Ekspor
        </h1>
        <p className="mt-1 text-sm text-[#A7A0A0]">
          Filter dan unduh laporan peserta, hadiah, pemenang, serta jejak audit operasional.
        </p>
      </div>

      {/* Filters */}
      <div className="luxury-card flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <span className="text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
          Filter Laporan Pemenang:
        </span>
        <select
          value={prizeFilter}
          onChange={(e) => setPrizeFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
        >
          <option value="all">Semua Hadiah</option>
          {prizes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
        >
          <option value="all">Semua Metode</option>
          <option value="random">RANDOM</option>
          <option value="predetermined">ADMIN-SELECTED</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="reversed">Dibatalkan</option>
        </select>
      </div>

      {/* Export Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {exportCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="luxury-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] p-2.5 text-[#D8B66A]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-xs text-[#F4D995]">{card.count}</span>
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#F7F1E5]">{card.title}</h2>
                <p className="mt-1 text-xs text-[#A7A0A0]">{card.desc}</p>
              </div>

              <button
                type="button"
                onClick={card.onExport}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8B66A]/30 bg-[#1C1821] px-3 py-2 text-xs font-medium text-[#F4D995] transition hover:border-[#D8B66A]/65"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh CSV
              </button>
            </div>
          );
        })}
      </div>

      {/* Audit Log Table */}
      <section className="luxury-card rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#F7F1E5]">
            <FileText className="h-4 w-4 text-[#D8B66A]" />
            Audit Log Acara
          </h2>
          <span className="text-xs text-[#A7A0A0]">{auditLogs.length} catatan tersimpan</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#D8B66A]/15 uppercase tracking-wider text-[#A7A0A0]">
                <th className="px-3 py-2.5 font-medium">Waktu</th>
                <th className="px-3 py-2.5 font-medium">Aktor</th>
                <th className="px-3 py-2.5 font-medium">Aksi</th>
                <th className="px-3 py-2.5 font-medium">Detail</th>
                <th className="px-3 py-2.5 font-medium">Alasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-[#A7A0A0]">
                    {new Date(log.created_at).toLocaleString("id-ID", {
                      dateStyle: "short",
                      timeStyle: "medium",
                    })}
                  </td>
                  <td className="px-3 py-3 text-[#F7F1E5]">
                    {log.actor_name}{" "}
                    <span className="text-[10px] uppercase text-[#D8B66A]">({log.actor_role})</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-[#4A101B]/65 px-2 py-0.5 font-mono text-[10px] text-[#F4D995]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[#F7F1E5]/90">{log.entity_label}</td>
                  <td className="px-3 py-3 italic text-amber-300/90">{log.reason || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

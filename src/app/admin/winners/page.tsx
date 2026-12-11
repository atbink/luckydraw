"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Download,
  RotateCcw,
  Trophy,
  Shuffle,
  UserCheck,
  AlertTriangle,
} from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";
import { Modal } from "@/components/modal";
import { WinnerRecord } from "@/lib/types";

export default function WinnersPage() {
  const { winners, reverseWinner, pushToast } = usePrototypeStore();
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<"all" | "random" | "predetermined">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "confirmed" | "reversed">("all");

  const [reversing, setReversing] = useState<WinnerRecord | null>(null);
  const [reason, setReason] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return winners.filter((w) => {
      if (methodFilter !== "all" && w.method !== methodFilter) return false;
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      if (!q) return true;
      return (
        w.ticket_number.toLowerCase().includes(q) ||
        w.full_name.toLowerCase().includes(q) ||
        w.prize_name.toLowerCase().includes(q)
      );
    });
  }, [winners, search, methodFilter, statusFilter]);

  const exportCsv = () => {
    const header = "ticket_number,full_name,prize,method,status,confirmed_by,confirmed_at,reversal_reason";
    const rows = filtered.map((w) =>
      [
        w.ticket_number,
        `"${w.full_name}"`,
        `"${w.prize_name}"`,
        w.method === "predetermined" ? "ADMIN-SELECTED" : "RANDOM",
        w.status,
        `"${w.confirmed_by}"`,
        w.confirmed_at,
        `"${w.reversal_reason || ""}"`,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "daftar-pemenang-undian.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "CSV Pemenang diunduh", variant: "success" });
  };

  const handleConfirmReversal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversing || !reason.trim()) return;
    reverseWinner(reversing.id, reason);
    setReversing(null);
    setReason("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
            Pemenang
          </h1>
          <p className="mt-1 text-sm text-[#A7A0A0]">
            Riwayat pemenang resmi dengan metode pengundian transparan dan alur pembatalan teraudit.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-[#D8B66A]/30 bg-[#151319] px-4 py-2.5 text-sm font-medium text-[#F4D995] transition hover:border-[#D8B66A]/60"
        >
          <Download className="h-4 w-4" />
          Export CSV Pemenang
        </button>
      </div>

      <div className="luxury-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari tiket, nama pemenang, atau hadiah..."
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/55"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as "all" | "random" | "predetermined")}
              className="rounded-xl border border-white/10 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
            >
              <option value="all">Semua Metode</option>
              <option value="random">RANDOM</option>
              <option value="predetermined">ADMIN-SELECTED</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "confirmed" | "reversed")}
              className="rounded-xl border border-white/10 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="confirmed">Terkonfirmasi</option>
              <option value="reversed">Dibatalkan</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8B66A]/15 text-xs uppercase tracking-wider text-[#A7A0A0]">
                <th className="whitespace-nowrap px-3 py-3 font-medium">No. Tiket</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Nama Pemenang</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Hadiah</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Metode</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Operator & Waktu</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Status</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#A7A0A0]">
                    <Trophy className="mx-auto mb-2 h-6 w-6 text-[#D8B66A]/40" />
                    Belum ada data pemenang untuk filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => (
                  <tr key={w.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-3 py-3.5 font-mono text-sm font-bold tracking-wider text-[#F4D995]">
                      {w.ticket_number}
                    </td>
                    <td className="px-3 py-3.5 font-medium text-[#F7F1E5]">{w.full_name}</td>
                    <td className="px-3 py-3.5 text-xs text-[#F7F1E5]/90">{w.prize_name}</td>
                    <td className="px-3 py-3.5">
                      {w.method === "predetermined" ? (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                          <UserCheck className="h-3 w-3 shrink-0" />
                          ADMIN-SELECTED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#D8B66A]/35 bg-[#D8B66A]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#F4D995]">
                          <Shuffle className="h-3 w-3 shrink-0" />
                          RANDOM
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-xs text-[#A7A0A0]">
                      <div className="text-[#F7F1E5]">{w.confirmed_by}</div>
                      <div className="font-mono text-[11px]">
                        {new Date(w.confirmed_at).toLocaleString("id-ID", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      {w.status === "confirmed" ? (
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          Terkonfirmasi
                        </span>
                      ) : (
                        <div>
                          <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                            Dibatalkan
                          </span>
                          {w.reversal_reason && (
                            <p className="mt-1 max-w-[180px] truncate text-[11px] text-[#A7A0A0]">
                              {w.reversal_reason}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      {w.status === "confirmed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setReversing(w);
                            setReason("");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/10"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Batalkan
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audited Reversal Modal */}
      <Modal
        open={Boolean(reversing)}
        onClose={() => setReversing(null)}
        title="Pembatalan Pemenang (Teraudit)"
        description="Koreksi hasil tidak dilakukan diam-diam. Alasan wajib dicatat dalam audit log."
      >
        {reversing && (
          <form onSubmit={handleConfirmReversal} className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Tiket {reversing.ticket_number} — {reversing.full_name}
                </p>
                <p className="mt-0.5 text-amber-200/80">
                  Hadiah: {reversing.prize_name}. Pembatalan akan mengembalikan kuota hadiah dan
                  status kelayakan peserta.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                Alasan Pembatalan *
              </label>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Peserta tidak hadir di ruangan setelah 3 kali panggilan."
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReversing(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#A7A0A0]"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-rose-500"
              >
                Konfirmasi Pembatalan
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Archive,
  Trash2,
  ArrowUp,
  ArrowDown,
  Gift,
  CheckCircle2,
  Clock,
  PauseCircle,
} from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";
import { Modal } from "@/components/modal";
import { Prize, PrizeStatus } from "@/lib/types";

export default function PrizesPage() {
  const { prizes, addPrize, updatePrize, archivePrize, deletePrize, movePrizeOrder } =
    usePrototypeStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Prize | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [winnerQuota, setWinnerQuota] = useState(1);
  const [status, setStatus] = useState<PrizeStatus>("active");

  const sortedPrizes = [...prizes].sort((a, b) => a.display_order - b.display_order);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setWinnerQuota(1);
    setStatus("active");
    setModalOpen(true);
  };

  const openEdit = (prize: Prize) => {
    setEditing(prize);
    setName(prize.name);
    setDescription(prize.description || "");
    setWinnerQuota(prize.winner_quota);
    setStatus(prize.status);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updatePrize(editing.id, {
        name,
        description,
        winner_quota: winnerQuota,
        status,
      });
    } else {
      addPrize({
        name,
        description,
        winner_quota: winnerQuota,
        status,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
            Hadiah
          </h1>
          <p className="mt-1 text-sm text-[#A7A0A0]">
            Atur daftar hadiah, kuota pemenang, status, dan urutan tampil acara.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="gold-button-bg inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#08090C] shadow-[0_8px_20px_rgba(216,182,106,0.25)] transition"
        >
          <Plus className="h-4 w-4" />
          Tambah Hadiah
        </button>
      </div>

      {/* Prize cards grid */}
      <div className="space-y-3.5">
        {sortedPrizes.map((prize, idx) => {
          const pct = Math.min(100, Math.round((prize.winners_drawn / prize.winner_quota) * 100));
          return (
            <div
              key={prize.id}
              className="luxury-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-[#D8B66A]/25 bg-[#0E0C12] text-[#D8B66A]">
                  <span className="font-mono text-xs font-bold">#{prize.display_order}</span>
                  <Gift className="mt-0.5 h-4 w-4" />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#F7F1E5]">{prize.name}</h2>
                    {prize.status === "completed" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Selesai
                      </span>
                    )}
                    {prize.status === "active" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D8B66A]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F4D995]">
                        <Clock className="h-3 w-3" />
                        Aktif
                      </span>
                    )}
                    {prize.status === "inactive" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#A7A0A0]">
                        <PauseCircle className="h-3 w-3" />
                        Nonaktif
                      </span>
                    )}
                  </div>
                  {prize.description && (
                    <p className="mt-1 text-xs text-[#A7A0A0]">{prize.description}</p>
                  )}

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#D8B66A] to-[#F4D995]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-[#A7A0A0]">
                      {prize.winners_drawn} / {prize.winner_quota} pemenang
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => movePrizeOrder(prize.id, "up")}
                  className="rounded-lg border border-white/10 p-2 text-[#A7A0A0] transition hover:border-[#D8B66A]/40 hover:text-[#F7F1E5] disabled:opacity-30"
                  title="Naikkan urutan"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sortedPrizes.length - 1}
                  onClick={() => movePrizeOrder(prize.id, "down")}
                  className="rounded-lg border border-white/10 p-2 text-[#A7A0A0] transition hover:border-[#D8B66A]/40 hover:text-[#F7F1E5] disabled:opacity-30"
                  title="Turunkan urutan"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(prize)}
                  className="rounded-lg border border-white/10 p-2 text-[#A7A0A0] transition hover:border-[#D8B66A]/40 hover:text-[#F4D995]"
                  title="Edit hadiah"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {prize.status !== "inactive" && (
                  <button
                    type="button"
                    onClick={() => archivePrize(prize.id)}
                    className="rounded-lg border border-white/10 p-2 text-[#A7A0A0] transition hover:border-amber-500/40 hover:text-amber-300"
                    title="Arsipkan hadiah"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deletePrize(prize.id)}
                  className="rounded-lg border border-white/10 p-2 text-[#A7A0A0] transition hover:border-rose-500/40 hover:text-rose-400"
                  title="Hapus hadiah"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Hadiah" : "Tambah Hadiah Baru"}
        description="Nama hadiah akan tampil secara publik di Layar Panggung saat sesi pengundian."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Nama Hadiah *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Grand Prize — Trip to Japan"
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail singkat hadiah untuk pengenalan di panggung"
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                Kuota Pemenang *
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={winnerQuota}
                onChange={(e) => setWinnerQuota(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 font-mono text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PrizeStatus)}
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              >
                <option value="active">Aktif</option>
                <option value="completed">Selesai</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#A7A0A0] hover:text-[#F7F1E5]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="gold-button-bg rounded-xl px-5 py-2 text-sm font-semibold text-[#08090C]"
            >
              {editing ? "Simpan Perubahan" : "Simpan Hadiah"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

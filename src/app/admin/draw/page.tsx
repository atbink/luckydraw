"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Shuffle,
  UserCheck,
  Gift,
  Minus,
  Plus,
  Play,
  Eye,
  CheckCircle2,
  XCircle,
  Monitor,
  Sparkles,
  RotateCcw,
  ShieldAlert,
  Users,
  Search,
} from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";
import { StageScreen } from "@/components/stage-screen";
import { Modal } from "@/components/modal";
import { DrawMode } from "@/lib/types";

export default function DrawPage() {
  const {
    prizes,
    participants,
    eventSettings,
    activeSession,
    stagePayload,
    realtimeConnected,
    getEligibleParticipants,
    prepareDraw,
    startSpin,
    revealWinner,
    confirmWinner,
    cancelDraw,
    returnStageToStandby,
    updateStagePayload,
    pushToast,
  } = usePrototypeStore();

  const sortedPrizes = useMemo(
    () => [...prizes].sort((a, b) => a.display_order - b.display_order),
    [prizes]
  );

  const defaultPrize =
    sortedPrizes.find((p) => p.status === "active")?.id || sortedPrizes[0]?.id || "";

  const [mode, setMode] = useState<DrawMode>("random");
  const [selectedPrizeId, setSelectedPrizeId] = useState<string>(defaultPrize);
  const [quantity, setQuantity] = useState<number>(1);
  const [predeterminedId, setPredeterminedId] = useState<string>("");
  const [candidateSearch, setCandidateSearch] = useState<string>("");

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const eligibleParticipants = getEligibleParticipants();
  const filteredEligible = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    if (!q) return eligibleParticipants;
    return eligibleParticipants.filter(
      (p) =>
        p.ticket_number.toLowerCase().includes(q) ||
        p.full_name.toLowerCase().includes(q)
    );
  }, [eligibleParticipants, candidateSearch]);

  const activePrize = prizes.find((p) => p.id === (activeSession?.prize_id || selectedPrizeId));
  const selectedCandidate = participants.find(
    (p) => p.id === activeSession?.selected_participant_id
  );

  const isLocked = Boolean(activeSession && activeSession.status !== "confirmed");

  const handlePrepare = async () => {
    const res = await prepareDraw({
      prizeId: selectedPrizeId,
      mode,
      quantity,
      predeterminedParticipantId: mode === "predetermined" ? predeterminedId : undefined,
    });
    if (!res.ok) {
      pushToast({
        title: "Tidak dapat menyiapkan undian",
        description: res.error,
        variant: "error",
      });
    }
  };

  const handleCancelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) return;
    cancelDraw(cancelReason);
    setCancelOpen(false);
    setCancelReason("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
            Undian
          </h1>
          <p className="mt-1 text-sm text-[#A7A0A0]">
            Atur mode pengundian, siapkan sesi, jalankan animasi panggung, dan konfirmasi pemenang.
          </p>
        </div>

        <Link
          href={`/stage/${eventSettings.event_code}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-[#D8B66A]/35 bg-[#151319] px-4 py-2.5 text-sm font-medium text-[#F4D995] transition hover:border-[#D8B66A]/65"
        >
          <Monitor className="h-4 w-4" />
          Buka Layar Panggung (Tab Baru)
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Draw Configuration & Controls */}
        <section className="luxury-card space-y-5 rounded-2xl p-6 lg:col-span-6">
          {/* Mode Selector */}
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
              Mode Undian
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isLocked}
                onClick={() => setMode("random")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition disabled:opacity-55 ${
                  mode === "random"
                    ? "gold-button-bg border-[#F4D995] text-[#08090C] shadow-[0_8px_24px_rgba(216,182,106,0.28)]"
                    : "border-white/10 bg-[#0E0C12] text-[#F7F1E5] hover:border-[#D8B66A]/40"
                }`}
              >
                <Shuffle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold leading-tight">Random Draw</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      mode === "random" ? "text-[#2B1F09]" : "text-[#A7A0A0]"
                    }`}
                  >
                    Acak oleh sistem
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isLocked}
                onClick={() => setMode("predetermined")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition disabled:opacity-55 ${
                  mode === "predetermined"
                    ? "border-amber-400/70 bg-gradient-to-br from-[#651B2A] to-[#4A101B] text-[#F7F1E5] shadow-[0_8px_24px_rgba(101,27,42,0.45)]"
                    : "border-white/10 bg-[#0E0C12] text-[#F7F1E5] hover:border-[#D8B66A]/40"
                }`}
              >
                <UserCheck className="h-5 w-5 shrink-0 text-[#F4D995]" />
                <div>
                  <p className="text-sm font-bold leading-tight">Pilih Pemenang</p>
                  <p className="mt-0.5 text-[11px] text-[#F4D995]/85">ADMIN-SELECTED</p>
                </div>
              </button>
            </div>

            {mode === "predetermined" && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Mode <strong>ADMIN-SELECTED</strong> aktif. Hasil akan dicatat secara eksplisit
                  sebagai pilihan operator di catatan pemenang & audit log, bukan hasil acak
                  independen.
                </span>
              </div>
            )}
          </div>

          {/* Prize selector */}
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
              Pilih Hadiah
            </label>
            <div className="relative">
              <Gift className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D8B66A]" />
              <select
                disabled={isLocked}
                value={selectedPrizeId}
                onChange={(e) => setSelectedPrizeId(e.target.value)}
                className="w-full rounded-xl border border-[#D8B66A]/25 bg-[#0E0C12] py-3 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/65 disabled:opacity-55"
              >
                {sortedPrizes.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.display_order} · {p.name} ({p.winners_drawn}/{p.winner_quota})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantity & Eligible Pool */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                Jumlah Pemenang
              </label>
              <div className="flex items-center justify-between rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3 py-2">
                <span className="pl-1 font-mono text-base font-bold text-[#F7F1E5]">
                  {quantity}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isLocked || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="rounded-lg border border-white/10 p-1.5 text-[#F7F1E5] hover:border-[#D8B66A]/45 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isLocked || mode === "predetermined" || quantity >= 5}
                    onClick={() => setQuantity((q) => Math.min(5, q + 1))}
                    className="rounded-lg border border-white/10 p-1.5 text-[#F7F1E5] hover:border-[#D8B66A]/45 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                Kandidat Memenuhi Syarat
              </label>
              <div className="flex h-[46px] items-center justify-between gap-2 rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5">
                <span className="flex items-center gap-2 whitespace-nowrap text-xs text-[#A7A0A0]">
                  <Users className="h-4 w-4 shrink-0 text-[#D8B66A]" />
                  {eventSettings.no_repeat_winners ? "Tanpa ulang" : "Semua peserta"}
                </span>
                <span className="font-mono text-sm font-bold text-[#F4D995]">
                  {eligibleParticipants.length}
                </span>
              </div>
            </div>
          </div>

          {/* Predetermined Participant Picker */}
          {mode === "predetermined" && (
            <div className="space-y-2 rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#F4D995]">
                  Pilih Peserta Kandidat (ADMIN-SELECTED)
                </label>
                <span className="text-[11px] text-[#A7A0A0]">
                  {filteredEligible.length} tersedia
                </span>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A7A0A0]" />
                <input
                  type="text"
                  disabled={isLocked}
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  placeholder="Cari tiket atau nama kandidat..."
                  className="w-full rounded-lg border border-white/10 bg-[#151319] py-2 pl-8 pr-3 text-xs text-[#F7F1E5] outline-none focus:border-[#D8B66A]/50"
                />
              </div>
              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {filteredEligible.map((p) => {
                  const chosen = predeterminedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => setPredeterminedId(p.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                        chosen
                          ? "border border-[#D8B66A]/60 bg-[#4A101B]/65 text-[#F7F1E5]"
                          : "border border-transparent hover:bg-white/5 text-[#A7A0A0]"
                      }`}
                    >
                      <span>
                        <strong className="mr-2 font-mono text-[#F4D995]">{p.ticket_number}</strong>
                        <span className="text-[#F7F1E5]">{p.full_name}</span>
                      </span>
                      {chosen && <CheckCircle2 className="h-3.5 w-3.5 text-[#F4D995]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step-by-step Workflow Controls */}
          <div className="space-y-3 border-t border-[#D8B66A]/15 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium uppercase tracking-wider text-[#A7A0A0]">
                Kontrol Eksekusi Undian
              </span>
              <span className="font-mono text-[11px] uppercase text-[#D8B66A]">
                State: {activeSession ? activeSession.status : "idle"}
              </span>
            </div>

            {!activeSession && (
              <button
                type="button"
                onClick={handlePrepare}
                className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-[#08090C] shadow-[0_10px_28px_rgba(216,182,106,0.28)] transition"
              >
                <Sparkles className="h-4 w-4" />
                1. Siapkan Undian (Tampilkan Intro Hadiah)
              </button>
            )}

            {activeSession?.status === "prepared" && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={startSpin}
                  className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-[#08090C] shadow-[0_10px_28px_rgba(216,182,106,0.28)] transition"
                >
                  <Play className="h-4 w-4 fill-[#08090C]" />
                  2. Mulai Spin (Animasi Panggung)
                </button>
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                >
                  <XCircle className="h-4 w-4" />
                  Batalkan / Reset Sesi
                </button>
              </div>
            )}

            {activeSession?.status === "spinning" && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={revealWinner}
                  className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-[#08090C] shadow-[0_10px_28px_rgba(216,182,106,0.28)] transition"
                >
                  <Eye className="h-4 w-4" />
                  3. Tampilkan Pemenang di Layar Panggung
                </button>
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                >
                  <XCircle className="h-4 w-4" />
                  Batalkan / Reset Sesi
                </button>
              </div>
            )}

            {activeSession?.status === "revealed" && (
              <div className="space-y-3">
                {selectedCandidate && (
                  <div className="rounded-xl border border-[#D8B66A]/35 bg-[#4A101B]/35 p-3.5 text-center">
                    <p className="text-[11px] uppercase tracking-wider text-[#F4D995]">
                      Kandidat Terungkap ({activeSession.mode === "predetermined" ? "ADMIN-SELECTED" : "RANDOM"})
                    </p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-[#F7F1E5]">
                      {selectedCandidate.ticket_number} — {selectedCandidate.full_name}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={confirmWinner}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-[#06120B] shadow-[0_10px_24px_rgba(16,185,129,0.28)] transition hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  4. Konfirmasi & Simpan Pemenang
                </button>

                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                >
                  <XCircle className="h-4 w-4" />
                  Batalkan Sebelum Konfirmasi
                </button>
              </div>
            )}

            {activeSession?.status === "confirmed" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                  Pemenang telah dikonfirmasi dan ditahan di Layar Panggung (Winner Hold). Klik
                  tombol di bawah saat siap melanjutkan ke sesi berikutnya.
                </div>
                <button
                  type="button"
                  onClick={returnStageToStandby}
                  className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-[#08090C]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Selesai & Kembalikan Layar ke Standby
                </button>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Live 16:9 Stage Preview */}
        <section className="luxury-card flex flex-col justify-between space-y-4 rounded-2xl p-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#F7F1E5]">
                  Pratinjau Layar Panggung (16:9)
                </h2>
                <p className="text-xs text-[#A7A0A0]">
                  Tersinkronisasi langsung dengan tab <code className="text-[#F4D995]">/stage/{eventSettings.event_code}</code>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={returnStageToStandby}
                  className="whitespace-nowrap rounded-xl border border-[#D8B66A]/25 bg-[#0E0C12] px-3 py-1.5 text-xs font-medium text-[#F4D995] transition hover:border-[#D8B66A]/60"
                  title="Kembalikan layar panggung ke mode Standby"
                >
                  Standby
                </button>
                <button
                  type="button"
                  onClick={() => updateStagePayload({ clean_stage: !stagePayload.clean_stage })}
                  className={`shrink-0 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    stagePayload.clean_stage
                      ? "border-[#D8B66A] bg-[#4A101B] text-[#F4D995]"
                      : "border-white/15 bg-[#0E0C12] text-[#A7A0A0] hover:text-[#F7F1E5]"
                  }`}
                >
                  Clean Stage: {stagePayload.clean_stage ? "ON" : "OFF"}
                </button>
              </div>
            </div>

            <StageScreen
              payload={stagePayload}
              compact
              connectionLost={!realtimeConnected}
            />

            {/* Operational Separation Note */}
            <div className="rounded-xl border border-[#D8B66A]/15 bg-[#0E0C12] p-4 text-xs text-[#A7A0A0]">
              <p className="font-semibold text-[#F7F1E5]">
                Pemisahan Hasil & Animasi (Architecture Guard)
              </p>
              <p className="mt-1 leading-relaxed">
                Pemenang ditentukan pada tahap <strong>Siapkan Undian</strong> sebelum animasi
                panggung berjalan. Animasi putaran di layar panggung bersifat visual semata. Pada
                Fase 3, pemilihan Random Draw akan dieksekusi secara atomik melalui PostgreSQL RPC
                di sisi server Supabase.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#D8B66A]/10 pt-3 text-xs text-[#A7A0A0]">
            <span>Hadiah aktif: {activePrize?.name || "—"}</span>
            <span className="font-mono text-[#D8B66A]">v{stagePayload.version}</span>
          </div>
        </section>
      </div>

      {/* Cancel / Reset Session Modal */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Batalkan Sesi Undian"
        description="Pembatalan hanya diizinkan sebelum konfirmasi pemenang dan wajib disertai alasan untuk audit log."
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Alasan Pembatalan *
            </label>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Salah memilih kategori hadiah sebelum pengundian dimulai."
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#A7A0A0]"
            >
              Kembali
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Batalkan & Catat Audit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

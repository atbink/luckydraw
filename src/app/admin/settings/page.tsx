"use client";

import React, { useState } from "react";
import { Shield, Save, UserPlus, Lock, Trash2, AlertTriangle } from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";
import { Modal } from "@/components/modal";
import { UserRole } from "@/lib/types";

export default function SettingsPage() {
  const {
    currentUser,
    eventSettings,
    updateEventSettings,
    operators,
    toggleOperatorStatus,
    addOperator,
    setMockRole,
    resetEventData,
    pushToast,
  } = usePrototypeStore();

  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [eventName, setEventName] = useState(eventSettings.name);
  const [eventCode, setEventCode] = useState(eventSettings.event_code);
  const [standbyHeadline, setStandbyHeadline] = useState(eventSettings.standby_headline);
  const [standbySub, setStandbySub] = useState(eventSettings.standby_subheadline);
  const [noRepeat, setNoRepeat] = useState(eventSettings.no_repeat_winners);
  const [cleanStage, setCleanStage] = useState(eventSettings.clean_stage_default);

  const [opName, setOpName] = useState("");
  const [opEmail, setOpEmail] = useState("");
  const [opRole, setOpRole] = useState<UserRole>("operator");

  if (currentUser.role !== "admin") {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <div className="luxury-card rounded-2xl p-8">
          <Lock className="mx-auto mb-3 h-8 w-8 text-[#D8B66A]" />
          <h1 className="font-serif text-2xl font-semibold text-[#F7F1E5]">
            Akses Khusus Admin
          </h1>
          <p className="mt-2 text-sm text-[#A7A0A0]">
            Halaman Pengaturan acara dan manajemen akses operator hanya tersedia untuk peran{" "}
            <strong className="text-[#F4D995]">Admin</strong>. Saat ini Anda menggunakan simulasi
            peran <strong>Operator</strong>.
          </p>
          <button
            type="button"
            onClick={() => setMockRole("admin")}
            className="gold-button-bg mt-5 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#08090C]"
          >
            Ganti Simulasi ke Peran Admin
          </button>
        </div>
      </div>
    );
  }

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateEventSettings({
      name: eventName,
      event_code: eventCode.trim().toUpperCase() || "GALA-2026",
      standby_headline: standbyHeadline,
      standby_subheadline: standbySub,
      no_repeat_winners: noRepeat,
      clean_stage_default: cleanStage,
    });
  };

  const handleAddOperator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opName.trim() || !opEmail.trim()) return;
    addOperator({ name: opName, email: opEmail, role: opRole });
    setOpName("");
    setOpEmail("");
    setOpRole("operator");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-[#A7A0A0]">
          Konfigurasi aturan acara, teks standby layar panggung, dan hak akses operator.
        </p>
      </div>

      {/* Event Settings */}
      <form onSubmit={handleSaveSettings} className="luxury-card space-y-5 rounded-2xl p-6">
        <div className="border-b border-[#D8B66A]/15 pb-3">
          <h2 className="font-serif text-xl font-semibold text-[#F7F1E5]">
            Konfigurasi Acara & Layar Panggung
          </h2>
          <p className="text-xs text-[#A7A0A0]">
            Nama acara bersifat internal dan tidak ditampilkan pada Layar Panggung publik.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Nama Acara (Internal Only)
            </label>
            <input
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Kode URL Layar Panggung
            </label>
            <input
              type="text"
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 font-mono text-sm text-[#F4D995] outline-none focus:border-[#D8B66A]/60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Teks Utama Standby Panggung
            </label>
            <input
              type="text"
              value={standbyHeadline}
              onChange={(e) => setStandbyHeadline(e.target.value)}
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Subjudul Standby Panggung
            </label>
            <input
              type="text"
              value={standbySub}
              onChange={(e) => setStandbySub(e.target.value)}
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0E0C12] px-4 py-3">
            <div>
              <p className="text-sm font-medium text-[#F7F1E5]">
                Cegah Pemenang Berulang (<code>no_repeat_winners</code>)
              </p>
              <p className="text-xs text-[#A7A0A0]">
                Peserta yang sudah menang otomatis dikeluarkan dari pool undian berikutnya.
              </p>
            </div>
            <input
              type="checkbox"
              checked={noRepeat}
              onChange={(e) => setNoRepeat(e.target.checked)}
              className="h-4 w-4 accent-[#D8B66A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0E0C12] px-4 py-3">
            <div>
              <p className="text-sm font-medium text-[#F7F1E5]">Mode Clean-Stage Default</p>
              <p className="text-xs text-[#A7A0A0]">
                Menampilkan hanya nama hadiah, nomor tiket, dan nama pemenang tanpa ornamen.
              </p>
            </div>
            <input
              type="checkbox"
              checked={cleanStage}
              onChange={(e) => setCleanStage(e.target.checked)}
              className="h-4 w-4 accent-[#D8B66A]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="gold-button-bg inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#08090C]"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Operator Access Management */}
      <section className="luxury-card space-y-5 rounded-2xl p-6">
        <div className="border-b border-[#D8B66A]/15 pb-3">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#F7F1E5]">
            <Shield className="h-4 w-4 text-[#D8B66A]" />
            Manajemen Operator & Admin
          </h2>
          <p className="text-xs text-[#A7A0A0]">
            Kelola akun operasional (simulasi Fase 1; integrasi Supabase Auth pada Fase 2).
          </p>
        </div>

        <div className="space-y-2.5">
          {operators.map((op) => (
            <div
              key={op.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#0E0C12] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[#F7F1E5]">
                  {op.name}{" "}
                  <span className="ml-1.5 rounded bg-[#4A101B]/65 px-2 py-0.5 font-mono text-[10px] uppercase text-[#F4D995]">
                    {op.role}
                  </span>
                </p>
                <p className="text-xs text-[#A7A0A0]">
                  {op.email} · Aktif: {op.last_active}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleOperatorStatus(op.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  op.status === "active"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                    : "border-white/10 bg-white/5 text-[#A7A0A0] hover:text-[#F7F1E5]"
                }`}
              >
                {op.status === "active" ? "Aktif" : "Nonaktif"}
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddOperator} className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          <input
            type="text"
            required
            value={opName}
            onChange={(e) => setOpName(e.target.value)}
            placeholder="Nama operator"
            className="rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
          />
          <input
            type="email"
            required
            value={opEmail}
            onChange={(e) => setOpEmail(e.target.value)}
            placeholder="Email operator"
            className="rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
          />
          <select
            value={opRole}
            onChange={(e) => setOpRole(e.target.value as UserRole)}
            className="rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3 py-2 text-xs text-[#F7F1E5] outline-none"
          >
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8B66A]/40 bg-[#1C1821] px-3 py-2 text-xs font-semibold text-[#F4D995] hover:border-[#D8B66A]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Tambah Akun
          </button>
        </form>
      </section>

      {/* Danger Zone: Reset All Event Data to Zero */}
      <section className="rounded-2xl border border-rose-500/30 bg-rose-950/15 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-rose-200">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Reset Data Uji ke Nol
            </h2>
            <p className="mt-1 text-xs text-[#A7A0A0]">
              Menghapus semua peserta, hadiah, sesi undian, pemenang, dan audit log pada acara
              aktif, serta mengembalikan Layar Panggung ke Standby. Akun Admin tetap aman.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-500/45 bg-rose-600/20 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-600/35"
          >
            <Trash2 className="h-4 w-4" />
            Reset Semua Data ke Nol
          </button>
        </div>
      </section>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Konfirmasi Reset Data Acara"
        description="Tindakan ini akan mengosongkan seluruh peserta, hadiah, pemenang, dan audit log."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            Pastikan Anda hanya melakukan ini setelah selesai uji coba dan siap mengisi data acara
            yang sebenarnya.
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#A7A0A0]"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={resetting}
              onClick={async () => {
                setResetting(true);
                const res = await resetEventData();
                setResetting(false);
                if (!res.ok) {
                  pushToast({ title: "Gagal reset data", description: res.error, variant: "error" });
                  return;
                }
                setResetOpen(false);
              }}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {resetting ? "Mereset..." : "Ya, Kosongkan Semua Data"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

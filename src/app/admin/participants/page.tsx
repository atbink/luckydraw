"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Upload,
  Plus,
  Pencil,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  Lock,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
} from "lucide-react";
import { usePrototypeStore, ImportResult } from "@/context/prototype-store";
import { Modal } from "@/components/modal";
import { Participant } from "@/lib/types";

const PAGE_SIZE = 8;

const SAMPLE_IMPORT_ROWS = [
  { ticket_number: "1301", full_name: "Arif Rahman", department: "Table G-01", email: "arif@example.com", phone: "+62 812-0001-1301" },
  { ticket_number: "1302", full_name: "Bella Puspita", department: "Table G-02", email: "bella@example.com", phone: "+62 812-0001-1302" },
  { ticket_number: "0875", full_name: "Duplikat Tiket Uji", department: "Table G-03", email: "dup@example.com", phone: "+62 812-0001-0875" },
  { ticket_number: "1304", full_name: "", department: "Table G-04", email: "empty@example.com", phone: "" },
];

export default function ParticipantsPage() {
  const {
    participants,
    addParticipant,
    updateParticipant,
    deleteParticipant,
    importParticipants,
  } = usePrototypeStore();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "not_won" | "won">("all");
  const [page, setPage] = useState(1);

  // Add/Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Participant | null>(null);
  const [ticketNumber, setTicketNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState("");

  // Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [parsedRows, setParsedRows] = useState<
    { ticket_number: string; full_name: string; department?: string; email?: string; phone?: string }[]
  >([]);
  const [importSummary, setImportSummary] = useState<ImportResult | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (filter === "won" && !p.has_won) return false;
      if (filter === "not_won" && p.has_won) return false;
      if (!q) return true;
      return (
        p.ticket_number.toLowerCase().includes(q) ||
        p.full_name.toLowerCase().includes(q) ||
        (p.department?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [participants, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAddModal = () => {
    setEditing(null);
    setTicketNumber("");
    setFullName("");
    setDepartment("");
    setEmail("");
    setPhone("");
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (p: Participant) => {
    setEditing(p);
    setTicketNumber(p.ticket_number);
    setFullName(p.full_name);
    setDepartment(p.department || "");
    setEmail(p.email || "");
    setPhone(p.phone || "");
    setFormError("");
    setFormOpen(true);
  };

  const handleSaveParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editing
      ? await updateParticipant(editing.id, {
          ticket_number: ticketNumber,
          full_name: fullName,
          department,
          email,
          phone,
        })
      : await addParticipant({
          ticket_number: ticketNumber,
          full_name: fullName,
          department,
          email,
          phone,
        });

    if (!res.ok) {
      setFormError(res.error || "Gagal menyimpan peserta.");
      return;
    }
    setFormOpen(false);
  };

  const downloadTemplate = () => {
    const csv = [
      "ticket_number,full_name,department,email,phone",
      "1401,Citra Anggraini,VIP Table A-08,citra@example.com,+62 812-1111-1401",
      "1402,Darmawan Putra,Table B-04,darmawan@example.com,+62 813-2222-1402",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-peserta-undian.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setParsedRows([]);
        return;
      }
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        return {
          ticket_number: cols[0] || "",
          full_name: cols[1] || "",
          department: cols[2] || undefined,
          email: cols[3] || undefined,
          phone: cols[4] || undefined,
        };
      });
      setParsedRows(rows);
      setImportSummary(null);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (parsedRows.length === 0) return;
    const summary = await importParticipants(parsedRows);
    setImportSummary(summary);
    setParsedRows([]);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5] sm:text-4xl">
            Peserta
          </h1>
          <p className="mt-1 text-sm text-[#A7A0A0]">
            Kelola daftar peserta, validasi tiket unik, dan import CSV/Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportSummary(null);
              setParsedRows([]);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D8B66A]/25 bg-[#151319] px-4 py-2.5 text-sm font-medium text-[#F7F1E5] transition hover:border-[#D8B66A]/55"
          >
            <Upload className="h-4 w-4 text-[#D8B66A]" />
            Import Excel / CSV
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="gold-button-bg inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#08090C] shadow-[0_8px_20px_rgba(216,182,106,0.25)] transition"
          >
            <Plus className="h-4 w-4" />
            Tambah Peserta
          </button>
        </div>
      </div>

      {/* Privacy notice */}
      <div className="flex items-center gap-2.5 rounded-xl border border-[#D8B66A]/15 bg-[#151319]/75 px-4 py-2.5 text-xs text-[#A7A0A0]">
        <Lock className="h-3.5 w-3.5 shrink-0 text-[#D8B66A]" />
        <span>
          Data kontak privat (email, telepon, catatan meja) hanya tampil di Admin Panel dan{" "}
          <strong className="text-[#F7F1E5]">tidak pernah dikirim</strong> ke Layar Panggung.
        </span>
      </div>

      {/* Search & Filter bar */}
      <div className="luxury-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama peserta atau nomor tiket..."
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] placeholder:text-[#A7A0A0]/70 outline-none transition focus:border-[#D8B66A]/55"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E0C12] p-1">
            {[
              { id: "all", label: `Semua (${participants.length})` },
              {
                id: "not_won",
                label: `Belum Menang (${participants.filter((p) => !p.has_won).length})`,
              },
              {
                id: "won",
                label: `Sudah Menang (${participants.filter((p) => p.has_won).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id as "all" | "not_won" | "won");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filter === tab.id
                    ? "burgundy-pill-bg text-[#F7F1E5]"
                    : "text-[#A7A0A0] hover:text-[#F7F1E5]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8B66A]/15 text-xs uppercase tracking-wider text-[#A7A0A0]">
                <th className="px-3 py-3 font-medium">No. Tiket</th>
                <th className="px-3 py-3 font-medium">Nama Peserta</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">Metadata Privat</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-[#A7A0A0]">
                    Tidak ada peserta yang cocok dengan pencarian atau filter ini.
                  </td>
                </tr>
              ) : (
                pageItems.map((p) => (
                  <tr key={p.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-3 py-3.5 font-mono text-sm font-semibold tracking-wider text-[#F4D995]">
                      {p.ticket_number}
                    </td>
                    <td className="px-3 py-3.5 font-medium text-[#F7F1E5]">
                      {p.full_name}
                    </td>
                    <td className="hidden px-3 py-3.5 text-xs text-[#A7A0A0] md:table-cell">
                      <div>{p.department || "—"}</div>
                      {(p.email || p.phone) && (
                        <div className="mt-0.5 text-[11px] text-[#A7A0A0]/70">
                          {[p.email, p.phone].filter(Boolean).join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      {p.has_won ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Menang
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-[#A7A0A0]">
                          Belum Menang
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg p-1.5 text-[#A7A0A0] transition hover:bg-white/5 hover:text-[#F4D995]"
                          title="Edit peserta"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteParticipant(p.id)}
                          className="rounded-lg p-1.5 text-[#A7A0A0] transition hover:bg-rose-500/10 hover:text-rose-400"
                          title="Hapus peserta"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between border-t border-[#D8B66A]/10 pt-4 text-xs text-[#A7A0A0]">
          <span>
            Menampilkan {(currentPage - 1) * PAGE_SIZE + (pageItems.length ? 1 : 0)}–
            {(currentPage - 1) * PAGE_SIZE + pageItems.length} dari {filtered.length} peserta
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-white/10 p-1.5 text-[#F7F1E5] transition hover:border-[#D8B66A]/40 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-mono text-[#F7F1E5]">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-white/10 p-1.5 text-[#F7F1E5] transition hover:border-[#D8B66A]/40 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Participant Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Peserta" : "Tambah Peserta Baru"}
        description="Nomor tiket wajib unik dalam satu acara."
      >
        <form onSubmit={handleSaveParticipant} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                Nomor Tiket *
              </label>
              <input
                type="text"
                required
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                placeholder="0999"
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 font-mono text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama peserta"
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
              Meja / Kategori (Opsional · Privat)
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="VIP Table A-05"
              className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                Email (Privat)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@example.com"
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A7A0A0]">
                No. Telepon (Privat)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+62 812-..."
                className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] px-3.5 py-2.5 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#A7A0A0] hover:text-[#F7F1E5]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="gold-button-bg rounded-xl px-5 py-2 text-sm font-semibold text-[#08090C]"
            >
              {editing ? "Simpan Perubahan" : "Tambahkan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Peserta (CSV / Excel)"
        description="Unggah file CSV atau coba data sampel untuk menguji validasi nomor tiket duplikat."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8B66A]/15 bg-[#0E0C12] p-3.5">
            <div className="flex items-center gap-2.5 text-xs text-[#A7A0A0]">
              <FileSpreadsheet className="h-4 w-4 text-[#D8B66A]" />
              <span>Format kolom: ticket_number, full_name, department, email, phone</span>
            </div>
            <button
              type="button"
              onClick={downloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8B66A]/30 px-3 py-1.5 text-xs font-medium text-[#F4D995] hover:bg-[#D8B66A]/10"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Template CSV
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8B66A]/30 bg-[#0E0C12]/60 p-6 text-center">
            <Upload className="mb-2 h-7 w-7 text-[#D8B66A]" />
            <p className="text-sm font-medium text-[#F7F1E5]">Pilih file CSV peserta</p>
            <p className="mt-1 text-xs text-[#A7A0A0]">
              Sistem otomatis menolak nomor tiket duplikat atau baris tidak lengkap.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <label className="cursor-pointer rounded-xl border border-[#D8B66A]/35 bg-[#1C1821] px-4 py-2 text-xs font-medium text-[#F4D995] hover:border-[#D8B66A]">
                Pilih File CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setParsedRows(SAMPLE_IMPORT_ROWS);
                  setImportSummary(null);
                }}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#F7F1E5] hover:bg-white/10"
              >
                Muat Sampel Uji (Termasuk 1 Duplikat & 1 Kosong)
              </button>
            </div>
          </div>

          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-[#D8B66A]">
                  Pratinjau ({parsedRows.length} baris)
                </p>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="gold-button-bg rounded-xl px-4 py-2 text-xs font-semibold text-[#08090C]"
                >
                  Proses & Validasi Import
                </button>
              </div>
              <div className="max-h-44 overflow-auto rounded-xl border border-white/10 bg-[#0E0C12]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A7A0A0]">
                    <tr>
                      <th className="px-3 py-2">No. Tiket</th>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">Meja</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {parsedRows.map((r, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono text-[#F4D995]">{r.ticket_number || "—"}</td>
                        <td className="px-3 py-2 text-[#F7F1E5]">{r.full_name || "(kosong)"}</td>
                        <td className="px-3 py-2 text-[#A7A0A0]">{r.department || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importSummary && (
            <div className="space-y-2.5 rounded-xl border border-[#D8B66A]/25 bg-[#0E0C12] p-4">
              <div className="flex items-center gap-4 text-xs">
                <span className="font-semibold text-emerald-400">
                  ✓ Diterima: {importSummary.accepted} baris
                </span>
                <span className="font-semibold text-rose-400">
                  ✕ Ditolak: {importSummary.rejected.length} baris
                </span>
              </div>
              {importSummary.rejected.length > 0 && (
                <div className="space-y-1.5 pt-1 text-xs">
                  {importSummary.rejected.map((rej, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg bg-rose-500/10 px-3 py-1.5 text-rose-200"
                    >
                      <span>
                        Baris #{rej.row} · <strong className="font-mono">{rej.ticket_number}</strong> ({rej.full_name})
                      </span>
                      <span className="text-rose-300">{rej.reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

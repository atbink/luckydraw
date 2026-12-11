"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import { MasqueradeMaskAccent } from "@/components/masquerade-art";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    // Handle hash-based recovery tokens if present
    supabase.auth.getSession().then(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setErrorMsg("Konfigurasi Supabase belum aktif.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push("/admin");
        router.refresh();
      }, 1200);
    } catch {
      setErrorMsg("Gagal memperbarui kata sandi.");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#08090C] px-4 py-12">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-30 blur-[120px]"
        style={{ background: "radial-gradient(circle, #651B2A 0%, transparent 70%)" }}
      />

      <div className="luxury-card relative w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <MasqueradeMaskAccent className="mb-4 h-9 w-20" />
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5]">
            Atur Ulang Kata Sandi
          </h1>
          <p className="mt-1.5 text-sm text-[#A7A0A0]">
            Masukkan kata sandi baru untuk akun Operator / Admin Anda.
          </p>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center text-sm text-emerald-200">
            <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            <p className="font-medium">Kata sandi berhasil diperbarui. Mengalihkan ke Dashboard...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
                  placeholder="Minimal 6 karakter"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none focus:border-[#D8B66A]/60"
                  placeholder="Ulangi kata sandi baru"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-[#08090C] transition disabled:opacity-60"
            >
              <span>{loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="pt-2 text-center">
              <Link href="/login" className="text-xs text-[#D8B66A] hover:underline">
                ← Kembali ke halaman Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

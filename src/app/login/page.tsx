"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles, AlertCircle } from "lucide-react";
import { MasqueradeMaskAccent } from "@/components/masquerade-art";
import { usePrototypeStore } from "@/context/prototype-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { setMockRole, pushToast } = usePrototypeStore();
  const supabaseReady = isSupabaseConfigured();

  const [email, setEmail] = useState(supabaseReady ? "" : "dewi.kartika@event-ops.local");
  const [password, setPassword] = useState(supabaseReady ? "" : "••••••••••••");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!email.trim()) {
      setErrorMsg("Masukkan email Anda terlebih dahulu.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setResetSent(true);
      }
    } catch {
      setErrorMsg("Gagal mengirim tautan reset kata sandi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    if (supabaseReady) {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error || !data.user) {
          setErrorMsg(error?.message || "Email atau kata sandi tidak valid.");
          setLoading(false);
          return;
        }

        const { data: profile } = await supabase
          .from("operator_profiles")
          .select("role, is_active, full_name")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (!profile || !profile.is_active) {
          await supabase.auth.signOut();
          setErrorMsg("Akun ini belum terdaftar atau tidak aktif sebagai operator acara.");
          setLoading(false);
          return;
        }

        pushToast({
          title: `Selamat datang, ${profile.full_name}`,
          description: `Masuk sebagai ${profile.role.toUpperCase()}`,
          variant: "success",
        });
        router.push("/admin");
        router.refresh();
      } catch {
        setErrorMsg("Gagal menghubungi layanan autentikasi.");
        setLoading(false);
      }
      return;
    }

    // Prototype fallback when .env.local is not configured
    setTimeout(() => {
      setMockRole("admin");
      pushToast({
        title: "Berhasil masuk (Prototype)",
        description: "Tambahkan .env.local untuk mengaktifkan Supabase Auth.",
        variant: "success",
      });
      router.push("/admin");
    }, 300);
  };

  const quickLogin = (role: "admin" | "operator") => {
    setMockRole(role);
    router.push("/admin");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#08090C] px-4 py-12">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-30 blur-[120px]"
        style={{ background: "radial-gradient(circle, #651B2A 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 right-1/4 h-[320px] w-[420px] rounded-full opacity-15 blur-[110px]"
        style={{ background: "radial-gradient(circle, #D8B66A 0%, transparent 70%)" }}
      />

      <div className="luxury-card relative w-full max-w-md rounded-2xl p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <MasqueradeMaskAccent className="mb-4 h-9 w-20" />
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#D8B66A]/25 bg-[#4A101B]/40 px-3 py-0.5 text-[11px] font-medium tracking-wider text-[#F4D995]">
            <Sparkles className="h-3 w-3" />
            PANEL KONTROL ACARA
          </span>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#F7F1E5]">
            Masuk Operator & Admin
          </h1>
          <p className="mt-1.5 text-sm text-[#A7A0A0]">
            Akses privat untuk pengelolaan peserta, hadiah, dan pengendalian layar panggung.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            {resetSent ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                Tautan atur ulang kata sandi telah dikirim ke <strong>{email}</strong>. Silakan cek
                inbox/spam Anda.
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                  Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none transition focus:border-[#D8B66A]/60"
                    placeholder="operator@event.local"
                  />
                </div>
              </div>
            )}

            {!resetSent && (
              <button
                type="submit"
                disabled={loading}
                className="gold-button-bg flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-[#08090C] transition disabled:opacity-60"
              >
                <span>{loading ? "Mengirim..." : "Kirim Tautan Reset Password"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setResetSent(false);
                setErrorMsg("");
              }}
              className="w-full text-center text-xs text-[#D8B66A] hover:underline"
            >
              ← Kembali ke Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                Email Operator
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none transition focus:border-[#D8B66A]/60"
                  placeholder="operator@event.local"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#A7A0A0]">
                  Kata Sandi
                </label>
                {supabaseReady && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setErrorMsg("");
                    }}
                    className="text-[11px] text-[#D8B66A] hover:underline"
                  >
                    Lupa kata sandi?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A0A0]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D8B66A]/20 bg-[#0E0C12] py-2.5 pl-10 pr-4 text-sm text-[#F7F1E5] outline-none transition focus:border-[#D8B66A]/60"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gold-button-bg mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-[#08090C] transition disabled:opacity-60"
            >
              <span>{loading ? "Memverifikasi..." : "Masuk ke Dashboard"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {!supabaseReady && (
          <div className="mt-6 border-t border-[#D8B66A]/15 pt-5">
            <p className="mb-3 flex items-center justify-center gap-1.5 text-xs text-[#A7A0A0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D8B66A]" />
              Pintasan Uji Prototype (Mock Auth)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickLogin("admin")}
                className="rounded-xl border border-[#D8B66A]/25 bg-[#1C1821] px-3 py-2 text-xs font-medium text-[#F4D995] transition hover:border-[#D8B66A]/55"
              >
                Masuk sebagai Admin
              </button>
              <button
                type="button"
                onClick={() => quickLogin("operator")}
                className="rounded-xl border border-white/10 bg-[#151319] px-3 py-2 text-xs font-medium text-[#F7F1E5] transition hover:border-[#D8B66A]/35"
              >
                Masuk sebagai Operator
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";

export function ToastViewport() {
  const { toasts, dismissToast } = usePrototypeStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      role="region"
      aria-label="Notifikasi"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : toast.variant === "warning" ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#F4D995]" />
          ) : toast.variant === "error" ? (
            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#D8B66A]" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-xl border border-[#D8B66A]/25 bg-[#151319]/95 px-4 py-3 text-sm shadow-2xl backdrop-blur-md"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[#F7F1E5]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#A7A0A0]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-[#A7A0A0] transition hover:bg-white/5 hover:text-[#F7F1E5]"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

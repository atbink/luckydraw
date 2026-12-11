"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePrototypeStore } from "@/context/prototype-store";
import { StageScreen } from "@/components/stage-screen";
import { StageDisplayState, StagePublicPayload } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function StageDisplayPage({
  params,
}: {
  params: Promise<{ eventCode: string }>;
}) {
  const { eventCode } = use(params);
  const supabaseReady = isSupabaseConfigured();
  const { stagePayload, updateStagePayload, realtimeConnected, setRealtimeConnected } =
    usePrototypeStore();

  const [livePayload, setLivePayload] = useState<StagePublicPayload | null>(null);
  const [liveConnected, setLiveConnected] = useState<boolean>(true);
  const [previewToolsOpen, setPreviewToolsOpen] = useState(false);

  const fetchLatestStageState = useCallback(async () => {
    if (!supabaseReady) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("stage_states")
        .select(
          "version, event_code, state, prize_name, prize_description, prize_image_url, ticket_number, winner_name, method_label, standby_headline, standby_subheadline, clean_stage, updated_at"
        )
        .eq("event_code", eventCode)
        .maybeSingle();

      if (!error && data) {
        setLivePayload({
          version: data.version,
          event_code: data.event_code,
          state: data.state as StageDisplayState,
          prize_name: data.prize_name,
          prize_description: data.prize_description || undefined,
          prize_image_url: data.prize_image_url || undefined,
          ticket_number: data.ticket_number || undefined,
          winner_name: data.winner_name || undefined,
          method_label: data.method_label || undefined,
          standby_headline: data.standby_headline,
          standby_subheadline: data.standby_subheadline,
          clean_stage: data.clean_stage,
          updated_at: data.updated_at,
        });
      }
    } catch {
      // Retain last known screen on transient fetch failure
    }
  }, [supabaseReady, eventCode]);

  useEffect(() => {
    if (!supabaseReady) return;
    fetchLatestStageState();

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`stage-public-${eventCode}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "stage_states",
          filter: `event_code=eq.${eventCode}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          setLivePayload({
            version: Number(row.version ?? 1),
            event_code: String(row.event_code ?? eventCode),
            state: (row.state as StageDisplayState) ?? "standby",
            prize_name: String(row.prize_name ?? ""),
            prize_description: row.prize_description ? String(row.prize_description) : undefined,
            prize_image_url: row.prize_image_url ? String(row.prize_image_url) : undefined,
            ticket_number: row.ticket_number ? String(row.ticket_number) : undefined,
            winner_name: row.winner_name ? String(row.winner_name) : undefined,
            method_label: row.method_label
              ? (String(row.method_label) as "RANDOM" | "ADMIN-SELECTED")
              : undefined,
            standby_headline: String(row.standby_headline ?? "BERSIAP UNTUK PENGUNDIAN"),
            standby_subheadline: String(
              row.standby_subheadline ?? "Malam Puncak Undian Berhadiah"
            ),
            clean_stage: Boolean(row.clean_stage ?? false),
            updated_at: String(row.updated_at ?? new Date().toISOString()),
          });
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLiveConnected(true);
          fetchLatestStageState(); // Resync latest state on reconnect
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setLiveConnected(false);
        }
      });

    const handleOnline = () => {
      setLiveConnected(true);
      fetchLatestStageState();
    };
    const handleOffline = () => setLiveConnected(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      supabase.removeChannel(channel);
    };
  }, [supabaseReady, eventCode, fetchLatestStageState]);

  const cleanStandbyFallback: StagePublicPayload = {
    version: 1,
    event_code: eventCode,
    state: "standby",
    prize_name: "",
    standby_headline: "BERSIAP UNTUK PENGUNDIAN",
    standby_subheadline: "Malam Puncak Undian Berhadiah",
    clean_stage: false,
    updated_at: new Date().toISOString(),
  };

  const effectivePayload = supabaseReady
    ? livePayload || cleanStandbyFallback
    : { ...stagePayload, event_code: eventCode };
  const effectiveConnected = supabaseReady ? liveConnected : realtimeConnected;

  const triggerState = (state: StageDisplayState) => {
    if (state === "connection_lost") {
      setRealtimeConnected(false);
      return;
    }
    setRealtimeConnected(true);
    updateStagePayload({
      event_code: eventCode,
      state,
      prize_name: stagePayload.prize_name || "Grand Prize — Trip to Japan (2 Pax)",
      prize_description:
        stagePayload.prize_description ||
        "Paket wisata eksklusif 7 hari Tokyo & Kyoto dengan akomodasi bintang 5.",
      ticket_number:
        state === "winner_revealed" || state === "winner_confirmed"
          ? stagePayload.ticket_number || "0875"
          : stagePayload.ticket_number,
      winner_name:
        state === "winner_revealed" || state === "winner_confirmed"
          ? stagePayload.winner_name || "Rizky Pratama"
          : stagePayload.winner_name,
    });
  };

  return (
    <div className="relative flex min-h-screen w-screen items-center justify-center overflow-hidden bg-[#040507]">
      <div className="w-full max-w-[1920px]">
        <StageScreen
          payload={effectivePayload}
          connectionLost={!effectiveConnected}
          showAudioControl
        />
      </div>

      {/* Discreet prototype state switcher (only shown when running in mock prototype mode) */}
      {!supabaseReady && (
        <div className="fixed right-4 top-4 z-40">
          {!previewToolsOpen ? (
            <button
              type="button"
              onClick={() => setPreviewToolsOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8B66A]/15 bg-[#08090C]/35 text-[#D8B66A]/45 opacity-30 transition hover:opacity-100"
              title="Pratinjau State Stage (Khusus Prototype)"
              aria-label="Buka pratinjau state stage"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#D8B66A]/30 bg-[#0E0C12]/95 p-2.5 text-xs shadow-2xl backdrop-blur-md">
              <span className="px-2 font-mono text-[10px] uppercase tracking-wider text-[#D8B66A]">
                Prototype Stage:
              </span>
              {(
                [
                  ["standby", "Standby"],
                  ["prize_intro", "Prize Intro"],
                  ["spinning", "Drawing"],
                  ["winner_revealed", "Winner Reveal"],
                  ["winner_confirmed", "Winner Hold"],
                  ["connection_lost", "Connection Lost"],
                ] as [StageDisplayState, string][]
              ).map(([st, label]) => {
                const active =
                  st === "connection_lost"
                    ? !realtimeConnected
                    : realtimeConnected && stagePayload.state === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => triggerState(st)}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      active
                        ? "bg-[#D8B66A] text-[#08090C]"
                        : "bg-white/5 text-[#F7F1E5] hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => updateStagePayload({ clean_stage: !stagePayload.clean_stage })}
                className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                  stagePayload.clean_stage
                    ? "border-[#D8B66A] bg-[#4A101B] text-[#F4D995]"
                    : "border-white/15 text-[#A7A0A0] hover:text-[#F7F1E5]"
                }`}
              >
                Clean Stage: {stagePayload.clean_stage ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => setPreviewToolsOpen(false)}
                className="ml-1 rounded-lg p-1 text-[#A7A0A0] hover:bg-white/10 hover:text-[#F7F1E5]"
                aria-label="Tutup panel pratinjau"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

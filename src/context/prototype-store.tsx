"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  AuditLog,
  DrawMode,
  DrawSession,
  EventSettings,
  OperatorAccount,
  Participant,
  Prize,
  PrizeStatus,
  StagePublicPayload,
  UserRole,
  WinnerRecord,
} from "@/lib/types";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_EVENT_SETTINGS,
  INITIAL_OPERATORS,
  INITIAL_PARTICIPANTS,
  INITIAL_PRIZES,
  INITIAL_STAGE_PAYLOAD,
  INITIAL_WINNERS,
  MOCK_EVENT_ID,
} from "@/lib/mock-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "warning" | "error";
}

export interface ImportResult {
  accepted: number;
  rejected: { row: number; ticket_number: string; full_name: string; reason: string }[];
}

interface PrototypeStoreValue {
  supabaseMode: boolean;
  currentUser: { name: string; email: string; role: UserRole };
  setMockRole: (role: UserRole) => void;
  eventSettings: EventSettings;
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
  auditLogs: AuditLog[];
  operators: OperatorAccount[];
  activeSession: DrawSession | null;
  stagePayload: StagePublicPayload;
  realtimeConnected: boolean;
  setRealtimeConnected: (connected: boolean) => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  addParticipant: (input: {
    ticket_number: string;
    full_name: string;
    department?: string;
    email?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  updateParticipant: (
    id: string,
    input: {
      ticket_number: string;
      full_name: string;
      department?: string;
      email?: string;
      phone?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  deleteParticipant: (id: string) => void;
  importParticipants: (
    rows: { ticket_number: string; full_name: string; department?: string; email?: string; phone?: string }[]
  ) => Promise<ImportResult> | ImportResult;
  addPrize: (input: {
    name: string;
    description?: string;
    image_url?: string;
    winner_quota: number;
    status: PrizeStatus;
  }) => void;
  updatePrize: (
    id: string,
    input: {
      name: string;
      description?: string;
      image_url?: string;
      winner_quota: number;
      status: PrizeStatus;
    }
  ) => void;
  archivePrize: (id: string) => void;
  deletePrize: (id: string) => void;
  movePrizeOrder: (id: string, direction: "up" | "down") => void;
  getEligibleParticipants: () => Participant[];
  prepareDraw: (input: {
    prizeId: string;
    mode: DrawMode;
    quantity: number;
    predeterminedParticipantId?: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  startSpin: () => void;
  revealWinner: () => void;
  confirmWinner: () => void;
  cancelDraw: (reason: string) => void;
  returnStageToStandby: () => void;
  updateStagePayload: (patch: Partial<StagePublicPayload>) => void;
  reverseWinner: (winnerId: string, reason: string) => void;
  updateEventSettings: (patch: Partial<EventSettings>) => void;
  toggleOperatorStatus: (id: string) => void;
  addOperator: (input: { name: string; email: string; role: UserRole }) => void;
  resetEventData: () => Promise<{ ok: boolean; error?: string }>;
}

const PrototypeStoreContext = createContext<PrototypeStoreValue | null>(null);
const STAGE_CHANNEL = "gala-lucky-draw-stage-sync";

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function PrototypeStoreProvider({ children }: { children: React.ReactNode }) {
  const supabaseMode = isSupabaseConfigured();

  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: UserRole }>({
    name: "Dewi Kartika",
    email: "dewi.kartika@event-ops.local",
    role: "admin",
  });

  const [eventId, setEventId] = useState<string>(MOCK_EVENT_ID);
  const [eventSettings, setEventSettings] = useState<EventSettings>(INITIAL_EVENT_SETTINGS);
  const [participants, setParticipants] = useState<Participant[]>(
    supabaseMode ? [] : INITIAL_PARTICIPANTS
  );
  const [prizes, setPrizes] = useState<Prize[]>(supabaseMode ? [] : INITIAL_PRIZES);
  const [winners, setWinners] = useState<WinnerRecord[]>(supabaseMode ? [] : INITIAL_WINNERS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(
    supabaseMode ? [] : INITIAL_AUDIT_LOGS
  );
  const [operators, setOperators] = useState<OperatorAccount[]>(
    supabaseMode ? [] : INITIAL_OPERATORS
  );
  const [activeSession, setActiveSession] = useState<DrawSession | null>(null);
  const [stagePayload, setStagePayload] = useState<StagePublicPayload>(INITIAL_STAGE_PAYLOAD);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const channelRef = useRef<BroadcastChannel | null>(null);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = uid("toast");
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Hydrate from Supabase when configured
  const hydrateFromSupabase = useCallback(async () => {
    if (!supabaseMode) return;
    const supabase = createSupabaseBrowserClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return; // On public routes (e.g. /stage/[eventCode]), stage handles its own public fetch

    const { data: profile } = await supabase
      .from("operator_profiles")
      .select("full_name, email, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile) {
      setCurrentUser({
        name: profile.full_name,
        email: profile.email,
        role: profile.role as UserRole,
      });
    }

    const { data: evt } = await supabase
      .from("events")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!evt) return;

    setEventId(evt.id);
    const settingsObj = (evt.settings || {}) as Record<string, unknown>;
    setEventSettings({
      id: evt.id,
      name: evt.name,
      event_code: evt.event_code,
      status: evt.status,
      no_repeat_winners: Boolean(settingsObj.no_repeat_winners ?? true),
      clean_stage_default: Boolean(settingsObj.clean_stage_default ?? false),
      standby_headline: String(settingsObj.standby_headline ?? "BERSIAP UNTUK PENGUNDIAN"),
      standby_subheadline: String(
        settingsObj.standby_subheadline ?? "Malam Puncak Undian Berhadiah"
      ),
      enable_stage_audio: Boolean(settingsObj.enable_stage_audio ?? true),
    });

    const [pRes, przRes, wRes, logRes, opRes, stgRes, sessRes] = await Promise.all([
      supabase.from("participants").select("*").eq("event_id", evt.id).order("created_at", { ascending: false }),
      supabase.from("prizes").select("*").eq("event_id", evt.id).order("display_order", { ascending: true }),
      supabase.from("winners").select("*").eq("event_id", evt.id).order("confirmed_at", { ascending: false }),
      supabase.from("audit_logs").select("*").eq("event_id", evt.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("operator_profiles").select("*").order("created_at", { ascending: true }),
      supabase.from("stage_states").select("*").eq("event_id", evt.id).maybeSingle(),
      supabase.from("draw_sessions").select("*").eq("event_id", evt.id).in("status", ["prepared", "spinning", "revealed"]).maybeSingle(),
    ]);

    const confirmedWinnerParticipantIds = new Set(
      (wRes.data || []).filter((w) => w.status === "confirmed").map((w) => w.participant_id)
    );

    const mappedParticipants: Participant[] = (pRes.data || []).map((p) => {
      const meta = (p.metadata || {}) as Record<string, string>;
      return {
        id: p.id,
        event_id: p.event_id,
        ticket_number: p.ticket_number,
        full_name: p.full_name,
        department: meta.department || meta.table,
        email: meta.email,
        phone: meta.phone,
        has_won: confirmedWinnerParticipantIds.has(p.id),
        created_at: p.created_at,
      };
    });
    setParticipants(mappedParticipants);

    const prizeDrawnCounts = new Map<string, number>();
    (wRes.data || [])
      .filter((w) => w.status === "confirmed")
      .forEach((w) => {
        prizeDrawnCounts.set(w.prize_id, (prizeDrawnCounts.get(w.prize_id) || 0) + 1);
      });

    const mappedPrizes: Prize[] = (przRes.data || []).map((p) => ({
      id: p.id,
      event_id: p.event_id,
      name: p.name,
      description: p.description || undefined,
      image_url: p.image_path || undefined,
      winner_quota: p.winner_quota,
      winners_drawn: prizeDrawnCounts.get(p.id) || 0,
      display_order: p.display_order,
      status: p.status,
      created_at: p.created_at,
    }));
    setPrizes(mappedPrizes);

    const participantById = new Map(mappedParticipants.map((p) => [p.id, p]));
    const prizeById = new Map(mappedPrizes.map((p) => [p.id, p]));
    const opById = new Map((opRes.data || []).map((o) => [o.user_id, o]));

    setWinners(
      (wRes.data || []).map((w) => {
        const pt = participantById.get(w.participant_id);
        const pz = prizeById.get(w.prize_id);
        const op = opById.get(w.confirmed_by);
        return {
          id: w.id,
          event_id: w.event_id,
          draw_session_id: w.draw_session_id,
          prize_id: w.prize_id,
          prize_name: pz?.name || "Hadiah",
          participant_id: w.participant_id,
          ticket_number: pt?.ticket_number || "—",
          full_name: pt?.full_name || "Peserta",
          method: w.method,
          status: w.status,
          confirmed_by: op?.full_name || "Operator",
          confirmed_at: w.confirmed_at,
          reversal_reason: w.reversal_reason || undefined,
        };
      })
    );

    setAuditLogs(
      (logRes.data || []).map((l) => {
        const actor = l.actor_id ? opById.get(l.actor_id) : null;
        return {
          id: l.id,
          event_id: l.event_id,
          actor_name: actor?.full_name || "Sistem",
          actor_role: (actor?.role as UserRole) || "operator",
          action: l.action,
          entity_type: l.entity_type,
          entity_label: JSON.stringify(l.after_data || l.before_data || l.entity_type),
          reason: l.reason || undefined,
          created_at: l.created_at,
        };
      })
    );

    setOperators(
      (opRes.data || []).map((o) => ({
        id: o.user_id,
        name: o.full_name,
        email: o.email,
        role: o.role as UserRole,
        status: o.is_active ? "active" : "inactive",
        last_active: new Date(o.updated_at).toLocaleDateString("id-ID"),
      }))
    );

    if (stgRes.data) {
      setStagePayload({
        version: stgRes.data.version,
        event_code: stgRes.data.event_code,
        state: stgRes.data.state,
        prize_name: stgRes.data.prize_name,
        prize_description: stgRes.data.prize_description || undefined,
        prize_image_url: stgRes.data.prize_image_url || undefined,
        ticket_number: stgRes.data.ticket_number || undefined,
        winner_name: stgRes.data.winner_name || undefined,
        method_label: stgRes.data.method_label || undefined,
        standby_headline: stgRes.data.standby_headline,
        standby_subheadline: stgRes.data.standby_subheadline,
        clean_stage: stgRes.data.clean_stage,
        updated_at: stgRes.data.updated_at,
      });
    }

    if (sessRes.data) {
      setActiveSession({
        id: sessRes.data.id,
        event_id: sessRes.data.event_id,
        prize_id: sessRes.data.prize_id,
        mode: sessRes.data.mode,
        status: sessRes.data.status,
        quantity: 1,
        selected_participant_id: sessRes.data.selected_participant_id,
        eligible_count: sessRes.data.eligible_count,
        operator_name: opById.get(sessRes.data.operator_id)?.full_name || "Operator",
        prepared_at: sessRes.data.prepared_at,
        revealed_at: sessRes.data.revealed_at || undefined,
        confirmed_at: sessRes.data.confirmed_at || undefined,
      });
    }
  }, [supabaseMode]);

  useEffect(() => {
    if (!supabaseMode) return;
    hydrateFromSupabase();

    const supabase = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        hydrateFromSupabase();
      } else if (event === "SIGNED_OUT") {
        setParticipants([]);
        setPrizes([]);
        setWinners([]);
        setAuditLogs([]);
        setActiveSession(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseMode, hydrateFromSupabase]);

  const appendAudit = useCallback(
    (entry: Omit<AuditLog, "id" | "event_id" | "actor_name" | "actor_role" | "created_at">) => {
      const log: AuditLog = {
        id: uid("log"),
        event_id: eventId,
        actor_name: currentUser.name,
        actor_role: currentUser.role,
        created_at: new Date().toISOString(),
        ...entry,
      };
      setAuditLogs((prev) => [log, ...prev]);

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase.auth.getUser().then(({ data }) => {
          supabase.from("audit_logs").insert({
            event_id: eventId,
            actor_id: data.user?.id || null,
            action: entry.action,
            entity_type: entry.entity_type,
            after_data: { label: entry.entity_label },
            reason: entry.reason || null,
          });
        });
      }
    },
    [currentUser.name, currentUser.role, eventId, supabaseMode]
  );

  // Prototype BroadcastChannel sync (when Supabase is not configured)
  useEffect(() => {
    if (supabaseMode) return;
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
    const ch = new BroadcastChannel(STAGE_CHANNEL);
    channelRef.current = ch;

    ch.onmessage = (event) => {
      const msg = event.data;
      if (msg?.type === "STAGE_UPDATE" && msg.payload) {
        setStagePayload(msg.payload);
      } else if (msg?.type === "STAGE_REQUEST_SYNC") {
        setStagePayload((latest) => {
          ch.postMessage({ type: "STAGE_UPDATE", payload: latest });
          return latest;
        });
      }
    };
    ch.postMessage({ type: "STAGE_REQUEST_SYNC" });

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [supabaseMode]);

  const broadcastStage = useCallback(
    (next: StagePublicPayload) => {
      setStagePayload(next);
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("stage_states")
          .update({
            version: next.version,
            state: next.state === "connection_lost" ? "standby" : next.state,
            prize_name: next.prize_name,
            prize_description: next.prize_description || null,
            prize_image_url: next.prize_image_url || null,
            ticket_number: next.ticket_number || null,
            winner_name: next.winner_name || null,
            method_label: next.method_label || null,
            standby_headline: next.standby_headline,
            standby_subheadline: next.standby_subheadline,
            clean_stage: next.clean_stage,
            updated_at: new Date().toISOString(),
          })
          .eq("event_id", eventId)
          .then(({ error }) => {
            if (error) {
              pushToast({ title: "Gagal memperbarui layar panggung", description: error.message, variant: "error" });
            }
          });
      } else {
        channelRef.current?.postMessage({ type: "STAGE_UPDATE", payload: next });
      }
    },
    [supabaseMode, eventId, pushToast]
  );

  const updateStagePayload = useCallback(
    (patch: Partial<StagePublicPayload>) => {
      setStagePayload((prev) => {
        const next: StagePublicPayload = {
          ...prev,
          ...patch,
          version: prev.version + 1,
          updated_at: new Date().toISOString(),
        };
        if (supabaseMode) {
          const supabase = createSupabaseBrowserClient();
          supabase
            .from("stage_states")
            .update({
              version: next.version,
              clean_stage: next.clean_stage,
              standby_headline: next.standby_headline,
              standby_subheadline: next.standby_subheadline,
              updated_at: next.updated_at,
            })
            .eq("event_id", eventId)
            .then(() => {});
        } else {
          channelRef.current?.postMessage({ type: "STAGE_UPDATE", payload: next });
        }
        return next;
      });
    },
    [supabaseMode, eventId]
  );

  const setMockRole = useCallback(
    (role: UserRole) => {
      if (role === "admin") {
        setCurrentUser({ name: "Dewi Kartika", email: "dewi.kartika@event-ops.local", role: "admin" });
      } else {
        setCurrentUser({ name: "Raka Wijaya", email: "raka.wijaya@event-ops.local", role: "operator" });
      }
      pushToast({
        title: `Mode peran diganti ke ${role === "admin" ? "Admin" : "Operator"}`,
        description: "Simulasi RBAC prototype aktif.",
        variant: "info",
      });
    },
    [pushToast]
  );

  // Participant CRUD
  const addParticipant = useCallback(
    async (input: {
      ticket_number: string;
      full_name: string;
      department?: string;
      email?: string;
      phone?: string;
    }) => {
      const normalized = input.ticket_number.trim().toUpperCase();
      if (!normalized || !input.full_name.trim()) {
        return { ok: false, error: "Nomor tiket dan nama peserta wajib diisi." };
      }

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("participants")
          .insert({
            event_id: eventId,
            ticket_number: normalized,
            full_name: input.full_name.trim(),
            metadata: {
              department: input.department?.trim() || null,
              email: input.email?.trim() || null,
              phone: input.phone?.trim() || null,
            },
          })
          .select()
          .single();

        if (error) {
          if (error.code === "23505") {
            return { ok: false, error: `Nomor tiket ${normalized} sudah terdaftar di acara ini.` };
          }
          return { ok: false, error: error.message };
        }

        const created: Participant = {
          id: data.id,
          event_id: data.event_id,
          ticket_number: data.ticket_number,
          full_name: data.full_name,
          department: input.department?.trim() || undefined,
          email: input.email?.trim() || undefined,
          phone: input.phone?.trim() || undefined,
          has_won: false,
          created_at: data.created_at,
        };
        setParticipants((prev) => [created, ...prev]);
        appendAudit({
          action: "CREATE_PARTICIPANT",
          entity_type: "participant",
          entity_label: `${created.ticket_number} — ${created.full_name}`,
        });
        pushToast({
          title: "Peserta ditambahkan",
          description: `${created.ticket_number} · ${created.full_name}`,
          variant: "success",
        });
        return { ok: true };
      }

      const exists = participants.some(
        (p) => p.ticket_number.trim().toUpperCase() === normalized
      );
      if (exists) {
        return { ok: false, error: `Nomor tiket ${normalized} sudah terdaftar di acara ini.` };
      }
      const created: Participant = {
        id: uid("p"),
        event_id: eventId,
        ticket_number: normalized,
        full_name: input.full_name.trim(),
        department: input.department?.trim() || undefined,
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        has_won: false,
        created_at: new Date().toISOString(),
      };
      setParticipants((prev) => [created, ...prev]);
      appendAudit({
        action: "CREATE_PARTICIPANT",
        entity_type: "participant",
        entity_label: `${created.ticket_number} — ${created.full_name}`,
      });
      pushToast({
        title: "Peserta ditambahkan",
        description: `${created.ticket_number} · ${created.full_name}`,
        variant: "success",
      });
      return { ok: true };
    },
    [participants, eventId, supabaseMode, appendAudit, pushToast]
  );

  const updateParticipant = useCallback(
    async (
      id: string,
      input: {
        ticket_number: string;
        full_name: string;
        department?: string;
        email?: string;
        phone?: string;
      }
    ) => {
      const normalized = input.ticket_number.trim().toUpperCase();
      if (!normalized || !input.full_name.trim()) {
        return { ok: false, error: "Nomor tiket dan nama peserta wajib diisi." };
      }

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase
          .from("participants")
          .update({
            ticket_number: normalized,
            full_name: input.full_name.trim(),
            metadata: {
              department: input.department?.trim() || null,
              email: input.email?.trim() || null,
              phone: input.phone?.trim() || null,
            },
          })
          .eq("id", id);

        if (error) {
          if (error.code === "23505") {
            return { ok: false, error: `Nomor tiket ${normalized} sudah digunakan peserta lain.` };
          }
          return { ok: false, error: error.message };
        }
      } else {
        const duplicate = participants.some(
          (p) => p.id !== id && p.ticket_number.trim().toUpperCase() === normalized
        );
        if (duplicate) {
          return { ok: false, error: `Nomor tiket ${normalized} sudah digunakan peserta lain.` };
        }
      }

      setParticipants((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                ticket_number: normalized,
                full_name: input.full_name.trim(),
                department: input.department?.trim() || undefined,
                email: input.email?.trim() || undefined,
                phone: input.phone?.trim() || undefined,
              }
            : p
        )
      );
      appendAudit({
        action: "UPDATE_PARTICIPANT",
        entity_type: "participant",
        entity_label: `${normalized} — ${input.full_name.trim()}`,
      });
      pushToast({
        title: "Data peserta diperbarui",
        description: `${normalized} · ${input.full_name.trim()}`,
        variant: "success",
      });
      return { ok: true };
    },
    [participants, supabaseMode, appendAudit, pushToast]
  );

  const deleteParticipant = useCallback(
    (id: string) => {
      const target = participants.find((p) => p.id === id);
      if (!target) return;
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase.from("participants").delete().eq("id", id).then(({ error }) => {
          if (error) {
            pushToast({ title: "Gagal menghapus peserta", description: error.message, variant: "error" });
          }
        });
      }
      setParticipants((prev) => prev.filter((p) => p.id !== id));
      appendAudit({
        action: "DELETE_PARTICIPANT",
        entity_type: "participant",
        entity_label: `${target.ticket_number} — ${target.full_name}`,
      });
      pushToast({
        title: "Peserta dihapus",
        description: `${target.ticket_number} · ${target.full_name}`,
        variant: "warning",
      });
    },
    [participants, supabaseMode, appendAudit, pushToast]
  );

  const importParticipants = useCallback(
    async (
      rows: {
        ticket_number: string;
        full_name: string;
        department?: string;
        email?: string;
        phone?: string;
      }[]
    ): Promise<ImportResult> => {
      const existingTickets = new Set(
        participants.map((p) => p.ticket_number.trim().toUpperCase())
      );
      const validRows: {
        ticket_number: string;
        full_name: string;
        department?: string;
        email?: string;
        phone?: string;
      }[] = [];
      const rejected: ImportResult["rejected"] = [];

      rows.forEach((row, index) => {
        const ticket = (row.ticket_number || "").trim().toUpperCase();
        const name = (row.full_name || "").trim();
        if (!ticket) {
          rejected.push({ row: index + 1, ticket_number: "-", full_name: name || "-", reason: "Nomor tiket kosong" });
          return;
        }
        if (!name) {
          rejected.push({ row: index + 1, ticket_number: ticket, full_name: "-", reason: "Nama peserta kosong" });
          return;
        }
        if (existingTickets.has(ticket)) {
          rejected.push({
            row: index + 1,
            ticket_number: ticket,
            full_name: name,
            reason: "Nomor tiket duplikat dalam acara ini",
          });
          return;
        }
        existingTickets.add(ticket);
        validRows.push({ ...row, ticket_number: ticket, full_name: name });
      });

      if (validRows.length > 0) {
        if (supabaseMode) {
          const supabase = createSupabaseBrowserClient();
          const { data, error } = await supabase
            .from("participants")
            .insert(
              validRows.map((r) => ({
                event_id: eventId,
                ticket_number: r.ticket_number,
                full_name: r.full_name,
                metadata: {
                  department: r.department?.trim() || null,
                  email: r.email?.trim() || null,
                  phone: r.phone?.trim() || null,
                },
              }))
            )
            .select();

          if (error) {
            pushToast({ title: "Import ke Supabase gagal", description: error.message, variant: "error" });
            return { accepted: 0, rejected };
          }

          const inserted: Participant[] = (data || []).map((d) => {
            const meta = (d.metadata || {}) as Record<string, string>;
            return {
              id: d.id,
              event_id: d.event_id,
              ticket_number: d.ticket_number,
              full_name: d.full_name,
              department: meta.department || undefined,
              email: meta.email || undefined,
              phone: meta.phone || undefined,
              has_won: false,
              created_at: d.created_at,
            };
          });
          setParticipants((prev) => [...inserted, ...prev]);
        } else {
          const acceptedList: Participant[] = validRows.map((r) => ({
            id: uid("p"),
            event_id: eventId,
            ticket_number: r.ticket_number,
            full_name: r.full_name,
            department: r.department?.trim() || undefined,
            email: r.email?.trim() || undefined,
            phone: r.phone?.trim() || undefined,
            has_won: false,
            created_at: new Date().toISOString(),
          }));
          setParticipants((prev) => [...acceptedList, ...prev]);
        }

        appendAudit({
          action: "IMPORT_PARTICIPANTS",
          entity_type: "participant",
          entity_label: `${validRows.length} diterima, ${rejected.length} ditolak`,
        });
        pushToast({
          title: "Import peserta selesai",
          description: `${validRows.length} berhasil ditambahkan, ${rejected.length} ditolak.`,
          variant: rejected.length > 0 ? "warning" : "success",
        });
      } else {
        pushToast({
          title: "Tidak ada baris yang valid",
          description: `${rejected.length} baris ditolak karena validasi.`,
          variant: "error",
        });
      }

      return { accepted: validRows.length, rejected };
    },
    [participants, eventId, supabaseMode, appendAudit, pushToast]
  );

  // Prize CRUD
  const addPrize = useCallback(
    (input: {
      name: string;
      description?: string;
      image_url?: string;
      winner_quota: number;
      status: PrizeStatus;
    }) => {
      const nextOrder = prizes.length > 0 ? Math.max(...prizes.map((p) => p.display_order)) + 1 : 1;
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("prizes")
          .insert({
            event_id: eventId,
            name: input.name.trim(),
            description: input.description?.trim() || null,
            image_path: input.image_url?.trim() || null,
            winner_quota: Math.max(1, input.winner_quota),
            display_order: nextOrder,
            status: input.status,
          })
          .select()
          .single()
          .then(({ data, error }) => {
            if (error || !data) {
              pushToast({ title: "Gagal menambah hadiah", description: error?.message, variant: "error" });
              return;
            }
            setPrizes((prev) => [
              ...prev,
              {
                id: data.id,
                event_id: data.event_id,
                name: data.name,
                description: data.description || undefined,
                image_url: data.image_path || undefined,
                winner_quota: data.winner_quota,
                winners_drawn: 0,
                display_order: data.display_order,
                status: data.status,
                created_at: data.created_at,
              },
            ]);
          });
      } else {
        const created: Prize = {
          id: uid("prz"),
          event_id: eventId,
          name: input.name.trim(),
          description: input.description?.trim() || undefined,
          image_url: input.image_url?.trim() || undefined,
          winner_quota: Math.max(1, input.winner_quota),
          winners_drawn: 0,
          display_order: nextOrder,
          status: input.status,
          created_at: new Date().toISOString(),
        };
        setPrizes((prev) => [...prev, created]);
      }
      appendAudit({
        action: "CREATE_PRIZE",
        entity_type: "prize",
        entity_label: input.name.trim(),
      });
      pushToast({ title: "Hadiah ditambahkan", description: input.name.trim(), variant: "success" });
    },
    [prizes, eventId, supabaseMode, appendAudit, pushToast]
  );

  const updatePrize = useCallback(
    (
      id: string,
      input: {
        name: string;
        description?: string;
        image_url?: string;
        winner_quota: number;
        status: PrizeStatus;
      }
    ) => {
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("prizes")
          .update({
            name: input.name.trim(),
            description: input.description?.trim() || null,
            image_path: input.image_url?.trim() || null,
            winner_quota: Math.max(1, input.winner_quota),
            status: input.status,
          })
          .eq("id", id)
          .then(() => {});
      }
      setPrizes((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                name: input.name.trim(),
                description: input.description?.trim() || undefined,
                image_url: input.image_url?.trim() || undefined,
                winner_quota: Math.max(1, input.winner_quota),
                status: input.status,
              }
            : p
        )
      );
      appendAudit({
        action: "UPDATE_PRIZE",
        entity_type: "prize",
        entity_label: input.name.trim(),
      });
      pushToast({ title: "Hadiah diperbarui", description: input.name.trim(), variant: "success" });
    },
    [supabaseMode, appendAudit, pushToast]
  );

  const archivePrize = useCallback(
    (id: string) => {
      const target = prizes.find((p) => p.id === id);
      if (!target) return;
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase.from("prizes").update({ status: "inactive" }).eq("id", id).then(() => {});
      }
      setPrizes((prev) => prev.map((p) => (p.id === id ? { ...p, status: "inactive" } : p)));
      appendAudit({
        action: "ARCHIVE_PRIZE",
        entity_type: "prize",
        entity_label: target.name,
      });
      pushToast({
        title: "Hadiah diarsipkan",
        description: `${target.name} diubah ke status Nonaktif.`,
        variant: "info",
      });
    },
    [prizes, supabaseMode, appendAudit, pushToast]
  );

  const deletePrize = useCallback(
    (id: string) => {
      const target = prizes.find((p) => p.id === id);
      if (!target) return;

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("prizes")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) {
              pushToast({
                title: "Gagal menghapus hadiah",
                description:
                  error.code === "23503"
                    ? "Hadiah sudah memiliki catatan pemenang/undian. Gunakan Arsipkan saja."
                    : error.message,
                variant: "error",
              });
              return;
            }
            setPrizes((prev) => prev.filter((p) => p.id !== id));
            appendAudit({
              action: "DELETE_PRIZE",
              entity_type: "prize",
              entity_label: target.name,
            });
            pushToast({
              title: "Hadiah dihapus",
              description: target.name,
              variant: "warning",
            });
          });
        return;
      }

      setPrizes((prev) => prev.filter((p) => p.id !== id));
      appendAudit({
        action: "DELETE_PRIZE",
        entity_type: "prize",
        entity_label: target.name,
      });
      pushToast({
        title: "Hadiah dihapus",
        description: target.name,
        variant: "warning",
      });
    },
    [prizes, supabaseMode, appendAudit, pushToast]
  );

  const movePrizeOrder = useCallback(
    (id: string, direction: "up" | "down") => {
      setPrizes((prev) => {
        const sorted = [...prev].sort((a, b) => a.display_order - b.display_order);
        const idx = sorted.findIndex((p) => p.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
        const tempOrder = sorted[idx].display_order;
        sorted[idx] = { ...sorted[idx], display_order: sorted[swapIdx].display_order };
        sorted[swapIdx] = { ...sorted[swapIdx], display_order: tempOrder };

        if (supabaseMode) {
          const supabase = createSupabaseBrowserClient();
          supabase.from("prizes").update({ display_order: sorted[idx].display_order }).eq("id", sorted[idx].id).then(() => {});
          supabase.from("prizes").update({ display_order: sorted[swapIdx].display_order }).eq("id", sorted[swapIdx].id).then(() => {});
        }
        return sorted;
      });
    },
    [supabaseMode]
  );

  const getEligibleParticipants = useCallback(() => {
    if (!eventSettings.no_repeat_winners) return participants;
    return participants.filter((p) => !p.has_won);
  }, [participants, eventSettings.no_repeat_winners]);

  // Draw workflow
  const prepareDraw = useCallback(
    async (input: {
      prizeId: string;
      mode: DrawMode;
      quantity: number;
      predeterminedParticipantId?: string;
    }) => {
      const prize = prizes.find((p) => p.id === input.prizeId);
      if (!prize) return { ok: false, error: "Hadiah tidak ditemukan." };

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        const { data: sessionData, error } = await supabase.rpc("prepare_draw_session", {
          p_event_id: eventId,
          p_prize_id: input.prizeId,
          p_mode: input.mode,
          p_predetermined_participant_id:
            input.mode === "predetermined" ? input.predeterminedParticipantId || null : null,
        });

        if (error || !sessionData) {
          return { ok: false, error: error?.message || "Gagal menyiapkan undian server-side." };
        }

        const session: DrawSession = {
          id: sessionData.id,
          event_id: sessionData.event_id,
          prize_id: sessionData.prize_id,
          mode: sessionData.mode,
          status: sessionData.status,
          quantity: input.quantity,
          selected_participant_id: sessionData.selected_participant_id,
          eligible_count: sessionData.eligible_count,
          operator_name: currentUser.name,
          prepared_at: sessionData.prepared_at,
        };
        setActiveSession(session);
        setStagePayload((prev) => ({
          ...prev,
          version: prev.version + 1,
          state: "prize_intro",
          prize_name: prize.name,
          prize_description: prize.description,
          prize_image_url: prize.image_url,
          updated_at: new Date().toISOString(),
        }));
        pushToast({
          title: "Sesi undian siap (Server-Side)",
          description: `Layar Panggung menampilkan intro hadiah: ${prize.name}`,
          variant: "info",
        });
        return { ok: true };
      }

      const eligible = getEligibleParticipants();
      if (eligible.length === 0) {
        return { ok: false, error: "Tidak ada peserta yang memenuhi syarat untuk diundi." };
      }

      let selected: Participant | undefined;
      if (input.mode === "predetermined") {
        selected = eligible.find((p) => p.id === input.predeterminedParticipantId);
        if (!selected) {
          return { ok: false, error: "Pilih satu peserta yang memenuhi syarat untuk mode Admin-Selected." };
        }
      } else {
        const randomIndex = Math.floor(Math.random() * eligible.length);
        selected = eligible[randomIndex];
      }

      const session: DrawSession = {
        id: uid("sess"),
        event_id: eventId,
        prize_id: prize.id,
        mode: input.mode,
        status: "prepared",
        quantity: input.quantity,
        selected_participant_id: selected.id,
        eligible_count: eligible.length,
        operator_name: currentUser.name,
        prepared_at: new Date().toISOString(),
      };

      setActiveSession(session);
      broadcastStage({
        version: stagePayload.version + 1,
        event_code: eventSettings.event_code,
        state: "prize_intro",
        prize_name: prize.name,
        prize_description: prize.description,
        prize_image_url: prize.image_url,
        standby_headline: eventSettings.standby_headline,
        standby_subheadline: eventSettings.standby_subheadline,
        clean_stage: stagePayload.clean_stage,
        updated_at: new Date().toISOString(),
      });

      appendAudit({
        action: "PREPARE_DRAW",
        entity_type: "draw_session",
        entity_label: `${prize.name} · ${input.mode === "predetermined" ? "ADMIN-SELECTED" : "RANDOM"} (${eligible.length} kandidat)`,
      });

      pushToast({
        title: "Sesi undian siap",
        description: `Layar Panggung menampilkan intro hadiah: ${prize.name}`,
        variant: "info",
      });

      return { ok: true };
    },
    [
      prizes,
      supabaseMode,
      eventId,
      getEligibleParticipants,
      currentUser.name,
      broadcastStage,
      stagePayload.version,
      stagePayload.clean_stage,
      eventSettings,
      appendAudit,
      pushToast,
    ]
  );

  const startSpin = useCallback(() => {
    if (!activeSession || activeSession.status !== "prepared") return;
    const prize = prizes.find((p) => p.id === activeSession.prize_id);

    if (supabaseMode) {
      const supabase = createSupabaseBrowserClient();
      supabase
        .from("draw_sessions")
        .update({ status: "spinning" })
        .eq("id", activeSession.id)
        .then(() => {});
    }

    setActiveSession((prev) => (prev ? { ...prev, status: "spinning" } : null));
    broadcastStage({
      version: stagePayload.version + 1,
      event_code: eventSettings.event_code,
      state: "spinning",
      prize_name: prize?.name || "",
      prize_description: prize?.description,
      prize_image_url: prize?.image_url,
      standby_headline: eventSettings.standby_headline,
      standby_subheadline: eventSettings.standby_subheadline,
      clean_stage: stagePayload.clean_stage,
      updated_at: new Date().toISOString(),
    });
    appendAudit({
      action: "START_SPIN",
      entity_type: "draw_session",
      entity_label: `${prize?.name || activeSession.prize_id} · Animasi panggung dimulai`,
    });
  }, [activeSession, prizes, supabaseMode, broadcastStage, stagePayload.version, stagePayload.clean_stage, eventSettings, appendAudit]);

  const revealWinner = useCallback(() => {
    if (!activeSession || activeSession.status !== "spinning") return;
    const prize = prizes.find((p) => p.id === activeSession.prize_id);
    const participant = participants.find((p) => p.id === activeSession.selected_participant_id);
    if (!prize || !participant) return;

    const now = new Date().toISOString();
    if (supabaseMode) {
      const supabase = createSupabaseBrowserClient();
      supabase
        .from("draw_sessions")
        .update({ status: "revealed", revealed_at: now })
        .eq("id", activeSession.id)
        .then(() => {});
    }

    setActiveSession((prev) => (prev ? { ...prev, status: "revealed", revealed_at: now } : null));
    broadcastStage({
      version: stagePayload.version + 1,
      event_code: eventSettings.event_code,
      state: "winner_revealed",
      prize_name: prize.name,
      prize_description: prize.description,
      prize_image_url: prize.image_url,
      ticket_number: participant.ticket_number,
      winner_name: participant.full_name,
      method_label: activeSession.mode === "predetermined" ? "ADMIN-SELECTED" : "RANDOM",
      standby_headline: eventSettings.standby_headline,
      standby_subheadline: eventSettings.standby_subheadline,
      clean_stage: stagePayload.clean_stage,
      updated_at: now,
    });
    appendAudit({
      action: "REVEAL_WINNER",
      entity_type: "draw_session",
      entity_label: `${participant.ticket_number} — ${participant.full_name} (${prize.name})`,
    });
  }, [
    activeSession,
    prizes,
    participants,
    supabaseMode,
    broadcastStage,
    stagePayload.version,
    stagePayload.clean_stage,
    eventSettings,
    appendAudit,
  ]);

  const confirmWinner = useCallback(async () => {
    if (!activeSession || activeSession.status !== "revealed") return;
    const prize = prizes.find((p) => p.id === activeSession.prize_id);
    const participant = participants.find((p) => p.id === activeSession.selected_participant_id);
    if (!prize || !participant) return;

    const now = new Date().toISOString();

    if (supabaseMode) {
      const supabase = createSupabaseBrowserClient();
      const { data: winnerRow, error } = await supabase.rpc("confirm_draw_winner", {
        p_draw_session_id: activeSession.id,
      });
      if (error || !winnerRow) {
        pushToast({
          title: "Gagal mengonfirmasi pemenang",
          description: error?.message,
          variant: "error",
        });
        return;
      }
      await hydrateFromSupabase();
      setActiveSession((prev) => (prev ? { ...prev, status: "confirmed", confirmed_at: now } : null));
      pushToast({
        title: "Pemenang dikonfirmasi (Tersimpan)",
        description: `Tiket ${participant.ticket_number} (${participant.full_name}) tercatat resmi.`,
        variant: "success",
      });
      return;
    }

    const record: WinnerRecord = {
      id: uid("win"),
      event_id: eventId,
      draw_session_id: activeSession.id,
      prize_id: prize.id,
      prize_name: prize.name,
      participant_id: participant.id,
      ticket_number: participant.ticket_number,
      full_name: participant.full_name,
      method: activeSession.mode,
      status: "confirmed",
      confirmed_by: currentUser.name,
      confirmed_at: now,
    };

    setWinners((prev) => [record, ...prev]);
    setParticipants((prev) =>
      prev.map((p) => (p.id === participant.id ? { ...p, has_won: true } : p))
    );
    setPrizes((prev) =>
      prev.map((p) => {
        if (p.id !== prize.id) return p;
        const drawn = p.winners_drawn + 1;
        return {
          ...p,
          winners_drawn: drawn,
          status: drawn >= p.winner_quota ? "completed" : p.status,
        };
      })
    );
    setActiveSession((prev) => (prev ? { ...prev, status: "confirmed", confirmed_at: now } : null));

    broadcastStage({
      version: stagePayload.version + 1,
      event_code: eventSettings.event_code,
      state: "winner_confirmed",
      prize_name: prize.name,
      prize_description: prize.description,
      prize_image_url: prize.image_url,
      ticket_number: participant.ticket_number,
      winner_name: participant.full_name,
      method_label: activeSession.mode === "predetermined" ? "ADMIN-SELECTED" : "RANDOM",
      standby_headline: eventSettings.standby_headline,
      standby_subheadline: eventSettings.standby_subheadline,
      clean_stage: stagePayload.clean_stage,
      updated_at: now,
    });

    appendAudit({
      action: "CONFIRM_WINNER",
      entity_type: "winner",
      entity_label: `${participant.ticket_number} — ${participant.full_name} (${prize.name} · ${
        activeSession.mode === "predetermined" ? "ADMIN-SELECTED" : "RANDOM"
      })`,
    });

    pushToast({
      title: "Pemenang dikonfirmasi",
      description: `Tiket ${participant.ticket_number} (${participant.full_name}) tercatat resmi.`,
      variant: "success",
    });
  }, [
    activeSession,
    prizes,
    participants,
    supabaseMode,
    hydrateFromSupabase,
    eventId,
    currentUser.name,
    broadcastStage,
    stagePayload.version,
    stagePayload.clean_stage,
    eventSettings,
    appendAudit,
    pushToast,
  ]);

  const cancelDraw = useCallback(
    (reason: string) => {
      if (!activeSession || activeSession.status === "confirmed") return;
      const prize = prizes.find((p) => p.id === activeSession.prize_id);
      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("draw_sessions")
          .update({ status: "cancelled", metadata: { cancel_reason: reason.trim() } })
          .eq("id", activeSession.id)
          .then(() => {});
      }
      appendAudit({
        action: "CANCEL_DRAW",
        entity_type: "draw_session",
        entity_label: prize?.name || activeSession.prize_id,
        reason: reason.trim(),
      });
      setActiveSession(null);
      broadcastStage({
        version: stagePayload.version + 1,
        event_code: eventSettings.event_code,
        state: "standby",
        prize_name: prize?.name || "",
        standby_headline: eventSettings.standby_headline,
        standby_subheadline: eventSettings.standby_subheadline,
        clean_stage: stagePayload.clean_stage,
        updated_at: new Date().toISOString(),
      });
      pushToast({
        title: "Sesi undian dibatalkan",
        description: `Alasan tercatat di audit log: ${reason}`,
        variant: "warning",
      });
    },
    [activeSession, prizes, supabaseMode, appendAudit, broadcastStage, stagePayload.version, stagePayload.clean_stage, eventSettings, pushToast]
  );

  const returnStageToStandby = useCallback(() => {
    setActiveSession(null);
    broadcastStage({
      version: stagePayload.version + 1,
      event_code: eventSettings.event_code,
      state: "standby",
      prize_name: "",
      standby_headline: eventSettings.standby_headline,
      standby_subheadline: eventSettings.standby_subheadline,
      clean_stage: stagePayload.clean_stage,
      updated_at: new Date().toISOString(),
    });
    pushToast({ title: "Layar Panggung kembali ke Standby", variant: "info" });
  }, [broadcastStage, stagePayload.version, stagePayload.clean_stage, eventSettings, pushToast]);

  const reverseWinner = useCallback(
    (winnerId: string, reason: string) => {
      const target = winners.find((w) => w.id === winnerId);
      if (!target || target.status === "reversed") return;

      if (supabaseMode) {
        const supabase = createSupabaseBrowserClient();
        supabase
          .from("winners")
          .update({ status: "reversed", reversal_reason: reason.trim() })
          .eq("id", winnerId)
          .then(() => {});
        supabase
          .from("prizes")
          .update({ status: "active" })
          .eq("id", target.prize_id)
          .then(() => {});
      }

      setWinners((prev) =>
        prev.map((w) =>
          w.id === winnerId ? { ...w, status: "reversed", reversal_reason: reason.trim() } : w
        )
      );
      setParticipants((prev) =>
        prev.map((p) => (p.id === target.participant_id ? { ...p, has_won: false } : p))
      );
      setPrizes((prev) =>
        prev.map((p) => {
          if (p.id !== target.prize_id) return p;
          const nextDrawn = Math.max(0, p.winners_drawn - 1);
          return {
            ...p,
            winners_drawn: nextDrawn,
            status: p.status === "completed" && nextDrawn < p.winner_quota ? "active" : p.status,
          };
        })
      );
      appendAudit({
        action: "REVERSE_WINNER",
        entity_type: "winner",
        entity_label: `${target.ticket_number} — ${target.full_name} (${target.prize_name})`,
        reason: reason.trim(),
      });
      pushToast({
        title: "Pemenang dibatalkan (Audited Reversal)",
        description: `Tiket ${target.ticket_number} dikembalikan ke pool kandidat.`,
        variant: "warning",
      });
    },
    [winners, supabaseMode, appendAudit, pushToast]
  );

  const updateEventSettings = useCallback(
    (patch: Partial<EventSettings>) => {
      setEventSettings((prev) => {
        const next = { ...prev, ...patch };
        if (supabaseMode) {
          const supabase = createSupabaseBrowserClient();
          supabase
            .from("events")
            .update({
              name: next.name,
              event_code: next.event_code,
              settings: {
                no_repeat_winners: next.no_repeat_winners,
                clean_stage_default: next.clean_stage_default,
                standby_headline: next.standby_headline,
                standby_subheadline: next.standby_subheadline,
                enable_stage_audio: next.enable_stage_audio,
              },
            })
            .eq("id", eventId)
            .then(() => {});
        }
        updateStagePayload({
          event_code: next.event_code,
          standby_headline: next.standby_headline,
          standby_subheadline: next.standby_subheadline,
          clean_stage: next.clean_stage_default,
        });
        return next;
      });
      appendAudit({
        action: "UPDATE_SETTINGS",
        entity_type: "settings",
        entity_label: "Pengaturan acara diperbarui",
      });
      pushToast({ title: "Pengaturan disimpan", variant: "success" });
    },
    [supabaseMode, eventId, appendAudit, pushToast, updateStagePayload]
  );

  const toggleOperatorStatus = useCallback(
    (id: string) => {
      setOperators((prev) =>
        prev.map((op) => {
          if (op.id !== id) return op;
          const nextActive = op.status !== "active";
          if (supabaseMode) {
            const supabase = createSupabaseBrowserClient();
            supabase
              .from("operator_profiles")
              .update({ is_active: nextActive })
              .eq("user_id", id)
              .then(() => {});
          }
          return { ...op, status: nextActive ? "active" : "inactive" };
        })
      );
      pushToast({ title: "Status operator diperbarui", variant: "info" });
    },
    [supabaseMode, pushToast]
  );

  const addOperator = useCallback(
    (input: { name: string; email: string; role: UserRole }) => {
      const created: OperatorAccount = {
        id: uid("op"),
        name: input.name.trim(),
        email: input.email.trim(),
        role: input.role,
        status: "active",
        last_active: "Baru ditambahkan",
      };
      setOperators((prev) => [...prev, created]);
      appendAudit({
        action: "ADD_OPERATOR",
        entity_type: "settings",
        entity_label: `${created.name} (${created.role})`,
      });
      pushToast({
        title: "Operator ditambahkan",
        description: `${created.name} sebagai ${created.role.toUpperCase()}`,
        variant: "success",
      });
    },
    [appendAudit, pushToast]
  );

  const resetEventData = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (supabaseMode) {
      const supabase = createSupabaseBrowserClient();
      // Delete in FK-safe order: winners -> draw_sessions -> participants -> prizes -> audit_logs
      const wDel = await supabase.from("winners").delete().eq("event_id", eventId);
      if (wDel.error) return { ok: false, error: wDel.error.message };
      const sDel = await supabase.from("draw_sessions").delete().eq("event_id", eventId);
      if (sDel.error) return { ok: false, error: sDel.error.message };
      const pDel = await supabase.from("participants").delete().eq("event_id", eventId);
      if (pDel.error) return { ok: false, error: pDel.error.message };
      const przDel = await supabase.from("prizes").delete().eq("event_id", eventId);
      if (przDel.error) return { ok: false, error: przDel.error.message };
      const logDel = await supabase.from("audit_logs").delete().eq("event_id", eventId);
      if (logDel.error) return { ok: false, error: logDel.error.message };
    }

    setWinners([]);
    setActiveSession(null);
    setParticipants([]);
    setPrizes([]);
    setAuditLogs([]);

    broadcastStage({
      version: stagePayload.version + 1,
      event_code: eventSettings.event_code,
      state: "standby",
      prize_name: "",
      standby_headline: eventSettings.standby_headline,
      standby_subheadline: eventSettings.standby_subheadline,
      clean_stage: eventSettings.clean_stage_default,
      updated_at: new Date().toISOString(),
    });

    pushToast({
      title: "Semua data acara direset ke nol",
      description: "Peserta, hadiah, pemenang, dan audit log telah dikosongkan.",
      variant: "warning",
    });
    return { ok: true };
  }, [supabaseMode, eventId, broadcastStage, stagePayload.version, eventSettings, pushToast]);

  const value = useMemo<PrototypeStoreValue>(
    () => ({
      supabaseMode,
      currentUser,
      setMockRole,
      eventSettings,
      participants,
      prizes,
      winners,
      auditLogs,
      operators,
      activeSession,
      stagePayload,
      realtimeConnected,
      setRealtimeConnected,
      toasts,
      pushToast,
      dismissToast,
      addParticipant,
      updateParticipant,
      deleteParticipant,
      importParticipants,
      addPrize,
      updatePrize,
      archivePrize,
      deletePrize,
      movePrizeOrder,
      getEligibleParticipants,
      prepareDraw,
      startSpin,
      revealWinner,
      confirmWinner,
      cancelDraw,
      returnStageToStandby,
      updateStagePayload,
      reverseWinner,
      updateEventSettings,
      toggleOperatorStatus,
      addOperator,
      resetEventData,
    }),
    [
      supabaseMode,
      currentUser,
      setMockRole,
      eventSettings,
      participants,
      prizes,
      winners,
      auditLogs,
      operators,
      activeSession,
      stagePayload,
      realtimeConnected,
      toasts,
      pushToast,
      dismissToast,
      addParticipant,
      updateParticipant,
      deleteParticipant,
      importParticipants,
      addPrize,
      updatePrize,
      archivePrize,
      deletePrize,
      movePrizeOrder,
      getEligibleParticipants,
      prepareDraw,
      startSpin,
      revealWinner,
      confirmWinner,
      cancelDraw,
      returnStageToStandby,
      updateStagePayload,
      reverseWinner,
      updateEventSettings,
      toggleOperatorStatus,
      addOperator,
      resetEventData,
    ]
  );

  return (
    <PrototypeStoreContext.Provider value={value}>
      {children}
    </PrototypeStoreContext.Provider>
  );
}

export function usePrototypeStore() {
  const ctx = useContext(PrototypeStoreContext);
  if (!ctx) {
    throw new Error("usePrototypeStore must be used inside PrototypeStoreProvider");
  }
  return ctx;
}

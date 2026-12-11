export type UserRole = "admin" | "operator";

export type DrawMode = "random" | "predetermined";

export type DrawSessionStatus =
  | "prepared"
  | "spinning"
  | "revealed"
  | "confirmed"
  | "cancelled";

export type PrizeStatus = "active" | "completed" | "inactive";

export type StageDisplayState =
  | "standby"
  | "prize_intro"
  | "spinning"
  | "winner_revealed"
  | "winner_confirmed"
  | "connection_lost";

export interface EventSettings {
  id: string;
  name: string; // Internal only — never shown on Stage Display
  event_code: string;
  status: "active" | "draft" | "archived";
  no_repeat_winners: boolean;
  clean_stage_default: boolean;
  standby_headline: string;
  standby_subheadline: string;
  enable_stage_audio: boolean;
}

export interface Participant {
  id: string;
  event_id: string;
  ticket_number: string;
  full_name: string;
  department?: string; // Private metadata — never exposed on Stage Display
  email?: string; // Private metadata — never exposed on Stage Display
  phone?: string; // Private metadata — never exposed on Stage Display
  has_won: boolean;
  created_at: string;
}

export interface Prize {
  id: string;
  event_id: string;
  name: string;
  description?: string;
  image_url?: string;
  winner_quota: number;
  winners_drawn: number;
  display_order: number;
  status: PrizeStatus;
  created_at: string;
}

export interface DrawSession {
  id: string;
  event_id: string;
  prize_id: string;
  mode: DrawMode;
  status: DrawSessionStatus;
  quantity: number;
  selected_participant_id: string | null;
  eligible_count: number;
  operator_name: string;
  prepared_at: string;
  revealed_at?: string;
  confirmed_at?: string;
  cancel_reason?: string;
}

export interface WinnerRecord {
  id: string;
  event_id: string;
  draw_session_id: string;
  prize_id: string;
  prize_name: string;
  participant_id: string;
  ticket_number: string;
  full_name: string;
  method: DrawMode;
  status: "confirmed" | "reversed";
  confirmed_by: string;
  confirmed_at: string;
  reversal_reason?: string;
}

export interface AuditLog {
  id: string;
  event_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  entity_type: "participant" | "prize" | "draw_session" | "winner" | "settings";
  entity_label: string;
  reason?: string;
  created_at: string;
}

export interface OperatorAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: "active" | "inactive";
  last_active: string;
}

/**
 * Public-safe Stage payload contract.
 * Never includes email, phone, department, internal notes, tokens, or private metadata.
 */
export interface StagePublicPayload {
  version: number;
  event_code: string;
  state: StageDisplayState;
  prize_name: string;
  prize_description?: string;
  prize_image_url?: string;
  ticket_number?: string;
  winner_name?: string;
  method_label?: "RANDOM" | "ADMIN-SELECTED";
  standby_headline: string;
  standby_subheadline: string;
  clean_stage: boolean;
  updated_at: string;
}

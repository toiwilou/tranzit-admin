/**
 * Modèles de données de l'admin.
 * Ils décrivent à la fois les JSON de public/data/ et le contrat attendu de l'API.
 * Dates : chaînes ISO 8601 en UTC. Montants : euros (nombre décimal).
 */

// ------------------------------------------------------------------ auth
export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'readonly';
export type Role = 'user' | AdminRole;
export const ADMIN_ROLES: Role[] = ['super_admin', 'admin', 'moderator', 'readonly'];

/** Le schéma SQL stocke « ROLE_ADMIN » ; l'admin travaille avec « admin ». Accepte les deux formats. */
export function normalizeRole(role: string): Role {
  return role.toLowerCase().replace(/^role_/, '') as Role;
}

export interface AdminUser {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string | null;
  picture: string | null;
  role: Role;
  created_at: string;
}

export interface AuthTokens {
  token_type: 'Bearer';
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
}

export interface AuthResult {
  user: AdminUser;
  tokens: AuthTokens;
}

// ------------------------------------------------------------------ commun
/** Référence courte vers un membre, utilisée partout. */
export interface UserRef {
  id: number;
  name: string;
  rating_avg: number | null;
}

export type Counts = Record<string, number>;

// ------------------------------------------------------------------ tableau de bord
export interface Kpi {
  value: number;
  delta_pct?: number;
  delta?: number;
}

export interface Dashboard {
  period: string;
  kpis: {
    active_users: Kpi;
    listings: Kpi & { shipments: number; trips: number };
    deliveries_completed: Kpi & { success_rate: number };
    disputes_open: Kpi & { avg_resolution_hours: number };
  };
  daily: { date: string; completed: number; disputed: number }[];
  queue: { disputes: number; disputes_oldest_at: string; reports: number; late_deliveries: number; accounts_to_review: number };
  activity: { type: string; text: string; ref: string; at: string }[];
  top_routes: { from: string; to: string; count: number }[];
}

export interface Badges {
  disputes: number;
  reports: number;
}

// ------------------------------------------------------------------ membres
export type UserStatus = 'active' | 'unverified' | 'suspended' | 'banned';

export interface UserRow {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string | null;
  picture: string | null;
  role: Role;
  status: UserStatus;
  email_verified: boolean;
  phone_verified: boolean;
  rating_avg: number | null;
  rating_count: number;
  deliveries_count: number;
  city: string;
  created_at: string;
}

export interface UserDetail extends UserRow {
  stats: { rating_avg: number | null; rating_count: number; deliveries: number; listings: number; disputes: number };
  suspension: { until: string | null; reason: string; by: string; created_at: string } | null;
  verifications: { email: boolean; phone: boolean; identity: 'verified' | 'pending' | 'none'; reports_received: number };
  sessions: { id: number; device: string; location: string; ip: string; last_used_at: string }[];
  deliveries: {
    id: number;
    route: string;
    date: string;
    role: 'carrier' | 'sender';
    counterpart: UserRef;
    price: number;
    status: DeliveryStatus;
  }[];
  notes: UserNote[];
}

export interface UserNote {
  id: number;
  author: string;
  body: string;
  created_at: string;
}

// ------------------------------------------------------------------ trajets
export type TripStatus = 'published' | 'full' | 'in_progress' | 'cancelled' | 'flagged';

export interface TripSchedule {
  id: number;
  /** 1 = lundi … 7 = dimanche (ISO-8601) */
  weekdays: number[];
  time: string;
  ends_on: string | null;
  generated_until: string;
  next: { date: string; booked: number; offers_count: number }[];
}

export interface Trip {
  id: number;
  departure_city: string;
  arrival_city: string;
  departure_at: string;
  carrier: UserRef;
  vehicle: string;
  capacity: number;
  booked: number;
  offers_count: number;
  status: TripStatus;
  kind: 'one_off' | 'recurring';
  schedule: TripSchedule | null;
}

// ------------------------------------------------------------------ colis
export type ParcelStatus = 'published' | 'negotiating' | 'booked' | 'in_transit' | 'delivered';

export interface Parcel {
  id: number;
  title: string;
  departure_city: string;
  arrival_city: string;
  size: 'small' | 'medium' | 'large';
  weight_kg: number;
  sender: UserRef;
  budget: number;
  agreed_price: number | null;
  status: ParcelStatus;
  flags: ('fragile' | 'late')[];
  deliver_before: string;
  created_at: string;
}

// ------------------------------------------------------------------ offres
export type OfferStatus = 'pending' | 'countered' | 'accepted' | 'rejected' | 'expired';
export type Side = 'sender' | 'carrier';

export interface Offer {
  id: number;
  shipment: { id: number; title: string };
  trip_id: number;
  route: string;
  sender: UserRef;
  carrier: UserRef;
  price: number;
  status: OfferStatus;
  last_proposed_by: Side;
  expires_at: string | null;
  history: { by: Side; action: 'budget' | 'propose' | 'counter' | 'accept' | 'reject'; price: number; at: string }[];
}

export interface OfferStats {
  open: number;
  acceptance_rate: number;
  avg_gap_pct: number;
  avg_rounds: number;
}

// ------------------------------------------------------------------ livraisons
export type DeliveryStatus = 'awaiting_pickup' | 'in_transit' | 'late' | 'delivered' | 'disputed';

export interface Delivery {
  id: number;
  shipment: { id: number; title: string };
  route: string;
  sender: UserRef;
  carrier: UserRef;
  /** 1 offre acceptée · 2 récupéré · 3 remis · 4 avis échangés */
  step: 1 | 2 | 3 | 4;
  due_at: string;
  amount: number;
  status: DeliveryStatus;
}

// ------------------------------------------------------------------ litiges
export type DisputeStatus = 'open' | 'in_review' | 'resolved';
export type DisputeOutcome = 'sender' | 'shared' | 'carrier' | 'dismissed';
export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'dark';

export interface Dispute {
  id: number;
  title: string;
  priority: 'high' | 'normal';
  status: DisputeStatus;
  opened_at: string;
  opened_by: Side;
  delivery: { id: number; title: string; route: string; amount: number };
  assignee: { id: number; name: string } | null;
  parties: { role: Side; user: UserRef & { initials: string }; meta: string; claim: string }[];
  attachments: { id: number; label: string; url: string | null }[];
  events: { at: string; text: string; tone: Tone }[];
  resolution: {
    outcome: DisputeOutcome;
    refund_amount: number;
    message: string;
    resolved_by: string;
    resolved_at: string;
  } | null;
}

export interface DisputeDecision {
  outcome: DisputeOutcome;
  refund_amount: number;
  message: string;
  warn_carrier: boolean;
}

// ------------------------------------------------------------------ modération
export type ReportType = 'message' | 'listing' | 'review' | 'profile';

export interface Report {
  id: number;
  type: ReportType;
  reason: string;
  excerpt: string;
  count: number;
  created_at: string;
  target_ref: string;
  reporters: string;
  author: { id: number; name: string; rating_avg: number | null; reports_30d: number; warnings: number; repeat: boolean };
  context: { author: string; at: string; body: string; flagged: boolean }[];
}

export type ReportAction = 'dismiss' | 'hide' | 'hide-and-suspend';

// ------------------------------------------------------------------ paramètres
export interface PlatformRule {
  key: string;
  label: string;
  hint: string;
  value: number;
  unit: string;
}

export interface PlatformSettings {
  rules: PlatformRule[];
  phone_required_to_publish: boolean;
}

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  last_seen_at: string;
}

export interface AuditLog {
  id: number;
  at: string;
  actor: string;
  action: string;
  ref: string;
}

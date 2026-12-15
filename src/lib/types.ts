export type CabinClass = "economy" | "premium" | "business" | "first";

export type Region =
  | "North America"
  | "Europe"
  | "Asia"
  | "Oceania"
  | "Middle East"
  | "South America"
  | "Africa";

export type LoyaltyProgramId =
  | "aeroplan"
  | "united"
  | "virgin_atlantic"
  | "flying_blue"
  | "alaska"
  | "american"
  | "avios"
  | "lifemiles"
  | "ana"
  | "singapore";

export type CardProgramId =
  | "chase_ur"
  | "amex_mr"
  | "capital_one"
  | "citi_typ"
  | "bilt"
  | "wells_fargo";

export type DataSourceType = "live" | "cached" | "estimated";

export interface AwardAvailability {
  id: string;
  program: LoyaltyProgramId;
  origin: string;
  destination: string;
  origin_region: Region;
  destination_region: Region;
  departure_date: string; // YYYY-MM-DD
  departure_time: string; // HH:MM
  arrival_time: string; // HH:MM
  duration_minutes: number;
  cabin: CabinClass;
  points: number;
  taxes_usd: number;
  cash_price_usd: number;
  seats_available: number;
  direct: boolean;
  stops: number;
  airlines: string; // comma-separated IATA codes, e.g. "NH" or "LH,OS"
  flight_numbers: string; // e.g. "NH109"
  aircraft: string; // e.g. "Boeing 777-300ER (The Room)"
  source: DataSourceType;
  provider_id: string;
  updated_at: string;
}

export interface ExploreQueryParams {
  origin?: string;
  destination?: string;
  originRegion?: Region | "";
  destinationRegion?: Region | "";
  cabin?: CabinClass | "";
  program?: LoyaltyProgramId | "";
  cardProgram?: CardProgramId | "";
  maxPoints?: number;
  directOnly?: boolean;
  dateFrom?: string;
  dateTo?: string;
  minSeats?: number;
  sortBy?: "points" | "date" | "cpp" | "taxes" | "duration";
  sortDir?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface LiveSearchParams {
  origin: string;
  destination: string;
  dateFrom: string;
  dateTo: string;
  cabin?: CabinClass | "";
  programs?: LoyaltyProgramId[];
  directOnly?: boolean;
  includeEstimated?: boolean;
}

export interface TransferBonus {
  id: number;
  card_program: CardProgramId;
  loyalty_program: LoyaltyProgramId;
  bonus_percent: number;
  expires_at: string | null;
}

export interface TransferOption {
  cardProgram: CardProgramId;
  cardName: string;
  shortName: string;
  color: string;
  ratioFrom: number;
  ratioTo: number;
  bonusPercent: number;
  effectiveCardPoints: number;
  transferTime: string;
}

export interface AlertRule {
  id: number;
  name: string;
  origin: string;
  destination: string;
  cabin: CabinClass | "";
  program: LoyaltyProgramId | "";
  max_points: number;
  date_from: string;
  date_to: string;
  direct_only: boolean;
  min_seats: number;
  webhook_url: string;
  active: boolean;
  last_checked_at: string | null;
  last_triggered_at: string | null;
  created_at: string;
}

export interface AlertEvent {
  id: number;
  alert_id: number;
  alert_name?: string;
  award_id: string;
  summary: string;
  points: number;
  taxes_usd: number;
  program: LoyaltyProgramId;
  origin: string;
  destination: string;
  departure_date: string;
  cabin: CabinClass;
  webhook_status: string;
  created_at: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  description: string;
  program_id: string;
  mode: "public_api" | "partner_api" | "award_chart" | "custom_webhook";
  enabled: boolean;
  endpoint_url: string;
  last_sync_at: string | null;
  last_status: "idle" | "ok" | "fallback" | "error";
  last_message: string;
}

export interface UserPointBalance {
  card_program: CardProgramId;
  points: number;
}

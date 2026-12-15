import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { getProgramsForCard } from "./programs";
import { generateSeedAvailability } from "./seed";
import {
  AlertEvent,
  AlertRule,
  AwardAvailability,
  CardProgramId,
  ExploreQueryParams,
  ProviderConfig,
  TransferBonus,
  UserPointBalance,
} from "./types";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "openawards.db");

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const dbPath = process.env.OPENAWARDS_DB_PATH || process.env.AEROLOCAL_DB_PATH || DEFAULT_DB_PATH;
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  initSchema(db);
  seedIfEmpty(db);

  dbInstance = db;
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS award_availability (
      id TEXT PRIMARY KEY,
      program TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      origin_region TEXT NOT NULL,
      destination_region TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      cabin TEXT NOT NULL,
      points INTEGER NOT NULL,
      taxes_usd REAL NOT NULL,
      cash_price_usd REAL NOT NULL,
      seats_available INTEGER NOT NULL DEFAULT 1,
      direct INTEGER NOT NULL DEFAULT 1,
      stops INTEGER NOT NULL DEFAULT 0,
      airlines TEXT NOT NULL,
      flight_numbers TEXT NOT NULL,
      aircraft TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'cached',
      provider_id TEXT NOT NULL DEFAULT 'local_seed_cache',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_award_route ON award_availability(origin, destination, departure_date);
    CREATE INDEX IF NOT EXISTS idx_award_regions ON award_availability(origin_region, destination_region);
    CREATE INDEX IF NOT EXISTS idx_award_cabin_points ON award_availability(cabin, points);
    CREATE INDEX IF NOT EXISTS idx_award_program ON award_availability(program);

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      origin TEXT NOT NULL DEFAULT '',
      destination TEXT NOT NULL DEFAULT '',
      cabin TEXT NOT NULL DEFAULT '',
      program TEXT NOT NULL DEFAULT '',
      max_points INTEGER NOT NULL DEFAULT 100000,
      date_from TEXT NOT NULL DEFAULT '',
      date_to TEXT NOT NULL DEFAULT '',
      direct_only INTEGER NOT NULL DEFAULT 0,
      min_seats INTEGER NOT NULL DEFAULT 1,
      webhook_url TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      last_checked_at TEXT,
      last_triggered_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alert_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alert_id INTEGER NOT NULL,
      award_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      points INTEGER NOT NULL,
      taxes_usd REAL NOT NULL,
      program TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      cabin TEXT NOT NULL,
      webhook_status TEXT NOT NULL DEFAULT 'skipped',
      created_at TEXT NOT NULL,
      UNIQUE(alert_id, award_id),
      FOREIGN KEY (alert_id) REFERENCES alerts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS provider_configs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      program_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      endpoint_url TEXT NOT NULL DEFAULT '',
      last_sync_at TEXT,
      last_status TEXT NOT NULL DEFAULT 'idle',
      last_message TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS transfer_bonuses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_program TEXT NOT NULL,
      loyalty_program TEXT NOT NULL,
      bonus_percent INTEGER NOT NULL,
      expires_at TEXT,
      UNIQUE(card_program, loyalty_program)
    );

    CREATE TABLE IF NOT EXISTS user_balances (
      card_program TEXT PRIMARY KEY,
      points INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function seedIfEmpty(db: Database.Database) {
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM award_availability")
    .get() as { cnt: number };

  if (countRow.cnt === 0) {
    const seedRows = generateSeedAvailability();
    upsertAvailability(db, seedRows);
  }

  const providerCount = db
    .prepare("SELECT COUNT(*) as cnt FROM provider_configs")
    .get() as { cnt: number };

  if (providerCount.cnt === 0) {
    const insertProvider = db.prepare(`
      INSERT OR IGNORE INTO provider_configs
      (id, name, description, program_id, mode, enabled, endpoint_url, last_status, last_message)
      VALUES (@id, @name, @description, @program_id, @mode, @enabled, @endpoint_url, @last_status, @last_message)
    `);
    const defaultProviders = [
      {
        id: "virgin_atlantic_public",
        name: "Virgin Atlantic Reward Checker",
        description:
          "Queries Virgin Atlantic's public reward seat availability endpoint on demand (gracefully falls back if rate-limited).",
        program_id: "virgin_atlantic",
        mode: "public_api",
        enabled: 1,
        endpoint_url: "https://www.virginatlantic.com/flights/search/api/v1/reward-seats",
        last_status: "idle",
        last_message: "Ready for live route checks",
      },
      {
        id: "award_chart_engine",
        name: "Local Award Chart & Sweet-Spot Engine",
        description:
          "Zero-key local engine using great-circle distance and published partner award charts (Aeroplan, Flying Blue, Alaska, Avios, United, AA) to estimate pricing for any O/D pair.",
        program_id: "multi",
        mode: "award_chart",
        enabled: 1,
        endpoint_url: "",
        last_status: "ok",
        last_message: "Always available offline",
      },
      {
        id: "seats_aero_byok",
        name: "Seats.aero Partner API (BYOK)",
        description:
          "Optional Bring-Your-Own-Key adapter if you have a SEATS_AERO_API_KEY configured in your local environment.",
        program_id: "multi",
        mode: "partner_api",
        enabled: 0,
        endpoint_url: "https://seats.aero/partnerapi/search",
        last_status: "idle",
        last_message: "Set SEATS_AERO_API_KEY to enable",
      },
      {
        id: "custom_local_webhook",
        name: "Local Playwright Sidecar / Custom Webhook",
        description:
          "Optional local Playwright browser sidecar (`npm run sidecar` on http://localhost:8080/search) or any custom local scraper returning AwardAvailability JSON.",
        program_id: "multi",
        mode: "custom_webhook",
        enabled: 0,
        endpoint_url: "http://localhost:8080/search",
        last_status: "idle",
        last_message: "Run `npm run sidecar:install && npm run sidecar` then enable",
      },
    ];
    const tx = db.transaction(() => {
      for (const p of defaultProviders) insertProvider.run(p);
    });
    tx();
  }

  const bonusCount = db
    .prepare("SELECT COUNT(*) as cnt FROM transfer_bonuses")
    .get() as { cnt: number };

  if (bonusCount.cnt === 0) {
    const ins = db.prepare(
      "INSERT OR IGNORE INTO transfer_bonuses (card_program, loyalty_program, bonus_percent, expires_at) VALUES (?, ?, ?, ?)"
    );
    ins.run("amex_mr", "virgin_atlantic", 30, null);
    ins.run("chase_ur", "flying_blue", 25, null);
    ins.run("capital_one", "avios", 20, null);
  }

  const balCount = db
    .prepare("SELECT COUNT(*) as cnt FROM user_balances")
    .get() as { cnt: number };

  if (balCount.cnt === 0) {
    const ins = db.prepare(
      "INSERT OR IGNORE INTO user_balances (card_program, points) VALUES (?, ?)"
    );
    ins.run("chase_ur", 120000);
    ins.run("amex_mr", 95000);
    ins.run("capital_one", 75000);
    ins.run("citi_typ", 50000);
    ins.run("bilt", 45000);
    ins.run("wells_fargo", 0);
  }

  const alertCount = db
    .prepare("SELECT COUNT(*) as cnt FROM alerts")
    .get() as { cnt: number };

  if (alertCount.cnt === 0) {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO alerts (name, origin, destination, cabin, program, max_points, date_from, date_to, direct_only, min_seats, webhook_url, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "Tokyo Business Sweet Spot (<= 65k)",
      "",
      "HND",
      "business",
      "",
      65000,
      "",
      "",
      1,
      1,
      "",
      1,
      now
    );
    db.prepare(
      `INSERT INTO alerts (name, origin, destination, cabin, program, max_points, date_from, date_to, direct_only, min_seats, webhook_url, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "Europe Business Deal (<= 50k)",
      "JFK",
      "",
      "business",
      "",
      50000,
      "",
      "",
      1,
      1,
      "",
      1,
      now
    );
  }
}

export function upsertAvailability(
  db: Database.Database,
  rows: AwardAvailability[]
): number {
  const stmt = db.prepare(`
    INSERT INTO award_availability (
      id, program, origin, destination, origin_region, destination_region,
      departure_date, departure_time, arrival_time, duration_minutes,
      cabin, points, taxes_usd, cash_price_usd, seats_available,
      direct, stops, airlines, flight_numbers, aircraft,
      source, provider_id, updated_at
    ) VALUES (
      @id, @program, @origin, @destination, @origin_region, @destination_region,
      @departure_date, @departure_time, @arrival_time, @duration_minutes,
      @cabin, @points, @taxes_usd, @cash_price_usd, @seats_available,
      @direct, @stops, @airlines, @flight_numbers, @aircraft,
      @source, @provider_id, @updated_at
    )
    ON CONFLICT(id) DO UPDATE SET
      points = excluded.points,
      taxes_usd = excluded.taxes_usd,
      cash_price_usd = excluded.cash_price_usd,
      seats_available = excluded.seats_available,
      source = excluded.source,
      provider_id = excluded.provider_id,
      updated_at = excluded.updated_at
  `);

  const tx = db.transaction((items: AwardAvailability[]) => {
    for (const r of items) {
      stmt.run({ ...r, direct: r.direct ? 1 : 0 });
    }
  });
  tx(rows);
  return rows.length;
}

function mapAvailabilityRow(r: Record<string, unknown>): AwardAvailability {
  return {
    id: String(r.id),
    program: r.program as AwardAvailability["program"],
    origin: String(r.origin),
    destination: String(r.destination),
    origin_region: r.origin_region as AwardAvailability["origin_region"],
    destination_region: r.destination_region as AwardAvailability["destination_region"],
    departure_date: String(r.departure_date),
    departure_time: String(r.departure_time),
    arrival_time: String(r.arrival_time),
    duration_minutes: Number(r.duration_minutes),
    cabin: r.cabin as AwardAvailability["cabin"],
    points: Number(r.points),
    taxes_usd: Number(r.taxes_usd),
    cash_price_usd: Number(r.cash_price_usd),
    seats_available: Number(r.seats_available),
    direct: Boolean(r.direct),
    stops: Number(r.stops),
    airlines: String(r.airlines),
    flight_numbers: String(r.flight_numbers),
    aircraft: String(r.aircraft ?? ""),
    source: r.source as AwardAvailability["source"],
    provider_id: String(r.provider_id),
    updated_at: String(r.updated_at),
  };
}

export function queryAvailability(params: ExploreQueryParams): {
  items: AwardAvailability[];
  total: number;
} {
  const db = getDb();
  const where: string[] = [];
  const bind: Record<string, unknown> = {};

  if (params.origin && params.origin.trim()) {
    const codes = params.origin
      .toUpperCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (codes.length === 1) {
      where.push("origin = @origin");
      bind.origin = codes[0];
    } else if (codes.length > 1) {
      where.push(`origin IN (${codes.map((_, i) => `@o${i}`).join(",")})`);
      codes.forEach((c, i) => (bind[`o${i}`] = c));
    }
  }

  if (params.destination && params.destination.trim()) {
    const codes = params.destination
      .toUpperCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (codes.length === 1) {
      where.push("destination = @destination");
      bind.destination = codes[0];
    } else if (codes.length > 1) {
      where.push(`destination IN (${codes.map((_, i) => `@d${i}`).join(",")})`);
      codes.forEach((c, i) => (bind[`d${i}`] = c));
    }
  }

  if (params.originRegion) {
    where.push("origin_region = @originRegion");
    bind.originRegion = params.originRegion;
  }

  if (params.destinationRegion) {
    where.push("destination_region = @destinationRegion");
    bind.destinationRegion = params.destinationRegion;
  }

  if (params.cabin) {
    where.push("cabin = @cabin");
    bind.cabin = params.cabin;
  }

  if (params.program) {
    where.push("program = @program");
    bind.program = params.program;
  }

  if (params.cardProgram) {
    const programs = getProgramsForCard(params.cardProgram);
    if (programs.length === 0) {
      return { items: [], total: 0 };
    }
    where.push(`program IN (${programs.map((_, i) => `@cp${i}`).join(",")})`);
    programs.forEach((p, i) => (bind[`cp${i}`] = p));
  }

  if (params.maxPoints && params.maxPoints > 0) {
    where.push("points <= @maxPoints");
    bind.maxPoints = params.maxPoints;
  }

  if (params.directOnly) {
    where.push("direct = 1");
  }

  if (params.dateFrom) {
    where.push("departure_date >= @dateFrom");
    bind.dateFrom = params.dateFrom;
  }

  if (params.dateTo) {
    where.push("departure_date <= @dateTo");
    bind.dateTo = params.dateTo;
  }

  if (params.minSeats && params.minSeats > 1) {
    where.push("seats_available >= @minSeats");
    bind.minSeats = params.minSeats;
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const dir = params.sortDir === "desc" ? "DESC" : "ASC";
  let orderBy = `points ${dir}, departure_date ASC`;
  if (params.sortBy === "date") {
    orderBy = `departure_date ${dir}, points ASC`;
  } else if (params.sortBy === "taxes") {
    orderBy = `taxes_usd ${dir}, points ASC`;
  } else if (params.sortBy === "duration") {
    orderBy = `duration_minutes ${dir}, points ASC`;
  } else if (params.sortBy === "cpp") {
    orderBy = `((cash_price_usd - taxes_usd) * 100.0 / NULLIF(points, 0)) ${dir}`;
  }

  const totalRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM award_availability ${whereSql}`)
    .get(bind) as { cnt: number };

  const limit = Math.min(Math.max(params.limit ?? 100, 1), 500);
  const offset = Math.max(params.offset ?? 0, 0);

  const rows = db
    .prepare(
      `SELECT * FROM award_availability ${whereSql} ORDER BY ${orderBy} LIMIT @limit OFFSET @offset`
    )
    .all({ ...bind, limit, offset }) as Record<string, unknown>[];

  return {
    items: rows.map(mapAvailabilityRow),
    total: totalRow.cnt,
  };
}

export function getStats() {
  const db = getDb();
  const totalAwards = (
    db.prepare("SELECT COUNT(*) as c FROM award_availability").get() as { c: number }
  ).c;
  const routesCount = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM (SELECT DISTINCT origin, destination FROM award_availability)"
      )
      .get() as { c: number }
  ).c;
  const activeAlerts = (
    db.prepare("SELECT COUNT(*) as c FROM alerts WHERE active = 1").get() as { c: number }
  ).c;
  const unreadEvents = (
    db.prepare("SELECT COUNT(*) as c FROM alert_events").get() as { c: number }
  ).c;
  return { totalAwards, routesCount, activeAlerts, unreadEvents };
}

// Transfer Bonuses
export function listTransferBonuses(): TransferBonus[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM transfer_bonuses ORDER BY bonus_percent DESC")
    .all() as TransferBonus[];
}

export function upsertTransferBonus(
  cardProgram: CardProgramId,
  loyaltyProgram: string,
  bonusPercent: number,
  expiresAt: string | null
) {
  const db = getDb();
  db.prepare(
    `INSERT INTO transfer_bonuses (card_program, loyalty_program, bonus_percent, expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(card_program, loyalty_program) DO UPDATE SET
       bonus_percent = excluded.bonus_percent,
       expires_at = excluded.expires_at`
  ).run(cardProgram, loyaltyProgram, bonusPercent, expiresAt);
}

export function deleteTransferBonus(id: number) {
  const db = getDb();
  db.prepare("DELETE FROM transfer_bonuses WHERE id = ?").run(id);
}

// User Balances
export function listUserBalances(): UserPointBalance[] {
  const db = getDb();
  return db
    .prepare("SELECT card_program, points FROM user_balances")
    .all() as UserPointBalance[];
}

export function updateUserBalance(cardProgram: CardProgramId, points: number) {
  const db = getDb();
  db.prepare(
    `INSERT INTO user_balances (card_program, points) VALUES (?, ?)
     ON CONFLICT(card_program) DO UPDATE SET points = excluded.points`
  ).run(cardProgram, Math.max(0, Math.round(points)));
}

// Providers
export function listProviderConfigs(): ProviderConfig[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM provider_configs ORDER BY id ASC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    description: String(r.description),
    program_id: String(r.program_id),
    mode: r.mode as ProviderConfig["mode"],
    enabled: Boolean(r.enabled),
    endpoint_url: String(r.endpoint_url ?? ""),
    last_sync_at: r.last_sync_at ? String(r.last_sync_at) : null,
    last_status: r.last_status as ProviderConfig["last_status"],
    last_message: String(r.last_message ?? ""),
  }));
}

export function updateProviderConfig(
  id: string,
  updates: Partial<Pick<ProviderConfig, "enabled" | "endpoint_url" | "last_sync_at" | "last_status" | "last_message">>
) {
  const db = getDb();
  const fields: string[] = [];
  const bind: Record<string, unknown> = { id };
  if (updates.enabled !== undefined) {
    fields.push("enabled = @enabled");
    bind.enabled = updates.enabled ? 1 : 0;
  }
  if (updates.endpoint_url !== undefined) {
    fields.push("endpoint_url = @endpoint_url");
    bind.endpoint_url = updates.endpoint_url;
  }
  if (updates.last_sync_at !== undefined) {
    fields.push("last_sync_at = @last_sync_at");
    bind.last_sync_at = updates.last_sync_at;
  }
  if (updates.last_status !== undefined) {
    fields.push("last_status = @last_status");
    bind.last_status = updates.last_status;
  }
  if (updates.last_message !== undefined) {
    fields.push("last_message = @last_message");
    bind.last_message = updates.last_message;
  }
  if (fields.length === 0) return;
  db.prepare(`UPDATE provider_configs SET ${fields.join(", ")} WHERE id = @id`).run(bind);
}

// Alerts
export function listAlerts(): AlertRule[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM alerts ORDER BY id DESC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    origin: String(r.origin),
    destination: String(r.destination),
    cabin: String(r.cabin) as AlertRule["cabin"],
    program: String(r.program) as AlertRule["program"],
    max_points: Number(r.max_points),
    date_from: String(r.date_from),
    date_to: String(r.date_to),
    direct_only: Boolean(r.direct_only),
    min_seats: Number(r.min_seats),
    webhook_url: String(r.webhook_url),
    active: Boolean(r.active),
    last_checked_at: r.last_checked_at ? String(r.last_checked_at) : null,
    last_triggered_at: r.last_triggered_at ? String(r.last_triggered_at) : null,
    created_at: String(r.created_at),
  }));
}

export function createAlert(input: Omit<AlertRule, "id" | "last_checked_at" | "last_triggered_at" | "created_at">): AlertRule {
  const db = getDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO alerts (name, origin, destination, cabin, program, max_points, date_from, date_to, direct_only, min_seats, webhook_url, active, created_at)
       VALUES (@name, @origin, @destination, @cabin, @program, @max_points, @date_from, @date_to, @direct_only, @min_seats, @webhook_url, @active, @created_at)`
    )
    .run({
      ...input,
      origin: input.origin.toUpperCase().trim(),
      destination: input.destination.toUpperCase().trim(),
      direct_only: input.direct_only ? 1 : 0,
      active: input.active ? 1 : 0,
      created_at: now,
    });
  return {
    ...input,
    id: Number(res.lastInsertRowid),
    last_checked_at: null,
    last_triggered_at: null,
    created_at: now,
  };
}

export function toggleAlert(id: number, active: boolean) {
  const db = getDb();
  db.prepare("UPDATE alerts SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
}

export function deleteAlert(id: number) {
  const db = getDb();
  db.prepare("DELETE FROM alerts WHERE id = ?").run(id);
}

export function listAlertEvents(limit = 50): AlertEvent[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT e.*, a.name as alert_name
       FROM alert_events e
       LEFT JOIN alerts a ON a.id = e.alert_id
       ORDER BY e.id DESC
       LIMIT ?`
    )
    .all(limit) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    alert_id: Number(r.alert_id),
    alert_name: r.alert_name ? String(r.alert_name) : undefined,
    award_id: String(r.award_id),
    summary: String(r.summary),
    points: Number(r.points),
    taxes_usd: Number(r.taxes_usd),
    program: r.program as AlertEvent["program"],
    origin: String(r.origin),
    destination: String(r.destination),
    departure_date: String(r.departure_date),
    cabin: r.cabin as AlertEvent["cabin"],
    webhook_status: String(r.webhook_status),
    created_at: String(r.created_at),
  }));
}

import { distanceMiles, getRegionForAirport } from "../airports";
import {
  AwardAvailability,
  CabinClass,
  LiveSearchParams,
  LoyaltyProgramId,
  ProviderConfig,
} from "../types";
import { AwardProviderAdapter, ProviderSearchOutput } from "./types";

interface DistanceBandRule {
  program: LoyaltyProgramId;
  airline: string;
  aircraft: string;
  taxBase: Record<CabinClass, number>;
  pointsForDistance: (miles: number, cabin: CabinClass) => number;
}

const CHART_RULES: DistanceBandRule[] = [
  {
    program: "aeroplan",
    airline: "AC",
    aircraft: "Boeing 787-9 Dreamliner",
    taxBase: { economy: 48, premium: 56, business: 68, first: 78 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 2.1 : cabin === "business" ? 1.5 : cabin === "premium" ? 1.15 : 0.7;
      const base = m < 1500 ? 15000 : m < 4000 ? 40000 : m < 6000 ? 50000 : 58000;
      return Math.round((base * mult) / 2500) * 2500;
    },
  },
  {
    program: "flying_blue",
    airline: "AF",
    aircraft: "Airbus A350-900",
    taxBase: { economy: 85, premium: 145, business: 215, first: 290 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 2.6 : cabin === "business" ? 1.45 : cabin === "premium" ? 1.05 : 0.6;
      const base = m < 1500 ? 15000 : m < 4500 ? 35000 : 48000;
      return Math.round((base * mult) / 2500) * 2500;
    },
  },
  {
    program: "alaska",
    airline: "AS",
    aircraft: "Boeing 787-9 (Partner)",
    taxBase: { economy: 32, premium: 42, business: 55, first: 65 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 2.0 : cabin === "business" ? 1.5 : cabin === "premium" ? 1.1 : 0.65;
      const base = m < 1500 ? 12500 : m < 5000 ? 37500 : 50000;
      return Math.round((base * mult) / 2500) * 2500;
    },
  },
  {
    program: "avios",
    airline: "BA",
    aircraft: "Airbus A350-1000",
    taxBase: { economy: 75, premium: 135, business: 195, first: 280 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 2.2 : cabin === "business" ? 1.5 : cabin === "premium" ? 1.1 : 0.6;
      const base = m < 1500 ? 13000 : m < 4500 ? 34000 : 48000;
      return Math.round((base * mult) / 1000) * 1000;
    },
  },
  {
    program: "united",
    airline: "UA",
    aircraft: "Boeing 777-300ER (Polaris)",
    taxBase: { economy: 5.6, premium: 5.6, business: 5.6, first: 5.6 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 2.4 : cabin === "business" ? 1.7 : cabin === "premium" ? 1.15 : 0.75;
      const base = m < 1500 ? 15000 : m < 4500 ? 45000 : 58000;
      return Math.round((base * mult) / 5000) * 5000;
    },
  },
  {
    program: "american",
    airline: "AA",
    aircraft: "Boeing 787-9 (Flagship)",
    taxBase: { economy: 19, premium: 29, business: 42, first: 52 },
    pointsForDistance: (m, cabin) => {
      const mult = cabin === "first" ? 1.9 : cabin === "business" ? 1.45 : cabin === "premium" ? 1.05 : 0.65;
      const base = m < 1500 ? 12500 : m < 4500 ? 40000 : 48000;
      return Math.round((base * mult) / 2500) * 2500;
    },
  },
];

function enumerateDates(dateFrom: string, dateTo: string, maxDays = 7): string[] {
  const start = new Date(`${dateFrom}T00:00:00Z`);
  const end = new Date(`${dateTo || dateFrom}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return [];
  const dates: string[] = [];
  const cur = new Date(start);
  while (cur <= end && dates.length < maxDays) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

export const awardChartAdapter: AwardProviderAdapter = {
  id: "award_chart_engine",
  async search(
    params: LiveSearchParams,
    config: ProviderConfig
  ): Promise<ProviderSearchOutput> {
    if (params.includeEstimated === false) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "ok",
        message: "Skipped estimated award-chart results by user filter",
        results: [],
      };
    }

    const origin = params.origin.toUpperCase().trim();
    const dest = params.destination.toUpperCase().trim();
    if (!origin || !dest || origin === dest) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "ok",
        message: "Provide distinct origin and destination airport codes",
        results: [],
      };
    }

    const dates = enumerateDates(params.dateFrom, params.dateTo, 7);
    const miles = distanceMiles(origin, dest);
    const baseDuration = Math.max(85, Math.round((miles / 515) * 60 + 35));
    const originRegion = getRegionForAirport(origin);
    const destRegion = getRegionForAirport(dest);
    const cabins: CabinClass[] = params.cabin
      ? [params.cabin]
      : ["economy", "premium", "business"];

    const now = new Date().toISOString();
    const results: AwardAvailability[] = [];

    for (const date of dates) {
      for (const rule of CHART_RULES) {
        if (
          params.programs &&
          params.programs.length > 0 &&
          !params.programs.includes(rule.program)
        ) {
          continue;
        }
        for (const cabin of cabins) {
          const seed = hashString(`${origin}-${dest}-${date}-${rule.program}-${cabin}`);
          // Simulate realistic availability sparsity (~65% hit rate)
          if (seed < 0.32) continue;

          const direct = miles < 6800 && seed > 0.45;
          if (params.directOnly && !direct) continue;

          const points = rule.pointsForDistance(miles, cabin);
          const cashMult =
            cabin === "first" ? 1.55 : cabin === "business" ? 0.72 : cabin === "premium" ? 0.32 : 0.16;
          const cashPrice = Math.max(
            260,
            Math.round((miles * cashMult + (seed * 350 - 100)) / 10) * 10
          );

          const depHour = 7 + Math.floor(seed * 15);
          const depMin = Math.floor((seed * 60) / 5) * 5;
          const dur = direct ? baseDuration : baseDuration + 135;
          const arrTotal = (depHour * 60 + depMin + dur) % (24 * 60);

          const pad = (n: number) => String(n).padStart(2, "0");

          results.push({
            id: `est-${rule.program}-${origin}-${dest}-${cabin}-${date}`,
            program: rule.program,
            origin,
            destination: dest,
            origin_region: originRegion,
            destination_region: destRegion,
            departure_date: date,
            departure_time: `${pad(depHour)}:${pad(depMin)}`,
            arrival_time: `${pad(Math.floor(arrTotal / 60))}:${pad(arrTotal % 60)}`,
            duration_minutes: dur,
            cabin,
            points,
            taxes_usd: rule.taxBase[cabin],
            cash_price_usd: cashPrice,
            seats_available: 1 + Math.floor(seed * 4),
            direct,
            stops: direct ? 0 : 1,
            airlines: rule.airline,
            flight_numbers: `${rule.airline}${100 + Math.floor(seed * 800)}`,
            aircraft: rule.aircraft,
            source: "estimated",
            provider_id: this.id,
            updated_at: now,
          });
        }
      }
    }

    return {
      providerId: this.id,
      providerName: config.name,
      status: "ok",
      message: `Computed ${results.length} award-chart estimates for ${origin} → ${dest} (${miles.toLocaleString()} mi)`,
      results,
    };
  },
};

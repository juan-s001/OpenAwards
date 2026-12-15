import { getRegionForAirport } from "./airports";
import { AwardAvailability, CabinClass, LoyaltyProgramId } from "./types";

interface SeedRouteTemplate {
  origin: string;
  destination: string;
  program: LoyaltyProgramId;
  cabin: CabinClass;
  basePoints: number;
  taxesUsd: number;
  cashPriceUsd: number;
  direct: boolean;
  stops: number;
  airlines: string;
  flightPrefix: string;
  aircraft: string;
  durationMinutes: number;
  depTime: string;
  arrTime: string;
}

const TEMPLATES: SeedRouteTemplate[] = [
  // Iconic Transpacific
  { origin: "JFK", destination: "HND", program: "virgin_atlantic", cabin: "business", basePoints: 52500, taxesUsd: 265, cashPriceUsd: 5400, direct: true, stops: 0, airlines: "NH", flightPrefix: "NH109", aircraft: "Boeing 777-300ER (The Room)", durationMinutes: 845, depTime: "13:25", arrTime: "16:30" },
  { origin: "JFK", destination: "HND", program: "virgin_atlantic", cabin: "first", basePoints: 85000, taxesUsd: 265, cashPriceUsd: 13800, direct: true, stops: 0, airlines: "NH", flightPrefix: "NH159", aircraft: "Boeing 777-300ER (The Suite)", durationMinutes: 840, depTime: "01:45", arrTime: "04:45" },
  { origin: "SFO", destination: "HND", program: "american", cabin: "business", basePoints: 60000, taxesUsd: 49, cashPriceUsd: 4850, direct: true, stops: 0, airlines: "JL", flightPrefix: "JL001", aircraft: "Boeing 777-300ER (Apex Suite)", durationMinutes: 675, depTime: "12:55", arrTime: "16:10" },
  { origin: "SFO", destination: "HND", program: "alaska", cabin: "business", basePoints: 75000, taxesUsd: 58, cashPriceUsd: 4850, direct: true, stops: 0, airlines: "JL", flightPrefix: "JL001", aircraft: "Boeing 777-300ER (Apex Suite)", durationMinutes: 675, depTime: "12:55", arrTime: "16:10" },
  { origin: "LAX", destination: "NRT", program: "aeroplan", cabin: "business", basePoints: 55000, taxesUsd: 78, cashPriceUsd: 4400, direct: true, stops: 0, airlines: "NH", flightPrefix: "NH005", aircraft: "Boeing 787-9 Dreamliner", durationMinutes: 705, depTime: "11:50", arrTime: "15:35" },
  { origin: "SFO", destination: "TPE", program: "aeroplan", cabin: "business", basePoints: 75000, taxesUsd: 62, cashPriceUsd: 4200, direct: true, stops: 0, airlines: "BR", flightPrefix: "BR017", aircraft: "Boeing 777-300ER (Royal Laurel)", durationMinutes: 810, depTime: "00:30", arrTime: "05:00" },
  { origin: "LAX", destination: "TPE", program: "alaska", cabin: "business", basePoints: 75000, taxesUsd: 44, cashPriceUsd: 4600, direct: true, stops: 0, airlines: "JX", flightPrefix: "JX001", aircraft: "Airbus A350-900 (STARLUX)", durationMinutes: 825, depTime: "00:50", arrTime: "05:35" },
  { origin: "SFO", destination: "SIN", program: "aeroplan", cabin: "business", basePoints: 87500, taxesUsd: 54, cashPriceUsd: 5200, direct: true, stops: 0, airlines: "SQ", flightPrefix: "SQ031", aircraft: "Airbus A350-900ULR", durationMinutes: 1015, depTime: "11:10", arrTime: "19:05" },
  { origin: "JFK", destination: "SIN", program: "singapore", cabin: "business", basePoints: 111500, taxesUsd: 5, cashPriceUsd: 5900, direct: true, stops: 0, airlines: "SQ", flightPrefix: "SQ023", aircraft: "Airbus A350-900ULR", durationMinutes: 1120, depTime: "22:30", arrTime: "05:10" },
  { origin: "SEA", destination: "ICN", program: "virgin_atlantic", cabin: "business", basePoints: 72500, taxesUsd: 48, cashPriceUsd: 3900, direct: true, stops: 0, airlines: "KE", flightPrefix: "KE042", aircraft: "Boeing 787-9 (Prestige)", durationMinutes: 715, depTime: "13:45", arrTime: "17:40" },
  { origin: "ORD", destination: "HND", program: "united", cabin: "business", basePoints: 100000, taxesUsd: 5, cashPriceUsd: 5100, direct: true, stops: 0, airlines: "UA", flightPrefix: "UA881", aircraft: "Boeing 787-10 (Polaris)", durationMinutes: 805, depTime: "12:15", arrTime: "15:40" },
  { origin: "LAX", destination: "HKG", program: "alaska", cabin: "business", basePoints: 85000, taxesUsd: 65, cashPriceUsd: 4950, direct: true, stops: 0, airlines: "CX", flightPrefix: "CX885", aircraft: "Airbus A350-1000", durationMinutes: 910, depTime: "12:40", arrTime: "18:50" },

  // Transatlantic Sweet Spots
  { origin: "JFK", destination: "CDG", program: "flying_blue", cabin: "business", basePoints: 50000, taxesUsd: 215, cashPriceUsd: 3600, direct: true, stops: 0, airlines: "AF", flightPrefix: "AF007", aircraft: "Airbus A350-900 (New Business)", durationMinutes: 440, depTime: "18:30", arrTime: "07:50" },
  { origin: "IAD", destination: "CDG", program: "flying_blue", cabin: "economy", basePoints: 20000, taxesUsd: 95, cashPriceUsd: 780, direct: true, stops: 0, airlines: "AF", flightPrefix: "AF055", aircraft: "Boeing 777-300ER", durationMinutes: 455, depTime: "17:40", arrTime: "07:15" },
  { origin: "ORD", destination: "AMS", program: "flying_blue", cabin: "business", basePoints: 50000, taxesUsd: 228, cashPriceUsd: 3450, direct: true, stops: 0, airlines: "KL", flightPrefix: "KL612", aircraft: "Boeing 787-10 (World Business)", durationMinutes: 490, depTime: "16:35", arrTime: "07:45" },
  { origin: "JFK", destination: "MAD", program: "avios", cabin: "business", basePoints: 34000, taxesUsd: 124, cashPriceUsd: 3100, direct: true, stops: 0, airlines: "IB", flightPrefix: "IB6250", aircraft: "Airbus A350-900", durationMinutes: 430, depTime: "17:00", arrTime: "06:10" },
  { origin: "BOS", destination: "MAD", program: "avios", cabin: "business", basePoints: 34000, taxesUsd: 124, cashPriceUsd: 2950, direct: true, stops: 0, airlines: "IB", flightPrefix: "IB6166", aircraft: "Airbus A330-300", durationMinutes: 415, depTime: "17:45", arrTime: "06:40" },
  { origin: "JFK", destination: "LHR", program: "virgin_atlantic", cabin: "economy", basePoints: 10000, taxesUsd: 152, cashPriceUsd: 620, direct: true, stops: 0, airlines: "VS", flightPrefix: "VS004", aircraft: "Airbus A350-1000", durationMinutes: 425, depTime: "18:30", arrTime: "06:35" },
  { origin: "JFK", destination: "LHR", program: "virgin_atlantic", cabin: "business", basePoints: 47500, taxesUsd: 590, cashPriceUsd: 3800, direct: true, stops: 0, airlines: "VS", flightPrefix: "VS046", aircraft: "Airbus A330-900neo (Upper Class)", durationMinutes: 420, depTime: "21:00", arrTime: "09:00" },
  { origin: "EWR", destination: "FRA", program: "lifemiles", cabin: "business", basePoints: 63000, taxesUsd: 42, cashPriceUsd: 3750, direct: true, stops: 0, airlines: "LH", flightPrefix: "LH403", aircraft: "Boeing 747-8", durationMinutes: 465, depTime: "18:10", arrTime: "07:55" },
  { origin: "ORD", destination: "MUC", program: "aeroplan", cabin: "first", basePoints: 100000, taxesUsd: 59, cashPriceUsd: 9800, direct: true, stops: 0, airlines: "LH", flightPrefix: "LH435", aircraft: "Airbus A340-600 (First)", durationMinutes: 515, depTime: "16:40", arrTime: "08:15" },
  { origin: "JFK", destination: "ZRH", program: "aeroplan", cabin: "business", basePoints: 60000, taxesUsd: 58, cashPriceUsd: 3900, direct: true, stops: 0, airlines: "LX", flightPrefix: "LX015", aircraft: "Airbus A330-300", durationMinutes: 475, depTime: "20:55", arrTime: "10:50" },
  { origin: "BOS", destination: "DUB", program: "alaska", cabin: "business", basePoints: 45000, taxesUsd: 46, cashPriceUsd: 2650, direct: true, stops: 0, airlines: "EI", flightPrefix: "EI136", aircraft: "Airbus A321LR", durationMinutes: 375, depTime: "19:20", arrTime: "06:35" },
  { origin: "EWR", destination: "LIS", program: "aeroplan", cabin: "business", basePoints: 60000, taxesUsd: 54, cashPriceUsd: 2800, direct: true, stops: 0, airlines: "TP", flightPrefix: "TP202", aircraft: "Airbus A321LR", durationMinutes: 410, depTime: "17:45", arrTime: "05:35" },
  { origin: "IAD", destination: "IST", program: "aeroplan", cabin: "business", basePoints: 70000, taxesUsd: 59, cashPriceUsd: 3800, direct: true, stops: 0, airlines: "TK", flightPrefix: "TK008", aircraft: "Boeing 787-9", durationMinutes: 600, depTime: "21:30", arrTime: "14:30" },
  { origin: "YYZ", destination: "FCO", program: "aeroplan", cabin: "business", basePoints: 70000, taxesUsd: 72, cashPriceUsd: 3400, direct: true, stops: 0, airlines: "AC", flightPrefix: "AC890", aircraft: "Boeing 787-9 (Signature)", durationMinutes: 520, depTime: "19:55", arrTime: "10:35" },
  { origin: "SFO", destination: "FRA", program: "united", cabin: "business", basePoints: 80000, taxesUsd: 5, cashPriceUsd: 4600, direct: true, stops: 0, airlines: "UA", flightPrefix: "UA058", aircraft: "Boeing 777-300ER (Polaris)", durationMinutes: 645, depTime: "14:15", arrTime: "10:00" },

  // Middle East (Qsuites, Etihad, Emirates)
  { origin: "JFK", destination: "DOH", program: "avios", cabin: "business", basePoints: 70000, taxesUsd: 108, cashPriceUsd: 5200, direct: true, stops: 0, airlines: "QR", flightPrefix: "QR702", aircraft: "Airbus A350-1000 (Qsuite)", durationMinutes: 745, depTime: "21:00", arrTime: "17:25" },
  { origin: "DFW", destination: "DOH", program: "american", cabin: "business", basePoints: 70000, taxesUsd: 19, cashPriceUsd: 5500, direct: true, stops: 0, airlines: "QR", flightPrefix: "QR730", aircraft: "Airbus A350-1000 (Qsuite)", durationMinutes: 865, depTime: "19:40", arrTime: "18:05" },
  { origin: "IAD", destination: "AUH", program: "aeroplan", cabin: "business", basePoints: 85000, taxesUsd: 58, cashPriceUsd: 4600, direct: true, stops: 0, airlines: "EY", flightPrefix: "EY130", aircraft: "Airbus A350-1000 (Business Studio)", durationMinutes: 790, depTime: "21:50", arrTime: "19:00" },
  { origin: "JFK", destination: "DXB", program: "aeroplan", cabin: "business", basePoints: 87500, taxesUsd: 112, cashPriceUsd: 5100, direct: true, stops: 0, airlines: "EK", flightPrefix: "EK202", aircraft: "Airbus A380-800", durationMinutes: 765, depTime: "23:00", arrTime: "19:45" },

  // Oceania, South America & Africa
  { origin: "LAX", destination: "SYD", program: "american", cabin: "business", basePoints: 80000, taxesUsd: 52, cashPriceUsd: 6200, direct: true, stops: 0, airlines: "QF", flightPrefix: "QF012", aircraft: "Airbus A380-800", durationMinutes: 895, depTime: "22:30", arrTime: "07:25" },
  { origin: "SFO", destination: "AKL", program: "united", cabin: "business", basePoints: 100000, taxesUsd: 5, cashPriceUsd: 5800, direct: true, stops: 0, airlines: "UA", flightPrefix: "UA917", aircraft: "Boeing 777-200ER (Polaris)", durationMinutes: 795, depTime: "22:50", arrTime: "08:05" },
  { origin: "MIA", destination: "GRU", program: "american", cabin: "business", basePoints: 57500, taxesUsd: 38, cashPriceUsd: 3100, direct: true, stops: 0, airlines: "AA", flightPrefix: "AA905", aircraft: "Boeing 777-300ER (Flagship)", durationMinutes: 510, depTime: "21:15", arrTime: "07:45" },
  { origin: "JFK", destination: "EZE", program: "lifemiles", cabin: "business", basePoints: 60000, taxesUsd: 49, cashPriceUsd: 3350, direct: false, stops: 1, airlines: "AV", flightPrefix: "AV211", aircraft: "Boeing 787-8", durationMinutes: 740, depTime: "23:10", arrTime: "13:30" },
  { origin: "IAD", destination: "CPT", program: "united", cabin: "business", basePoints: 88000, taxesUsd: 45, cashPriceUsd: 4900, direct: true, stops: 0, airlines: "UA", flightPrefix: "UA2222", aircraft: "Boeing 787-9 (Polaris)", durationMinutes: 870, depTime: "18:30", arrTime: "16:00" },
  { origin: "JFK", destination: "CMN", program: "alaska", cabin: "business", basePoints: 55000, taxesUsd: 68, cashPriceUsd: 2900, direct: true, stops: 0, airlines: "AT", flightPrefix: "AT201", aircraft: "Boeing 787-9", durationMinutes: 430, depTime: "20:20", arrTime: "08:30" },

  // Europe -> Asia / Middle East
  { origin: "LHR", destination: "HND", program: "avios", cabin: "business", basePoints: 90000, taxesUsd: 325, cashPriceUsd: 4800, direct: true, stops: 0, airlines: "JL", flightPrefix: "JL044", aircraft: "Airbus A350-1000 (New JAL Suite)", durationMinutes: 815, depTime: "19:00", arrTime: "17:35" },
  { origin: "CDG", destination: "SIN", program: "flying_blue", cabin: "business", basePoints: 70000, taxesUsd: 265, cashPriceUsd: 4100, direct: true, stops: 0, airlines: "AF", flightPrefix: "AF256", aircraft: "Boeing 777-300ER", durationMinutes: 775, depTime: "20:55", arrTime: "15:50" },
  { origin: "FRA", destination: "BKK", program: "aeroplan", cabin: "business", basePoints: 80000, taxesUsd: 118, cashPriceUsd: 3700, direct: true, stops: 0, airlines: "TG", flightPrefix: "TG921", aircraft: "Boeing 777-300ER", durationMinutes: 660, depTime: "14:45", arrTime: "06:45" },

  // Premium Economy & Economy Value
  { origin: "JFK", destination: "CDG", program: "flying_blue", cabin: "premium", basePoints: 35000, taxesUsd: 165, cashPriceUsd: 1650, direct: true, stops: 0, airlines: "AF", flightPrefix: "AF011", aircraft: "Airbus A350-900", durationMinutes: 440, depTime: "16:30", arrTime: "05:50" },
  { origin: "LAX", destination: "LHR", program: "virgin_atlantic", cabin: "premium", basePoints: 17500, taxesUsd: 268, cashPriceUsd: 1550, direct: true, stops: 0, airlines: "VS", flightPrefix: "VS008", aircraft: "Airbus A350-1000", durationMinutes: 625, depTime: "15:30", arrTime: "09:55" },
  { origin: "SFO", destination: "HND", program: "united", cabin: "economy", basePoints: 38500, taxesUsd: 5, cashPriceUsd: 1180, direct: true, stops: 0, airlines: "UA", flightPrefix: "UA875", aircraft: "Boeing 777-200ER", durationMinutes: 675, depTime: "11:25", arrTime: "14:40" },
  { origin: "SEA", destination: "NRT", program: "alaska", cabin: "economy", basePoints: 30000, taxesUsd: 38, cashPriceUsd: 980, direct: true, stops: 0, airlines: "JL", flightPrefix: "JL067", aircraft: "Boeing 787-8", durationMinutes: 620, depTime: "13:15", arrTime: "16:35" },
];

// Deterministic PRNG so initial seed is reproducible
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function generateSeedAvailability(): AwardAvailability[] {
  const rng = createRng(20261214);
  const now = new Date();
  const updatedAt = now.toISOString();
  const rows: AwardAvailability[] = [];

  for (let i = 0; i < TEMPLATES.length; i++) {
    const t = TEMPLATES[i];
    // Create 7 dates spread across the next 4..88 days for each route template
    const datesCount = 7;
    const usedDays = new Set<number>();
    for (let k = 0; k < datesCount; k++) {
      let offset = Math.floor(4 + (k * 12) + rng() * 10);
      while (usedDays.has(offset)) offset += 1;
      usedDays.add(offset);

      const depDate = addDays(now, offset);
      // Slight realistic variance on dynamic programs
      const isDynamic = t.program === "united" || t.program === "flying_blue" || t.program === "virgin_atlantic";
      const varianceSteps = isDynamic ? Math.floor(rng() * 3) * 5000 : 0;
      const points = t.basePoints + varianceSteps;
      const seats = t.cabin === "first" ? 1 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 5);
      const cashVariance = Math.round((rng() - 0.35) * 400);
      const cashPrice = Math.max(450, t.cashPriceUsd + cashVariance);

      rows.push({
        id: `seed-${t.program}-${t.origin}-${t.destination}-${t.cabin}-${depDate}`,
        program: t.program,
        origin: t.origin,
        destination: t.destination,
        origin_region: getRegionForAirport(t.origin),
        destination_region: getRegionForAirport(t.destination),
        departure_date: depDate,
        departure_time: t.depTime,
        arrival_time: t.arrTime,
        duration_minutes: t.durationMinutes,
        cabin: t.cabin,
        points,
        taxes_usd: t.taxesUsd,
        cash_price_usd: cashPrice,
        seats_available: seats,
        direct: t.direct,
        stops: t.stops,
        airlines: t.airlines,
        flight_numbers: t.flightPrefix,
        aircraft: t.aircraft,
        source: "cached",
        provider_id: "local_seed_cache",
        updated_at: updatedAt,
      });
    }
  }

  return rows;
}

import { distanceMiles, getRegionForAirport } from "../airports";
import { AwardAvailability, CabinClass, LiveSearchParams, ProviderConfig } from "../types";
import { AwardProviderAdapter, ProviderSearchOutput } from "./types";

/**
 * Virgin Atlantic public reward seat availability adapter.
 * Makes a polite, low-volume request to Virgin Atlantic's public reward seat endpoint.
 * If blocked, rate-limited, or if the route isn't served by VS, it gracefully reports fallback.
 */
export const virginAtlanticAdapter: AwardProviderAdapter = {
  id: "virgin_atlantic_public",
  async search(
    params: LiveSearchParams,
    config: ProviderConfig
  ): Promise<ProviderSearchOutput> {
    if (process.env.AEROLOCAL_ENABLE_LIVE_FETCH === "false") {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "fallback",
        message: "Live HTTP fetch disabled via AEROLOCAL_ENABLE_LIVE_FETCH=false",
        results: [],
      };
    }

    const origin = params.origin.toUpperCase();
    const dest = params.destination.toUpperCase();
    const url = `${config.endpoint_url || "https://www.virginatlantic.com/flights/search/api/v1/reward-seats"}?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&departureDate=${encodeURIComponent(params.dateFrom)}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "OpenAwards/1.0 (Personal Local Award Search)",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return {
          providerId: this.id,
          providerName: config.name,
          status: "fallback",
          message: `Public endpoint returned HTTP ${res.status} (using local cache / award chart)`,
          results: [],
        };
      }

      const data = await res.json();
      const flights = Array.isArray(data?.flights)
        ? data.flights
        : Array.isArray(data?.data)
        ? data.data
        : [];

      const now = new Date().toISOString();
      const dist = distanceMiles(origin, dest);
      const dur = Math.max(90, Math.round((dist / 520) * 60 + 35));

      const results: AwardAvailability[] = [];
      for (const f of flights) {
        const depDate = String(f.departureDate || params.dateFrom).slice(0, 10);
        const cabins: { key: CabinClass; pts?: number; tax?: number; seats?: number }[] = [
          { key: "economy", pts: f.economyPoints, tax: f.economyTaxes, seats: f.economySeats },
          { key: "premium", pts: f.premiumPoints, tax: f.premiumTaxes, seats: f.premiumSeats },
          { key: "business", pts: f.upperPoints, tax: f.upperTaxes, seats: f.upperSeats },
        ];
        for (const c of cabins) {
          if (!c.pts || c.pts <= 0) continue;
          if (params.cabin && params.cabin !== c.key) continue;
          results.push({
            id: `live-vs-${origin}-${dest}-${c.key}-${depDate}`,
            program: "virgin_atlantic",
            origin,
            destination: dest,
            origin_region: getRegionForAirport(origin),
            destination_region: getRegionForAirport(dest),
            departure_date: depDate,
            departure_time: String(f.departureTime || "18:30"),
            arrival_time: String(f.arrivalTime || "07:15"),
            duration_minutes: Number(f.durationMinutes || dur),
            cabin: c.key,
            points: Number(c.pts),
            taxes_usd: Number(c.tax || 180),
            cash_price_usd: c.key === "business" ? 3600 : c.key === "premium" ? 1500 : 650,
            seats_available: Number(c.seats || 2),
            direct: true,
            stops: 0,
            airlines: "VS",
            flight_numbers: String(f.flightNumber || "VS004"),
            aircraft: String(f.aircraft || "Airbus A350-1000"),
            source: "live",
            provider_id: this.id,
            updated_at: now,
          });
        }
      }

      return {
        providerId: this.id,
        providerName: config.name,
        status: "ok",
        message: `Fetched ${results.length} live Virgin Atlantic award options`,
        results,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network unavailable";
      return {
        providerId: this.id,
        providerName: config.name,
        status: "fallback",
        message: `Live endpoint unreachable (${msg}); using local cache & award chart`,
        results: [],
      };
    }
  },
};

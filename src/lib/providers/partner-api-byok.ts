import { getRegionForAirport } from "../airports";
import { AwardAvailability, LiveSearchParams, ProviderConfig } from "../types";
import { AwardProviderAdapter, ProviderSearchOutput } from "./types";

/**
 * Optional Bring-Your-Own-Key adapter for any compatible external Partner Award API.
 * Only executes if enabled in Providers, an endpoint_url is configured,
 * and PARTNER_AWARDS_API_KEY is present in your local environment.
 */
export const partnerApiByokAdapter: AwardProviderAdapter = {
  id: "partner_api_byok",
  async search(
    params: LiveSearchParams,
    config: ProviderConfig
  ): Promise<ProviderSearchOutput> {
    const apiKey = process.env.PARTNER_AWARDS_API_KEY;
    if (!apiKey) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "fallback",
        message: "PARTNER_AWARDS_API_KEY is not set in environment",
        results: [],
      };
    }

    if (!config.endpoint_url) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "fallback",
        message: "Configure a Partner API endpoint URL in Providers to use this adapter",
        results: [],
      };
    }

    const url = new URL(config.endpoint_url);
    url.searchParams.set("origin_airport", params.origin.toUpperCase());
    url.searchParams.set("destination_airport", params.destination.toUpperCase());
    url.searchParams.set("start_date", params.dateFrom);
    url.searchParams.set("end_date", params.dateTo || params.dateFrom);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url.toString(), {
        headers: {
          "Partner-Authorization": apiKey,
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return {
          providerId: this.id,
          providerName: config.name,
          status: "error",
          message: `Partner API returned HTTP ${res.status}`,
          results: [],
        };
      }

      const payload = await res.json();
      const data = Array.isArray(payload?.data) ? payload.data : [];
      const now = new Date().toISOString();
      const results: AwardAvailability[] = [];

      const sourceMap: Record<string, AwardAvailability["program"]> = {
        aeroplan: "aeroplan",
        united: "united",
        virginatlantic: "virgin_atlantic",
        flyingblue: "flying_blue",
        alaska: "alaska",
        american: "american",
        lifemiles: "lifemiles",
        qantas: "avios",
      };

      for (const item of data) {
        const prog = sourceMap[String(item.Source || "").toLowerCase()] || "aeroplan";
        const origin = String(item.Route?.OriginAirport || params.origin).toUpperCase();
        const dest = String(item.Route?.DestinationAirport || params.destination).toUpperCase();
        const depDate = String(item.Date || params.dateFrom).slice(0, 10);

        const cabins: {
          cabin: AwardAvailability["cabin"];
          avail: boolean;
          pts: number;
          tax: number;
          airlines: string;
          direct: boolean;
          seats: number;
        }[] = [
          {
            cabin: "economy",
            avail: Boolean(item.YAvailable),
            pts: Number(item.YMileageCost || 0),
            tax: Number(item.YTotalTaxes || 50) / 100,
            airlines: String(item.YAirlines || "UA"),
            direct: Boolean(item.YDirect),
            seats: Number(item.YRemainingSeats || 1),
          },
          {
            cabin: "premium",
            avail: Boolean(item.WAvailable),
            pts: Number(item.WMileageCost || 0),
            tax: Number(item.WTotalTaxes || 80) / 100,
            airlines: String(item.WAirlines || "UA"),
            direct: Boolean(item.WDirect),
            seats: Number(item.WRemainingSeats || 1),
          },
          {
            cabin: "business",
            avail: Boolean(item.JAvailable),
            pts: Number(item.JMileageCost || 0),
            tax: Number(item.JTotalTaxes || 120) / 100,
            airlines: String(item.JAirlines || "UA"),
            direct: Boolean(item.JDirect),
            seats: Number(item.JRemainingSeats || 1),
          },
          {
            cabin: "first",
            avail: Boolean(item.FAvailable),
            pts: Number(item.FMileageCost || 0),
            tax: Number(item.FTotalTaxes || 150) / 100,
            airlines: String(item.FAirlines || "LH"),
            direct: Boolean(item.FDirect),
            seats: Number(item.FRemainingSeats || 1),
          },
        ];

        for (const c of cabins) {
          if (!c.avail || c.pts <= 0) continue;
          if (params.cabin && params.cabin !== c.cabin) continue;
          if (params.directOnly && !c.direct) continue;
          results.push({
            id: `partner-${prog}-${origin}-${dest}-${c.cabin}-${depDate}`,
            program: prog,
            origin,
            destination: dest,
            origin_region: getRegionForAirport(origin),
            destination_region: getRegionForAirport(dest),
            departure_date: depDate,
            departure_time: "12:00",
            arrival_time: "20:00",
            duration_minutes: 480,
            cabin: c.cabin,
            points: c.pts,
            taxes_usd: c.tax,
            cash_price_usd: c.cabin === "business" ? 4200 : c.cabin === "first" ? 9000 : 850,
            seats_available: Math.max(1, c.seats),
            direct: c.direct,
            stops: c.direct ? 0 : 1,
            airlines: c.airlines,
            flight_numbers: c.airlines,
            aircraft: "Partner Live Feed",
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
        message: `Fetched ${results.length} live results from Partner API`,
        results,
      };
    } catch (err) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "error",
        message: err instanceof Error ? err.message : "Request failed",
        results: [],
      };
    }
  },
};

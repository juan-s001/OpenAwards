import { getRegionForAirport } from "../airports";
import { AwardAvailability, LiveSearchParams, ProviderConfig } from "../types";
import { AwardProviderAdapter, ProviderSearchOutput } from "./types";

/**
 * Custom Local Scraper / Sidecar Webhook Adapter.
 * Calls a user-defined HTTP endpoint (e.g. a local Python/Playwright service on localhost:8080/search)
 * and ingests any returned AwardAvailability JSON items into AeroLocal's SQLite cache.
 */
export const customWebhookAdapter: AwardProviderAdapter = {
  id: "custom_local_webhook",
  async search(
    params: LiveSearchParams,
    config: ProviderConfig
  ): Promise<ProviderSearchOutput> {
    if (!config.endpoint_url) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "fallback",
        message: "No custom endpoint URL configured",
        results: [],
      };
    }

    try {
      const url = new URL(config.endpoint_url);
      url.searchParams.set("origin", params.origin.toUpperCase());
      url.searchParams.set("destination", params.destination.toUpperCase());
      url.searchParams.set("dateFrom", params.dateFrom);
      url.searchParams.set("dateTo", params.dateTo || params.dateFrom);
      if (params.cabin) url.searchParams.set("cabin", params.cabin);
      if (params.programs && params.programs.length > 0) {
        url.searchParams.set("programs", params.programs.join(","));
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return {
          providerId: this.id,
          providerName: config.name,
          status: "error",
          message: `Sidecar webhook returned HTTP ${res.status}`,
          results: [],
        };
      }

      const data = await res.json();
      const items = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
      const now = new Date().toISOString();

      const results: AwardAvailability[] = items.map((r: Record<string, unknown>, idx: number) => {
        const origin = String(r.origin || params.origin).toUpperCase();
        const dest = String(r.destination || params.destination).toUpperCase();
        const depDate = String(r.departure_date || params.dateFrom).slice(0, 10);
        const program = String(r.program || "aeroplan") as AwardAvailability["program"];
        const cabin = String(r.cabin || "business") as AwardAvailability["cabin"];
        return {
          id: String(r.id || `webhook-${program}-${origin}-${dest}-${cabin}-${depDate}-${idx}`),
          program,
          origin,
          destination: dest,
          origin_region: getRegionForAirport(origin),
          destination_region: getRegionForAirport(dest),
          departure_date: depDate,
          departure_time: String(r.departure_time || "10:00"),
          arrival_time: String(r.arrival_time || "18:00"),
          duration_minutes: Number(r.duration_minutes || 480),
          cabin,
          points: Number(r.points || 60000),
          taxes_usd: Number(r.taxes_usd || 50),
          cash_price_usd: Number(r.cash_price_usd || 3200),
          seats_available: Number(r.seats_available || 1),
          direct: r.direct !== false,
          stops: Number(r.stops || 0),
          airlines: String(r.airlines || "AC"),
          flight_numbers: String(r.flight_numbers || "AC001"),
          aircraft: String(r.aircraft || "Custom Sidecar"),
          source: "live",
          provider_id: this.id,
          updated_at: now,
        };
      });

      const reports = Array.isArray(data?.reports) ? data.reports : [];
      const reportSummary =
        reports.length > 0
          ? reports
              .map(
                (rep: Record<string, unknown>) =>
                  `${rep.program}(${rep.date}): ${rep.status}${rep.count ? ` [${rep.count}]` : ""}`
              )
              .join(" · ")
          : `Ingested ${results.length} live flights from sidecar`;

      const anyBlocked = reports.some(
        (rep: Record<string, unknown>) => rep.status === "blocked_by_bot_check"
      );

      return {
        providerId: this.id,
        providerName: config.name,
        status: results.length > 0 ? "ok" : anyBlocked ? "fallback" : "ok",
        message: reportSummary,
        results,
      };
    } catch (err) {
      return {
        providerId: this.id,
        providerName: config.name,
        status: "error",
        message: err instanceof Error ? err.message : "Sidecar connection failed",
        results: [],
      };
    }
  },
};

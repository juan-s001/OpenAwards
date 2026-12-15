import {
  getDb,
  listProviderConfigs,
  queryAvailability,
  updateProviderConfig,
  upsertAvailability,
} from "../db";
import { AwardAvailability, LiveSearchParams } from "../types";
import { awardChartAdapter } from "./award-chart";
import { customWebhookAdapter } from "./custom-webhook";
import { partnerApiByokAdapter } from "./partner-api-byok";
import { AwardProviderAdapter, ProviderSearchOutput } from "./types";
import { virginAtlanticAdapter } from "./virgin-atlantic";

const ADAPTERS: Record<string, AwardProviderAdapter> = {
  virgin_atlantic_public: virginAtlanticAdapter,
  award_chart_engine: awardChartAdapter,
  partner_api_byok: partnerApiByokAdapter,
  custom_local_webhook: customWebhookAdapter,
};

export interface LiveSearchResponse {
  results: AwardAvailability[];
  providerReports: Omit<ProviderSearchOutput, "results">[];
  cachedCount: number;
  liveCount: number;
  estimatedCount: number;
}

export async function runLiveSearch(
  params: LiveSearchParams
): Promise<LiveSearchResponse> {
  const configs = listProviderConfigs().filter((c) => c.enabled);
  const now = new Date().toISOString();

  // Execute all enabled adapters in parallel
  const outputs = await Promise.all(
    configs.map(async (cfg) => {
      const adapter = ADAPTERS[cfg.id];
      if (!adapter) {
        return {
          providerId: cfg.id,
          providerName: cfg.name,
          status: "fallback" as const,
          message: "No adapter registered",
          results: [] as AwardAvailability[],
        };
      }
      const out = await adapter.search(params, cfg);
      updateProviderConfig(cfg.id, {
        last_sync_at: now,
        last_status: out.status,
        last_message: out.message,
      });
      return out;
    })
  );

  // Upsert newly discovered flights into local SQLite cache
  const allNew = outputs.flatMap((o) => o.results);
  if (allNew.length > 0) {
    upsertAvailability(getDb(), allNew);
  }

  // Query SQLite for the full merged view (cached + live + estimated)
  const { items } = queryAvailability({
    origin: params.origin,
    destination: params.destination,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo || params.dateFrom,
    cabin: params.cabin || "",
    directOnly: params.directOnly,
    sortBy: "points",
    sortDir: "asc",
    limit: 250,
  });

  const filtered =
    params.programs && params.programs.length > 0
      ? items.filter((i) => params.programs!.includes(i.program))
      : items;

  const finalItems =
    params.includeEstimated === false
      ? filtered.filter((i) => i.source !== "estimated")
      : filtered;

  return {
    results: finalItems,
    providerReports: outputs.map((o) => ({
      providerId: o.providerId,
      providerName: o.providerName,
      status: o.status,
      message: o.message,
    })),
    cachedCount: finalItems.filter((i) => i.source === "cached").length,
    liveCount: finalItems.filter((i) => i.source === "live").length,
    estimatedCount: finalItems.filter((i) => i.source === "estimated").length,
  };
}

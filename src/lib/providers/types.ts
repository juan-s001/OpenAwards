import { AwardAvailability, LiveSearchParams, ProviderConfig } from "../types";

export interface ProviderSearchOutput {
  providerId: string;
  providerName: string;
  status: "ok" | "fallback" | "error";
  message: string;
  results: AwardAvailability[];
}

export interface AwardProviderAdapter {
  id: string;
  search(
    params: LiveSearchParams,
    config: ProviderConfig
  ): Promise<ProviderSearchOutput>;
}

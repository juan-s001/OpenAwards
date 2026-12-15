import { NextRequest, NextResponse } from "next/server";
import { listProviderConfigs, updateProviderConfig } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      providers: listProviderConfigs(),
      envStatus: {
        liveFetchEnabled: process.env.AEROLOCAL_ENABLE_LIVE_FETCH !== "false",
        hasPartnerApiKey: Boolean(process.env.PARTNER_AWARDS_API_KEY),
        hasDefaultWebhook: Boolean(process.env.ALERT_WEBHOOK_URL),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load providers" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Provider id required" }, { status: 400 });
    }
    updateProviderConfig(String(body.id), {
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : undefined,
      endpoint_url: body.endpoint_url !== undefined ? String(body.endpoint_url) : undefined,
    });
    return NextResponse.json({ providers: listProviderConfigs() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update provider" },
      { status: 500 }
    );
  }
}

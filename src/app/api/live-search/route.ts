import { NextRequest, NextResponse } from "next/server";
import { listTransferBonuses } from "@/lib/db";
import { runLiveSearch } from "@/lib/providers/registry";
import { LiveSearchParams } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<LiveSearchParams>;
    const origin = (body.origin || "").toUpperCase().trim();
    const destination = (body.destination || "").toUpperCase().trim();

    if (!origin || !destination) {
      return NextResponse.json(
        { error: "Both origin and destination airport codes are required (e.g. JFK, HND)." },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const defaultEnd = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

    const searchParams: LiveSearchParams = {
      origin,
      destination,
      dateFrom: body.dateFrom || today,
      dateTo: body.dateTo || body.dateFrom || defaultEnd,
      cabin: body.cabin || "",
      programs: body.programs,
      directOnly: Boolean(body.directOnly),
      includeEstimated: body.includeEstimated !== false,
    };

    const result = await runLiveSearch(searchParams);
    const bonuses = listTransferBonuses();

    return NextResponse.json({
      ...result,
      bonuses,
    });
  } catch (err) {
    console.error("POST /api/live-search error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live search failed" },
      { status: 500 }
    );
  }
}

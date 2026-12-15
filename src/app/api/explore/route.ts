import { NextRequest, NextResponse } from "next/server";
import { getStats, listTransferBonuses, listUserBalances, queryAvailability } from "@/lib/db";
import { CabinClass, CardProgramId, ExploreQueryParams, LoyaltyProgramId, Region } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const params: ExploreQueryParams = {
      origin: sp.get("origin") || undefined,
      destination: sp.get("destination") || undefined,
      originRegion: (sp.get("originRegion") as Region) || "",
      destinationRegion: (sp.get("destinationRegion") as Region) || "",
      cabin: (sp.get("cabin") as CabinClass) || "",
      program: (sp.get("program") as LoyaltyProgramId) || "",
      cardProgram: (sp.get("cardProgram") as CardProgramId) || "",
      maxPoints: sp.get("maxPoints") ? Number(sp.get("maxPoints")) : undefined,
      directOnly: sp.get("directOnly") === "true",
      dateFrom: sp.get("dateFrom") || undefined,
      dateTo: sp.get("dateTo") || undefined,
      minSeats: sp.get("minSeats") ? Number(sp.get("minSeats")) : undefined,
      sortBy: (sp.get("sortBy") as ExploreQueryParams["sortBy"]) || "points",
      sortDir: (sp.get("sortDir") as ExploreQueryParams["sortDir"]) || "asc",
      limit: sp.get("limit") ? Number(sp.get("limit")) : 120,
      offset: sp.get("offset") ? Number(sp.get("offset")) : 0,
    };

    const { items, total } = queryAvailability(params);
    const bonuses = listTransferBonuses();
    const balances = listUserBalances();
    const stats = getStats();

    return NextResponse.json({
      items,
      total,
      bonuses,
      balances,
      stats,
    });
  } catch (err) {
    console.error("GET /api/explore error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query awards" },
      { status: 500 }
    );
  }
}

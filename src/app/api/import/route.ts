import { NextRequest, NextResponse } from "next/server";
import { getRegionForAirport } from "@/lib/airports";
import { getDb, upsertAvailability } from "@/lib/db";
import { AwardAvailability } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const raw = Array.isArray(body) ? body : Array.isArray(body?.items) ? body.items : [];
    if (raw.length === 0) {
      return NextResponse.json(
        { error: "Provide a JSON array of award flight objects." },
        { status: 400 }
      );
    }
    const now = new Date().toISOString();
    const rows: AwardAvailability[] = raw.map((r: Record<string, unknown>, idx: number) => {
      const origin = String(r.origin || "JFK").toUpperCase();
      const dest = String(r.destination || "LHR").toUpperCase();
      const depDate = String(r.departure_date || now.slice(0, 10)).slice(0, 10);
      const program = String(r.program || "aeroplan") as AwardAvailability["program"];
      const cabin = String(r.cabin || "business") as AwardAvailability["cabin"];
      return {
        id: String(r.id || `import-${program}-${origin}-${dest}-${cabin}-${depDate}-${idx}`),
        program,
        origin,
        destination: dest,
        origin_region: getRegionForAirport(origin),
        destination_region: getRegionForAirport(dest),
        departure_date: depDate,
        departure_time: String(r.departure_time || "12:00"),
        arrival_time: String(r.arrival_time || "20:00"),
        duration_minutes: Number(r.duration_minutes || 480),
        cabin,
        points: Number(r.points || 60000),
        taxes_usd: Number(r.taxes_usd || 50),
        cash_price_usd: Number(r.cash_price_usd || 3500),
        seats_available: Number(r.seats_available || 2),
        direct: r.direct !== false,
        stops: Number(r.stops || 0),
        airlines: String(r.airlines || "AC"),
        flight_numbers: String(r.flight_numbers || "AC001"),
        aircraft: String(r.aircraft || "Imported Award"),
        source: "live",
        provider_id: "manual_json_import",
        updated_at: now,
      };
    });

    const count = upsertAvailability(getDb(), rows);
    return NextResponse.json({ imported: count });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to import JSON" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { evaluateAllAlerts } from "@/lib/alerts";
import { listAlertEvents, listAlerts } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const summary = await evaluateAllAlerts();
    return NextResponse.json({
      summary,
      alerts: listAlerts(),
      events: listAlertEvents(60),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to evaluate alerts" },
      { status: 500 }
    );
  }
}

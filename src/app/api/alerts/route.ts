import { NextRequest, NextResponse } from "next/server";
import {
  createAlert,
  deleteAlert,
  listAlertEvents,
  listAlerts,
  toggleAlert,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      alerts: listAlerts(),
      events: listAlertEvents(60),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load alerts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const created = createAlert({
      name: String(body.name || `${body.origin || "ANY"} → ${body.destination || "ANY"}`),
      origin: String(body.origin || ""),
      destination: String(body.destination || ""),
      cabin: body.cabin || "",
      program: body.program || "",
      max_points: Number(body.max_points || 100000),
      date_from: String(body.date_from || ""),
      date_to: String(body.date_to || ""),
      direct_only: Boolean(body.direct_only),
      min_seats: Math.max(1, Number(body.min_seats || 1)),
      webhook_url: String(body.webhook_url || ""),
      active: true,
    });
    return NextResponse.json({ alert: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create alert" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Alert id required" }, { status: 400 });
    }
    toggleAlert(Number(body.id), Boolean(body.active));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update alert" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Alert id required" }, { status: 400 });
    }
    deleteAlert(Number(id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete alert" },
      { status: 500 }
    );
  }
}

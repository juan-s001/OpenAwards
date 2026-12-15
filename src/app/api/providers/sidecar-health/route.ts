import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") || "http://localhost:8080/search";
  try {
    const parsed = new URL(rawUrl);
    const healthUrl = `${parsed.origin}/health`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(healthUrl, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        reachable: false,
        error: `Health endpoint returned HTTP ${res.status}`,
      });
    }

    const health = await res.json();
    return NextResponse.json({ reachable: true, health });
  } catch {
    return NextResponse.json({
      reachable: false,
      error: "Sidecar not running. Start it with `npm run sidecar`.",
    });
  }
}

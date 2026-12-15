import http from "http";
import { enumerateDates } from "./adapters/common.mjs";
import { searchAeroplan } from "./adapters/aeroplan.mjs";
import { searchUnited } from "./adapters/united.mjs";
import { searchVirginAtlantic } from "./adapters/virgin-atlantic.mjs";

const PORT = Number(process.env.SIDECAR_PORT || 8080);
const HEADLESS = process.env.HEADLESS !== "false";
const MAX_DAYS = Math.min(Math.max(Number(process.env.SIDECAR_MAX_DAYS || 2), 1), 5);

const ADAPTER_MAP = {
  aeroplan: searchAeroplan,
  united: searchUnited,
  virgin_atlantic: searchVirginAtlantic,
};

let playwrightModule = null;
async function loadPlaywright() {
  if (playwrightModule) return playwrightModule;
  try {
    playwrightModule = await import("playwright");
    return playwrightModule;
  } catch {
    return null;
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(data));
}

async function handleSearch(urlObj, res) {
  const origin = (urlObj.searchParams.get("origin") || "").toUpperCase().trim();
  const destination = (urlObj.searchParams.get("destination") || "").toUpperCase().trim();
  const dateFrom = urlObj.searchParams.get("dateFrom") || new Date().toISOString().slice(0, 10);
  const dateTo = urlObj.searchParams.get("dateTo") || dateFrom;
  const cabin = (urlObj.searchParams.get("cabin") || "").toLowerCase().trim();
  const programsParam = urlObj.searchParams.get("programs") || "";

  if (!origin || !destination) {
    return sendJson(res, 400, { error: "origin and destination query params are required" });
  }

  const pw = await loadPlaywright();
  if (!pw) {
    return sendJson(res, 503, {
      error: "Playwright is not installed. Run `npm run sidecar:install` in the project root.",
    });
  }

  const requestedPrograms = programsParam
    ? programsParam
        .split(",")
        .map((s) => s.trim())
        .filter((p) => Boolean(ADAPTER_MAP[p]))
    : Object.keys(ADAPTER_MAP);

  const dates = enumerateDates(dateFrom, dateTo, MAX_DAYS);
  const results = [];
  const reports = [];

  let browser;
  try {
    browser = await pw.chromium.launch({ headless: HEADLESS });
    const context = await browser.newContext({
      viewport: { width: 1366, height: 900 },
      locale: "en-US",
    });

    for (const program of requestedPrograms) {
      const fn = ADAPTER_MAP[program];
      for (const date of dates) {
        const out = await fn(context, { origin, destination, date, cabin });
        reports.push({
          program: out.program,
          date,
          status: out.status,
          message: out.message,
          count: out.results.length,
        });
        results.push(...out.results);
        // Stop probing further dates for a program if it returned a bot gate
        if (out.status === "blocked_by_bot_check") break;
      }
    }

    await context.close();
  } catch (err) {
    return sendJson(res, 500, {
      error: err instanceof Error ? err.message : "Browser launch failed",
      results,
      reports,
    });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }

  return sendJson(res, 200, {
    results,
    reports,
    meta: {
      origin,
      destination,
      datesSearched: dates,
      programsSearched: requestedPrograms,
      headless: HEADLESS,
      checkedAt: new Date().toISOString(),
    },
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (req.method === "GET" && urlObj.pathname === "/health") {
    const pw = await loadPlaywright();
    return sendJson(res, 200, {
      ok: true,
      service: "openawards-playwright-sidecar",
      headless: HEADLESS,
      maxDaysPerSearch: MAX_DAYS,
      adapters: Object.keys(ADAPTER_MAP),
      playwrightInstalled: Boolean(pw),
    });
  }

  if (req.method === "GET" && urlObj.pathname === "/search") {
    return handleSearch(urlObj, res);
  }

  return sendJson(res, 404, {
    error: "Not found. Use GET /health or GET /search?origin=LAX&destination=ICN&dateFrom=YYYY-MM-DD",
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `[OpenAwards Playwright Sidecar] Listening on http://127.0.0.1:${PORT} (headless=${HEADLESS}, adapters=${Object.keys(
      ADAPTER_MAP
    ).join(",")})`
  );
});

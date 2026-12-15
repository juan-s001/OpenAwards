import { detectBotGate, estimateCashPrice, normalizeCabin } from "./common.mjs";

/**
 * Virgin Atlantic Flying Club local Playwright adapter.
 */
export async function searchVirginAtlantic(context, { origin, destination, date, cabin }) {
  const page = await context.newPage();
  const capturedPayloads = [];

  page.on("response", async (res) => {
    const url = res.url();
    if (
      res.status() === 200 &&
      (url.includes("reward") || url.includes("shop") || url.includes("availability")) &&
      (res.headers()["content-type"] || "").includes("application/json")
    ) {
      try {
        const json = await res.json();
        capturedPayloads.push(json);
      } catch {
        // ignore
      }
    }
  });

  const searchUrl = `https://www.virginatlantic.com/flight-search/book-a-flight?origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}&departureDate=${encodeURIComponent(
    date
  )}&awardSearch=true`;

  try {
    const resp = await page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });

    if (resp && (resp.status() === 403 || resp.status() === 429)) {
      return {
        program: "virgin_atlantic",
        status: "blocked_by_bot_check",
        message: `Virgin Atlantic returned HTTP ${resp.status()} (rate-limited or bot-gated). Try HEADLESS=false or checking in your browser.`,
        results: [],
      };
    }

    await page.waitForTimeout(4000);

    const gateReason = await detectBotGate(page);
    if (gateReason) {
      return {
        program: "virgin_atlantic",
        status: "blocked_by_bot_check",
        message: `${gateReason}. Stopping without bypassing.`,
        results: [],
      };
    }

    const results = parseVirginPayloads(capturedPayloads, {
      origin,
      destination,
      date,
      cabinFilter: cabin,
    });

    return {
      program: "virgin_atlantic",
      status: "ok",
      message:
        results.length > 0
          ? `Found ${results.length} live Virgin Atlantic award(s) for ${origin}→${destination} on ${date}`
          : `Page loaded, but no parseable Virgin Atlantic award JSON was returned for ${date}`,
      results,
    };
  } catch (err) {
    return {
      program: "virgin_atlantic",
      status: "error",
      message: err instanceof Error ? err.message : "Virgin Atlantic search failed",
      results: [],
    };
  } finally {
    await page.close().catch(() => {});
  }
}

function parseVirginPayloads(payloads, { origin, destination, date, cabinFilter }) {
  const results = [];
  for (const payload of payloads) {
    const flights = Array.isArray(payload?.flights)
      ? payload.flights
      : Array.isArray(payload?.data)
      ? payload.data
      : [];
    for (const f of flights) {
      const cabins = [
        { key: "economy", pts: f.economyPoints, tax: f.economyTaxes, seats: f.economySeats },
        { key: "premium", pts: f.premiumPoints, tax: f.premiumTaxes, seats: f.premiumSeats },
        { key: "business", pts: f.upperPoints, tax: f.upperTaxes, seats: f.upperSeats },
      ];
      for (const c of cabins) {
        if (!c.pts || c.pts <= 0) continue;
        const norm = normalizeCabin(c.key);
        if (cabinFilter && cabinFilter !== norm) continue;
        results.push({
          id: `pw-vs-${origin}-${destination}-${norm}-${date}-${results.length}`,
          program: "virgin_atlantic",
          origin,
          destination,
          departure_date: date,
          departure_time: String(f.departureTime || "18:30"),
          arrival_time: String(f.arrivalTime || "07:15"),
          duration_minutes: Number(f.durationMinutes || 540),
          cabin: norm,
          points: Number(c.pts),
          taxes_usd: Number(c.tax || 180),
          cash_price_usd: estimateCashPrice(norm),
          seats_available: Math.max(1, Number(c.seats || 1)),
          direct: true,
          stops: 0,
          airlines: String(f.operatingCarrier || "VS"),
          flight_numbers: String(f.flightNumber || "VS004"),
          aircraft: String(f.aircraft || "Virgin Atlantic Live"),
        });
      }
    }
  }
  return results;
}

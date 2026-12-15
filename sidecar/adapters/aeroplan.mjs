import { detectBotGate, estimateCashPrice, normalizeCabin } from "./common.mjs";

/**
 * Air Canada Aeroplan local Playwright adapter.
 * Navigates to Air Canada's public Aeroplan award search page and captures
 * its JSON flight availability response when available.
 */
export async function searchAeroplan(context, { origin, destination, date, cabin }) {
  const page = await context.newPage();
  const capturedPayloads = [];

  page.on("response", async (res) => {
    const url = res.url();
    if (
      res.status() === 200 &&
      (url.includes("air-bounds") ||
        url.includes("availability") ||
        url.includes("aeroplan")) &&
      (res.headers()["content-type"] || "").includes("application/json")
    ) {
      try {
        const json = await res.json();
        capturedPayloads.push(json);
      } catch {
        // ignore non-JSON bodies
      }
    }
  });

  const searchUrl = `https://www.aircanada.com/aeroplan/redeem/availability/outbound?org0=${encodeURIComponent(
    origin
  )}&dest0=${encodeURIComponent(destination)}&departureDate0=${encodeURIComponent(
    date
  )}&ADT=1&YTH=0&CHD=0&INF=0&INS=0&tripType=O`;

  try {
    const resp = await page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });

    if (resp && (resp.status() === 403 || resp.status() === 429)) {
      return {
        program: "aeroplan",
        status: "blocked_by_bot_check",
        message: `Air Canada returned HTTP ${resp.status()} (rate-limited or bot-gated). Try HEADLESS=false or checking in your browser.`,
        results: [],
      };
    }

    await page.waitForTimeout(4500);

    const gateReason = await detectBotGate(page);
    if (gateReason) {
      return {
        program: "aeroplan",
        status: "blocked_by_bot_check",
        message: `${gateReason}. Stopping without bypassing.`,
        results: [],
      };
    }

    const results = parseAeroplanPayloads(capturedPayloads, {
      origin,
      destination,
      date,
      cabinFilter: cabin,
    });

    return {
      program: "aeroplan",
      status: "ok",
      message:
        results.length > 0
          ? `Found ${results.length} live Aeroplan award(s) for ${origin}→${destination} on ${date}`
          : `Page loaded, but no parseable Aeroplan award JSON was returned for ${date}`,
      results,
    };
  } catch (err) {
    return {
      program: "aeroplan",
      status: "error",
      message: err instanceof Error ? err.message : "Aeroplan search failed",
      results: [],
    };
  } finally {
    await page.close().catch(() => {});
  }
}

function parseAeroplanPayloads(payloads, { origin, destination, date, cabinFilter }) {
  const results = [];
  for (const payload of payloads) {
    const groups = payload?.data?.airBoundGroups || [];
    const flightsDict = payload?.dictionaries?.flight || {};

    for (const group of groups) {
      const boundDetails = group?.boundDetails;
      const segments = boundDetails?.segments || [];
      if (segments.length === 0) continue;

      const firstSeg = flightsDict[segments[0]?.flightId] || {};
      const lastSeg = flightsDict[segments[segments.length - 1]?.flightId] || firstSeg;
      const airlines = Array.from(
        new Set(
          segments
            .map((s) => flightsDict[s.flightId]?.operatingAirlineCode || flightsDict[s.flightId]?.marketingAirlineCode)
            .filter(Boolean)
        )
      ).join(",") || "AC";

      const flightNums = segments
        .map((s) => {
          const f = flightsDict[s.flightId];
          return f ? `${f.marketingAirlineCode || ""}${f.marketingFlightNumber || ""}` : "";
        })
        .filter(Boolean)
        .join(",");

      const depTime = String(firstSeg?.departure?.dateTime || "").slice(11, 16) || "12:00";
      const arrTime = String(lastSeg?.arrival?.dateTime || "").slice(11, 16) || "20:00";
      const durationMin = Math.round(Number(boundDetails?.duration || 28800) / 60);
      const stops = Math.max(0, segments.length - 1);

      for (const bound of group?.airBounds || []) {
        const rawCabin = bound?.availabilityDetails?.[0]?.cabin || "economy";
        const cabin = normalizeCabin(rawCabin);
        if (cabinFilter && cabinFilter !== cabin) continue;

        const totalPrices = bound?.prices?.totalPrices?.[0];
        const points = Number(totalPrices?.totalPoints || 0);
        const taxes = Number(totalPrices?.totalTaxes || 0) / 100;
        if (!points || points <= 0) continue;

        const seats = Number(bound?.availabilityDetails?.[0]?.quota || 1);
        results.push({
          id: `pw-aeroplan-${origin}-${destination}-${cabin}-${date}-${flightNums || results.length}`,
          program: "aeroplan",
          origin,
          destination,
          departure_date: date,
          departure_time: depTime,
          arrival_time: arrTime,
          duration_minutes: durationMin,
          cabin,
          points,
          taxes_usd: Number(taxes.toFixed(2)),
          cash_price_usd: estimateCashPrice(cabin),
          seats_available: Math.max(1, seats),
          direct: stops === 0,
          stops,
          airlines,
          flight_numbers: flightNums || airlines,
          aircraft: firstSeg?.aircraftCode || "Aeroplan Live",
        });
      }
    }
  }
  return results;
}

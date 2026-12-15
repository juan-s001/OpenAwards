import { detectBotGate, estimateCashPrice, normalizeCabin } from "./common.mjs";

/**
 * United MileagePlus local Playwright adapter.
 * Navigates to United's public award search URL and captures its FetchFlights JSON when available.
 */
export async function searchUnited(context, { origin, destination, date, cabin }) {
  const page = await context.newPage();
  const capturedPayloads = [];

  page.on("response", async (res) => {
    const url = res.url();
    if (
      res.status() === 200 &&
      (url.includes("FetchFlights") || url.includes("flight/api")) &&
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

  const searchUrl = `https://www.united.com/en/us/fsr/choose-flights?f=${encodeURIComponent(
    origin
  )}&t=${encodeURIComponent(destination)}&d=${encodeURIComponent(
    date
  )}&tt=1&at=1&sc=7&px=1&taxng=1&newHP=True`;

  try {
    const resp = await page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });

    if (resp && (resp.status() === 403 || resp.status() === 429)) {
      return {
        program: "united",
        status: "blocked_by_bot_check",
        message: `United returned HTTP ${resp.status()} (rate-limited or bot-gated). Try HEADLESS=false or checking in your browser.`,
        results: [],
      };
    }

    await page.waitForTimeout(4500);

    const gateReason = await detectBotGate(page);
    if (gateReason) {
      return {
        program: "united",
        status: "blocked_by_bot_check",
        message: `${gateReason}. Stopping without bypassing.`,
        results: [],
      };
    }

    const results = parseUnitedPayloads(capturedPayloads, {
      origin,
      destination,
      date,
      cabinFilter: cabin,
    });

    return {
      program: "united",
      status: "ok",
      message:
        results.length > 0
          ? `Found ${results.length} live United award(s) for ${origin}→${destination} on ${date}`
          : `Page loaded, but no parseable United award JSON was returned for ${date}`,
      results,
    };
  } catch (err) {
    return {
      program: "united",
      status: "error",
      message: err instanceof Error ? err.message : "United search failed",
      results: [],
    };
  } finally {
    await page.close().catch(() => {});
  }
}

function parseUnitedPayloads(payloads, { origin, destination, date, cabinFilter }) {
  const results = [];
  for (const payload of payloads) {
    const trips = payload?.data?.Trips || [];
    for (const trip of trips) {
      for (const flight of trip?.Flights || []) {
        const connections = flight?.Connections || [];
        const stops = connections.length;
        const airlines = Array.from(
          new Set([
            flight?.MarketingCarrier || "UA",
            ...connections.map((c) => c?.MarketingCarrier).filter(Boolean),
          ])
        ).join(",");
        const flightNum = `${flight?.MarketingCarrier || "UA"}${flight?.FlightNumber || ""}`;
        const depTime = String(flight?.DepartDateTime || "").slice(11, 16) || "12:00";
        const arrTime = String(flight?.DestinationDateTime || "").slice(11, 16) || "20:00";
        const durationMin = Number(flight?.TravelMinutesTotal || 480);
        const aircraft = flight?.EquipmentDisclosures?.EquipmentDescription || "United Live";

        for (const prod of flight?.Products || []) {
          const milesPrice = prod?.Prices?.find((p) => p?.Currency === "MILES");
          const taxPrice = prod?.Prices?.find((p) => p?.Currency === "USD");
          const points = Number(milesPrice?.Amount || 0);
          if (!points || points <= 0) continue;

          const cabin = normalizeCabin(prod?.CabinType || prod?.Description);
          if (cabinFilter && cabinFilter !== cabin) continue;

          results.push({
            id: `pw-united-${origin}-${destination}-${cabin}-${date}-${flightNum}-${results.length}`,
            program: "united",
            origin,
            destination,
            departure_date: date,
            departure_time: depTime,
            arrival_time: arrTime,
            duration_minutes: durationMin,
            cabin,
            points,
            taxes_usd: Number(taxPrice?.Amount || 5.6),
            cash_price_usd: estimateCashPrice(cabin),
            seats_available: Math.max(1, Number(prod?.BookingCode?.SeatCount || 1)),
            direct: stops === 0,
            stops,
            airlines,
            flight_numbers: flightNum,
            aircraft,
          });
        }
      }
    }
  }
  return results;
}

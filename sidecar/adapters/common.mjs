/**
 * Shared helpers for OpenAwards Playwright sidecar adapters.
 * Strictly respects anti-bot / CAPTCHA gates: if a site presents a challenge,
 * we immediately stop and report it rather than attempting to bypass or solve it.
 */

const BOT_GATE_PATTERNS = [
  /access denied/i,
  /verify you are human/i,
  /captcha/i,
  /cloudflare/i,
  /attention required/i,
  /pardon our interruption/i,
  /bot detection/i,
  /perimeterx/i,
  /akamai/i,
  /just a moment/i,
];

export async function detectBotGate(page) {
  try {
    const title = await page.title();
    for (const re of BOT_GATE_PATTERNS) {
      if (re.test(title)) {
        return `Anti-bot / verification page detected (title: "${title}")`;
      }
    }
    const bodyText = await page.evaluate(() =>
      (document.body?.innerText || "").slice(0, 1500)
    );
    for (const re of BOT_GATE_PATTERNS) {
      if (re.test(bodyText)) {
        return "Anti-bot / CAPTCHA gate detected on airline page";
      }
    }
  } catch {
    // ignore evaluation errors during navigation
  }
  return null;
}

export function enumerateDates(dateFrom, dateTo, maxDays = 3) {
  const start = new Date(`${dateFrom}T00:00:00Z`);
  const end = new Date(`${dateTo || dateFrom}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return [];
  const dates = [];
  const cur = new Date(start);
  while (cur <= end && dates.length < maxDays) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export function normalizeCabin(raw) {
  const s = String(raw || "").toLowerCase();
  if (s.includes("first") || s === "f") return "first";
  if (s.includes("business") || s.includes("polaris") || s.includes("upper") || s === "j" || s === "c") {
    return "business";
  }
  if (s.includes("premium") || s === "w" || s === "py") return "premium";
  return "economy";
}

export function estimateCashPrice(cabin) {
  if (cabin === "first") return 9500;
  if (cabin === "business") return 4200;
  if (cabin === "premium") return 1650;
  return 780;
}

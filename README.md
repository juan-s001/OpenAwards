# OpenAwards — Free, Self-Hosted Award Flight Search Engine

OpenAwards is a free, locally hosted open-source award flight search engine. It runs on your own machine with a single command (`npm run dev`), stores cached award availability, alerts, transfer bonuses, and points wallet balances in a local SQLite database (`./data/openawards.db`), and supports pluggable airline data providers — including an optional **Local Playwright Sidecar** for on-demand live browser searches.

## Features

- **Instant Explore Table**: SQLite-powered filtering by origin/destination airports or regions, cabin class, loyalty program, transferable credit card currency, max points, nonstop-only, and *"Bookable with my balances"*, plus sweet-spot presets and CPP sorting.
- **Live Route Search**: Search any origin/destination pair across a flexible date range with a cheapest-by-date calendar strip, transparent per-provider status pills (`live`, `cached`, `estimated`), and automatic SQLite caching.
- **Credit Card Transfer & CPP Calculator**: Track your Chase UR, Amex MR, Capital One, Citi TYP, Bilt, and Wells Fargo balances, configure active transfer bonuses (e.g. Amex → Virgin Atlantic +30%), and automatically calculate effective card points and cents-per-point (CPP) value across the entire app.
- **Local Availability Alerts**: Create route/cabin/max-points watchlists with one-click or 5-minute auto-polling and optional Discord, Slack, or custom JSON webhook notifications.
- **Pluggable Data Providers & JSON Import**:
  - **Local Playwright Sidecar (Optional)**: Self-hosted local browser service (`sidecar/`) that runs on-demand live searches against Air Canada Aeroplan, United MileagePlus, and Virgin Atlantic and streams results into SQLite.
  - **Virgin Atlantic Public Checker**: Queries Virgin Atlantic's public reward seat endpoint on demand (gracefully falls back if rate-limited or unsupported on a route).
  - **Local Award Chart Engine**: Zero-key offline engine using great-circle distance and published partner award charts to estimate points pricing for any route (clearly labeled `estimated`).
  - **External Partner Award API (BYOK)**: Optional adapter if you configure a compatible endpoint URL and `PARTNER_AWARDS_API_KEY`.
  - **Direct JSON Import**: Push scraped or custom award JSON directly via `POST /api/import` or the **Providers** tab.

---

## Quick Start (Core App)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. On first launch, OpenAwards automatically creates `./data/openawards.db` and seeds it with ~300 realistic global sweet-spot award itineraries across the next 90 days.

> **Data Provenance Note:** Every flight in OpenAwards is labeled as `live` (returned by a live airline adapter, Playwright sidecar, BYOK API, or manual import), `cached` (stored in local SQLite), or `estimated` (calculated offline from great-circle distance and award charts). You can toggle off the offline award-chart engine in **Providers** (or uncheck *"Include local award-chart estimates"* in **Live Search**) if you only want live/imported inventory.

---

## Optional: Local Playwright Sidecar (Live Browser Search)

Playwright is isolated in [`sidecar/`](./sidecar) so the core Next.js app stays lightweight if you don't need browser automation.

### 1. Install Playwright & Chromium (one-time)
```bash
npm run sidecar:install
```

### 2. Start the Sidecar
Run in a second terminal alongside `npm run dev`:
```bash
# Headless mode (default, listens on http://127.0.0.1:8080)
npm run sidecar

# Or headed mode (opens a visible Chromium window)
npm run sidecar:headed
```

### 3. Enable in OpenAwards
1. Open the **Providers** tab in OpenAwards (`http://localhost:3000`).
2. Locate **Local Playwright Sidecar / Custom Webhook** (`http://localhost:8080/search`).
3. Click **Check Sidecar** to verify the live connection (`/api/providers/sidecar-health`).
4. Toggle it to **Enabled** — future **Live Search** queries will automatically invoke the sidecar and save any discovered live seats into SQLite.

### Sidecar Endpoints & Adapters
- `GET http://127.0.0.1:8080/health` — returns sidecar status, `headless` flag, `playwrightInstalled`, and registered adapters (`aeroplan`, `united`, `virgin_atlantic`).
- `GET http://127.0.0.1:8080/search?origin=LAX&destination=ICN&dateFrom=2027-04-20&dateTo=2027-04-21&cabin=business&programs=aeroplan,united` — runs enabled adapters and returns `{ results, reports, meta }`.

> **Anti-Bot / CAPTCHA Policy:** Airline websites frequently use bot protection (Akamai, Cloudflare, PerimeterX) on automated requests. The sidecar **never** attempts to solve or bypass CAPTCHAs or bot gates. If an airline presents a challenge or returns HTTP 403/429, the adapter immediately stops for that airline and reports `blocked_by_bot_check` in the UI. Running with `npm run sidecar:headed` or checking directly via the airline's booking link in the flight detail modal is recommended when a carrier gates automated traffic.

---

## Optional Environment Variables

### Core App (Next.js)
| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAWARDS_DB_PATH` | `./data/openawards.db` | Custom path for the local SQLite database |
| `AEROLOCAL_ENABLE_LIVE_FETCH` | `true` | Set to `false` for strictly offline/cached operation |
| `PARTNER_AWARDS_API_KEY` | *(unset)* | Optional Bring-Your-Own-Key for a compatible external Partner Award API |
| `ALERT_WEBHOOK_URL` | *(unset)* | Default Discord/Slack/JSON webhook URL for alerts |

### Playwright Sidecar (`sidecar/`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `SIDECAR_PORT` | `8080` | Local port for the Playwright sidecar HTTP server |
| `HEADLESS` | `true` | Set to `false` to launch a visible Chromium window |
| `SIDECAR_MAX_DAYS` | `2` | Max consecutive dates queried per airline per live search (1–5) |

---

## Pushing Data from Your Own Local Scraper

You can push flights from any external Python/Node script straight into OpenAwards' local SQLite cache:

```bash
curl -X POST http://localhost:3000/api/import \
  -H "Content-Type: application/json" \
  -d '[{
    "program": "aeroplan",
    "origin": "SFO",
    "destination": "HND",
    "departure_date": "2027-02-15",
    "cabin": "business",
    "points": 55000,
    "taxes_usd": 62,
    "cash_price_usd": 4900,
    "seats_available": 2,
    "direct": true,
    "airlines": "NH",
    "flight_numbers": "NH007",
    "aircraft": "Boeing 777-300ER (The Room)"
  }]'
```

---

## Hosting & Security Note

OpenAwards is designed for **personal, localhost-only use** (`127.0.0.1`). `package.json` currently targets `next@13.5.6` for Node 18.16 compatibility; if you ever expose an instance beyond `localhost`, upgrade to **Node 20+** and the **latest patched Next.js release** and place it behind authentication.

## Disclaimer & License

OpenAwards is an independent open-source project and is not affiliated with, endorsed by, or sponsored by any airline, loyalty program, or credit card issuer. Award pricing, taxes, and availability change frequently — always verify live seats directly on the airline's website before transferring credit card points. Users are responsible for complying with the Terms of Service of any third-party websites or APIs they query.

Licensed under the [MIT License](./LICENSE).

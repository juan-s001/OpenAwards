# OpenAwards — Free, Self-Hosted Award Flight Search Engine

OpenAwards is a free, locally hosted award flight search engine inspired by **Seats.aero** and **Roame.travel**. It runs on your own machine with a single command (`npm run dev`), stores all cached award availability, alerts, and wallet balances in a local SQLite database (`./data/openawards.db`), and supports pluggable airline data providers.

## Features

- **Seats.aero-style Explore**: Instant SQLite-powered filtering by origin/destination airports or regions, cabin class, loyalty program, transferable credit card currency, max points, nonstop-only, and *"Bookable with my balances"*, plus sweet-spot presets and CPP sorting.
- **Roame-style Live Search**: Search any origin/destination pair across a flexible date range with a cheapest-by-date calendar strip, transparent per-provider status pills (`live`, `cached`, `estimated`), and automatic SQLite caching.
- **Credit Card Transfer & CPP Calculator**: Track your Chase UR, Amex MR, Capital One, Citi TYP, Bilt, and Wells Fargo balances, configure active transfer bonuses (e.g. Amex → Virgin Atlantic +30%), and automatically calculate effective card points and cents-per-point (CPP) value across the entire app.
- **Local Availability Alerts**: Create route/cabin/max-points watchlists with one-click or 5-minute auto-polling and optional Discord, Slack, or custom JSON webhook notifications.
- **Pluggable Data Providers & JSON Import**:
  - **Virgin Atlantic Public Checker**: Queries Virgin Atlantic's public reward seat endpoint on demand (gracefully falls back if rate-limited).
  - **Local Award Chart Engine**: Zero-key offline engine using great-circle distance and published partner award charts for any route.
  - **Seats.aero Partner API (BYOK)**: Optional adapter if you set `SEATS_AERO_API_KEY`.
  - **Custom Local Scraper / Sidecar Webhook**: Point OpenAwards at any local HTTP script (`http://localhost:8080/search`) or push JSON directly to `POST /api/import`.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. On first launch, OpenAwards automatically creates `./data/openawards.db` and seeds it with ~300 realistic global sweet-spot award itineraries across the next 90 days.

## Optional Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAWARDS_DB_PATH` | `./data/openawards.db` | Custom path for the local SQLite database |
| `AEROLOCAL_ENABLE_LIVE_FETCH` | `true` | Set to `false` for strictly offline/cached operation |
| `SEATS_AERO_API_KEY` | *(unset)* | Optional Bring-Your-Own-Key for Seats.aero Partner API |
| `ALERT_WEBHOOK_URL` | *(unset)* | Default Discord/Slack/JSON webhook URL for alerts |

## Pushing Data from Your Own Local Scraper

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

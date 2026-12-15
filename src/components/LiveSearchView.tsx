"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Calendar,
  Loader2,
  Plane,
  Radio,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { AIRPORTS } from "@/lib/airports";
import {
  AIRLINE_NAMES,
  calculateCpp,
  getDealRating,
  getTransferOptions,
  LOYALTY_PROGRAMS,
} from "@/lib/programs";
import { AwardAvailability, CabinClass, TransferBonus } from "@/lib/types";
import { formatDuration } from "./AwardDetailModal";

interface ProviderReport {
  providerId: string;
  providerName: string;
  status: "ok" | "fallback" | "error";
  message: string;
}

interface Props {
  onSelectAward: (award: AwardAvailability) => void;
}

export default function LiveSearchView({ onSelectAward }: Props) {
  const defaultFrom = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  }, []);
  const defaultTo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 20);
    return d.toISOString().slice(0, 10);
  }, []);

  const [origin, setOrigin] = useState("JFK");
  const [destination, setDestination] = useState("HND");
  const [dateFrom, setDateFrom] = useState(defaultFrom);
  const [dateTo, setDateTo] = useState(defaultTo);
  const [cabin, setCabin] = useState<CabinClass | "">("business");
  const [directOnly, setDirectOnly] = useState(false);
  const [includeEstimated, setIncludeEstimated] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<AwardAvailability[]>([]);
  const [bonuses, setBonuses] = useState<TransferBonus[]>([]);
  const [reports, setReports] = useState<ProviderReport[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError("");
    setSelectedDate("");
    try {
      const res = await fetch("/api/live-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          dateFrom,
          dateTo,
          cabin,
          directOnly,
          includeEstimated,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Live search failed");
        return;
      }
      setResults(data.results || []);
      setBonuses(data.bonuses || []);
      setReports(data.providerReports || []);
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  // Flexible dates calendar strip
  const dateSummary = useMemo(() => {
    const map = new Map<string, { minPoints: number; count: number }>();
    for (const r of results) {
      const prev = map.get(r.departure_date);
      if (!prev) {
        map.set(r.departure_date, { minPoints: r.points, count: 1 });
      } else {
        map.set(r.departure_date, {
          minPoints: Math.min(prev.minPoints, r.points),
          count: prev.count + 1,
        });
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [results]);

  const displayedResults = useMemo(() => {
    if (!selectedDate) return results;
    return results.filter((r) => r.departure_date === selectedDate);
  }, [results, selectedDate]);

  return (
    <div className="space-y-5">
      {/* Roame-style Search Box */}
      <form
        onSubmit={runSearch}
        className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Radio className="h-4 w-4 text-sky-400" />
              Live & On-Demand Route Search
            </h2>
            <p className="text-xs text-slate-400">
              Queries enabled airline adapters & your local SQLite cache, then saves newly discovered flights automatically.
            </p>
          </div>
        </div>

        <datalist id="airport-list">
          {AIRPORTS.map((a) => (
            <option key={a.code} value={a.code}>
              {a.city} — {a.name} ({a.country})
            </option>
          ))}
        </datalist>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium uppercase text-slate-400">
              From
            </label>
            <input
              list="airport-list"
              value={origin}
              onChange={(e) => setOrigin(e.target.value.toUpperCase())}
              maxLength={3}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base font-bold uppercase text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end justify-center md:col-span-1">
            <button
              type="button"
              onClick={() => {
                setOrigin(destination);
                setDestination(origin);
              }}
              className="mb-0.5 rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-400 hover:border-sky-500 hover:text-white"
              title="Swap airports"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium uppercase text-slate-400">
              To
            </label>
            <input
              list="airport-list"
              value={destination}
              onChange={(e) => setDestination(e.target.value.toUpperCase())}
              maxLength={3}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base font-bold uppercase text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium uppercase text-slate-400">
              Start Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium uppercase text-slate-400">
              End Date (up to 7d)
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching Adapters...
                </>
              ) : (
                <>
                  <Plane className="h-4 w-4" />
                  Search Flights
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-3">
          <select
            value={cabin}
            onChange={(e) => setCabin(e.target.value as CabinClass | "")}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="">All Cabins</option>
            <option value="economy">Economy</option>
            <option value="premium">Premium Economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={directOnly}
              onChange={(e) => setDirectOnly(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-sky-500"
            />
            Nonstop only
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={includeEstimated}
              onChange={(e) => setIncludeEstimated(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-amber-500"
            />
            Include local award-chart estimates when live APIs are unavailable
          </label>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
      </form>

      {/* Provider Provenance Banner */}
      {reports.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {reports.map((rep) => (
            <div
              key={rep.providerId}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs"
            >
              {rep.status === "ok" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span className="font-semibold text-slate-200">{rep.providerName}:</span>
              <span className="text-slate-400">{rep.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Flexible Dates Calendar Strip */}
      {dateSummary.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-sky-400" />
              Cheapest by Date
            </span>
            {selectedDate && (
              <button
                onClick={() => setSelectedDate("")}
                className="text-xs text-sky-400 hover:underline"
              >
                Show all dates
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {dateSummary.map(([date, info]) => {
              const active = selectedDate === date;
              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(active ? "" : date)}
                  className={`min-w-[115px] rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-sky-400 bg-sky-500/20"
                      : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                  }`}
                >
                  <div className="text-xs font-medium text-slate-300">{date}</div>
                  <div className="mt-0.5 text-sm font-bold text-white">
                    {(info.minPoints / 1000).toFixed(1).replace(/\.0$/, "")}k pts
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {info.count} option{info.count > 1 ? "s" : ""}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Roame-style Flight Cards */}
      {hasSearched && displayedResults.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-sm text-slate-400">
          No flights found for {origin} → {destination} in that window. Try enabling award-chart estimates or widening the date range.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {displayedResults.map((item) => {
            const prog = LOYALTY_PROGRAMS[item.program];
            const cpp = calculateCpp(item.cash_price_usd, item.points, item.taxes_usd);
            const deal = getDealRating(cpp);
            const transfers = getTransferOptions(item.program, item.points, bonuses);
            const best = transfers[0];
            const airlineName = AIRLINE_NAMES[item.airlines.split(",")[0]] || item.airlines;

            return (
              <div
                key={item.id}
                onClick={() => onSelectAward(item)}
                className="group cursor-pointer rounded-2xl border border-slate-800 bg-slate-900/80 p-4 transition hover:border-sky-500/40 hover:bg-slate-900"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  {/* Left: Times & Route */}
                  <div className="flex items-center gap-4">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: `${prog?.color || "#0ea5e9"}33`, border: `1px solid ${prog?.color || "#0ea5e9"}66` }}
                    >
                      {item.airlines.split(",")[0]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white">
                          {item.departure_time} {item.origin}
                        </span>
                        <span className="text-xs text-slate-500">── {formatDuration(item.duration_minutes)} ──</span>
                        <span className="text-base font-bold text-white">
                          {item.arrival_time} {item.destination}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-medium text-slate-300">{item.departure_date}</span>
                        <span>·</span>
                        <span>{airlineName} {item.flight_numbers}</span>
                        <span>·</span>
                        <span>{item.aircraft}</span>
                        <span>·</span>
                        <span className={item.direct ? "text-emerald-400" : "text-slate-400"}>
                          {item.direct ? "Nonstop" : `${item.stops} stop`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Points, Transfer & Deal */}
                  <div className="flex flex-wrap items-center gap-4 md:justify-end">
                    <div className="text-left md:text-right">
                      <div className="flex items-center gap-1.5 md:justify-end">
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold uppercase text-sky-300">
                          {item.cabin}
                        </span>
                        <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${deal.className}`}>
                          {cpp}¢/pt
                        </span>
                        <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] capitalize text-slate-400">
                          {item.source}
                        </span>
                      </div>
                      {best && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-amber-300 md:justify-end">
                          <Sparkles className="h-3 w-3" />
                          {best.effectiveCardPoints.toLocaleString()} {best.shortName}
                          {best.bonusPercent > 0 ? ` (+${best.bonusPercent}% bonus)` : ""}
                        </div>
                      )}
                    </div>

                    <div className="min-w-[145px] rounded-xl border border-slate-800 bg-slate-950/90 px-4 py-2.5 text-right">
                      <div className="text-lg font-extrabold text-white">
                        {item.points.toLocaleString()}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          {prog?.currency || "pts"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        + ${item.taxes_usd.toFixed(0)} · {prog?.shortName}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

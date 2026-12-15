"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { REGIONS } from "@/lib/airports";
import {
  AIRLINE_NAMES,
  calculateCpp,
  CARD_PROGRAMS,
  getDealRating,
  getTransferOptions,
  LOYALTY_PROGRAMS,
} from "@/lib/programs";
import {
  AwardAvailability,
  CabinClass,
  CardProgramId,
  LoyaltyProgramId,
  Region,
  TransferBonus,
  UserPointBalance,
} from "@/lib/types";
import { formatDuration } from "./AwardDetailModal";

interface Props {
  onSelectAward: (award: AwardAvailability) => void;
  onStatsUpdate?: (stats: {
    totalAwards: number;
    routesCount: number;
    activeAlerts: number;
    unreadEvents: number;
  }) => void;
}

const CABIN_BADGE: Record<CabinClass, string> = {
  economy: "bg-slate-800 text-slate-200 border-slate-700",
  premium: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  business: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  first: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30",
};

const SOURCE_BADGE: Record<string, string> = {
  live: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  cached: "bg-slate-800 text-slate-300 border-slate-700",
  estimated: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

export default function ExploreView({ onSelectAward, onStatsUpdate }: Props) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originRegion, setOriginRegion] = useState<Region | "">("");
  const [destinationRegion, setDestinationRegion] = useState<Region | "">("");
  const [cabin, setCabin] = useState<CabinClass | "">("");
  const [program, setProgram] = useState<LoyaltyProgramId | "">("");
  const [cardProgram, setCardProgram] = useState<CardProgramId | "">("");
  const [maxPoints, setMaxPoints] = useState<string>("");
  const [directOnly, setDirectOnly] = useState(false);
  const [affordableOnly, setAffordableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"points" | "date" | "cpp" | "taxes" | "duration">("points");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [items, setItems] = useState<AwardAvailability[]>([]);
  const [total, setTotal] = useState(0);
  const [bonuses, setBonuses] = useState<TransferBonus[]>([]);
  const [balances, setBalances] = useState<UserPointBalance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (origin.trim()) sp.set("origin", origin.trim());
        if (destination.trim()) sp.set("destination", destination.trim());
        if (originRegion) sp.set("originRegion", originRegion);
        if (destinationRegion) sp.set("destinationRegion", destinationRegion);
        if (cabin) sp.set("cabin", cabin);
        if (program) sp.set("program", program);
        if (cardProgram) sp.set("cardProgram", cardProgram);
        if (maxPoints) sp.set("maxPoints", maxPoints);
        if (directOnly) sp.set("directOnly", "true");
        sp.set("sortBy", sortBy);
        sp.set("sortDir", sortDir);
        sp.set("limit", "150");

        const res = await fetch(`/api/explore?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setBonuses(data.bonuses || []);
        setBalances(data.balances || []);
        if (data.stats && onStatsUpdate) onStatsUpdate(data.stats);
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    origin,
    destination,
    originRegion,
    destinationRegion,
    cabin,
    program,
    cardProgram,
    maxPoints,
    directOnly,
    sortBy,
    sortDir,
    onStatsUpdate,
  ]);

  const balanceMap = useMemo(
    () => Object.fromEntries(balances.map((b) => [b.card_program, b.points])),
    [balances]
  );

  const visibleItems = useMemo(() => {
    if (!affordableOnly) return items;
    return items.filter((item) => {
      const opts = getTransferOptions(item.program, item.points, bonuses);
      return opts.some((o) => (balanceMap[o.cardProgram] ?? 0) >= o.effectiveCardPoints);
    });
  }, [items, affordableOnly, bonuses, balanceMap]);

  const resetFilters = () => {
    setOrigin("");
    setDestination("");
    setOriginRegion("");
    setDestinationRegion("");
    setCabin("");
    setProgram("");
    setCardProgram("");
    setMaxPoints("");
    setDirectOnly(false);
    setAffordableOnly(false);
    setSortBy("points");
    setSortDir("asc");
  };

  const applyPreset = (preset: string) => {
    resetFilters();
    if (preset === "tokyo_j") {
      setOriginRegion("North America");
      setDestination("HND,NRT");
      setCabin("business");
      setDirectOnly(true);
    } else if (preset === "europe_50k") {
      setOriginRegion("North America");
      setDestinationRegion("Europe");
      setCabin("business");
      setMaxPoints("55000");
    } else if (preset === "qsuites") {
      setDestinationRegion("Middle East");
      setCabin("business");
    } else if (preset === "unicorns") {
      setSortBy("cpp");
      setSortDir("desc");
    } else if (preset === "first") {
      setCabin("first");
    }
  };

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir(col === "cpp" ? "desc" : "asc");
    }
  };

  return (
    <div className="space-y-4">
      {/* Quick Sweet-Spot Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-1">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Sweet Spots:
        </span>
        {[
          { id: "tokyo_j", label: "US → Tokyo Business" },
          { id: "europe_50k", label: "Europe Business ≤ 55k" },
          { id: "qsuites", label: "Middle East / Qsuites" },
          { id: "first", label: "First Class" },
          { id: "unicorns", label: "Highest CPP Deals" },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => applyPreset(p.id)}
            className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-200"
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={resetFilters}
          className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Origin Airport(s)
            </label>
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="JFK, SFO..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Dest Airport(s)
            </label>
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="HND, CDG..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Origin Region
            </label>
            <select
              value={originRegion}
              onChange={(e) => setOriginRegion(e.target.value as Region | "")}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">Any Region</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Dest Region
            </label>
            <select
              value={destinationRegion}
              onChange={(e) => setDestinationRegion(e.target.value as Region | "")}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">Any Region</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Cabin
            </label>
            <select
              value={cabin}
              onChange={(e) => setCabin(e.target.value as CabinClass | "")}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">All Cabins</option>
              <option value="economy">Economy</option>
              <option value="premium">Premium Economy</option>
              <option value="business">Business</option>
              <option value="first">First</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Max Points
            </label>
            <input
              type="number"
              step={5000}
              value={maxPoints}
              onChange={(e) => setMaxPoints(e.target.value)}
              placeholder="e.g. 75000"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value as LoyaltyProgramId | "")}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="">All Loyalty Programs</option>
              {Object.values(LOYALTY_PROGRAMS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={cardProgram}
            onChange={(e) => setCardProgram(e.target.value as CardProgramId | "")}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="">All Transferable Points</option>
            {Object.values(CARD_PROGRAMS).map((c) => (
              <option key={c.id} value={c.id}>
                Transfers from {c.shortName}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={directOnly}
              onChange={(e) => setDirectOnly(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-sky-500"
            />
            Nonstop only
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={affordableOnly}
              onChange={(e) => setAffordableOnly(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-emerald-500"
            />
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
            Bookable with my balances
          </label>

          <div className="ml-auto text-xs text-slate-400">
            Showing <span className="font-semibold text-white">{visibleItems.length}</span> of{" "}
            <span className="font-semibold text-white">{total}</span> matching awards
          </div>
        </div>
      </div>

      {/* Seats.aero-style Instant Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Route & Airline</th>
                <th className="px-4 py-3">
                  <button
                    onClick={() => toggleSort("date")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Date
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Cabin</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">
                  <button
                    onClick={() => toggleSort("points")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Points & Taxes
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Best Card Transfer</th>
                <th className="px-4 py-3">
                  <button
                    onClick={() => toggleSort("cpp")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Value (CPP)
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Querying local SQLite index...
                  </td>
                </tr>
              ) : visibleItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Search className="mx-auto mb-2 h-6 w-6 text-slate-600" />
                    No cached awards match those filters. Try widening filters or running a{" "}
                    <span className="text-sky-400">Live Search</span>.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => {
                  const prog = LOYALTY_PROGRAMS[item.program];
                  const cpp = calculateCpp(item.cash_price_usd, item.points, item.taxes_usd);
                  const deal = getDealRating(cpp);
                  const transfers = getTransferOptions(item.program, item.points, bonuses);
                  const bestTransfer = transfers[0];
                  const airlineName = AIRLINE_NAMES[item.airlines.split(",")[0]] || item.airlines;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelectAward(item)}
                      className="cursor-pointer transition hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-white">
                          <span>{item.origin}</span>
                          <span className="text-slate-500">→</span>
                          <span>{item.destination}</span>
                          {item.direct ? (
                            <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                              Direct
                            </span>
                          ) : (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                              {item.stops} stop
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {airlineName} {item.flight_numbers} · {formatDuration(item.duration_minutes)} ·{" "}
                          {item.seats_available} seat{item.seats_available > 1 ? "s" : ""}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium text-slate-200">{item.departure_date}</div>
                        <div className="text-xs text-slate-500">
                          {item.departure_time} – {item.arrival_time}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${CABIN_BADGE[item.cabin]}`}
                        >
                          {item.cabin}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: prog?.color || "#38bdf8" }}
                          />
                          <span className="font-medium text-slate-200">
                            {prog?.shortName || item.program}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-bold text-white">
                          {item.points.toLocaleString()}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {prog?.currency || "pts"}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">
                          + ${item.taxes_usd.toFixed(0)} taxes
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {bestTransfer ? (
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                              <span>{bestTransfer.shortName}</span>
                              {bestTransfer.bonusPercent > 0 && (
                                <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[10px] font-bold text-amber-300">
                                  +{bestTransfer.bonusPercent}%
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">
                              {bestTransfer.effectiveCardPoints.toLocaleString()} card pts
                              {(balanceMap[bestTransfer.cardProgram] ?? 0) >=
                                bestTransfer.effectiveCardPoints && (
                                <CheckCircle2 className="ml-1 inline h-3 w-3 text-emerald-400" />
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Direct miles only</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${deal.className}`}
                        >
                          {cpp}¢ · {deal.label}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            SOURCE_BADGE[item.source] || SOURCE_BADGE.cached
                          }`}
                        >
                          {item.source}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

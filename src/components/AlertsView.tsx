"use client";

import React, { useEffect, useState } from "react";
import { Bell, Play, Plus, Trash2, CheckCircle2, Loader2, Webhook } from "lucide-react";
import { LOYALTY_PROGRAMS } from "@/lib/programs";
import { AlertEvent, AlertRule, CabinClass, LoyaltyProgramId } from "@/lib/types";

interface Props {
  prefill?: {
    origin: string;
    destination: string;
    cabin: CabinClass | "";
    max_points: number;
    program: LoyaltyProgramId | "";
  } | null;
  onClearPrefill?: () => void;
}

export default function AlertsView({ prefill, onClearPrefill }: Props) {
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [running, setRunning] = useState(false);
  const [autoPoll, setAutoPoll] = useState(false);
  const [runSummary, setRunSummary] = useState("");

  // Form state
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [cabin, setCabin] = useState<CabinClass | "">("business");
  const [program, setProgram] = useState<LoyaltyProgramId | "">("");
  const [maxPoints, setMaxPoints] = useState(75000);
  const [directOnly, setDirectOnly] = useState(true);
  const [webhookUrl, setWebhookUrl] = useState("");

  const loadAlerts = async () => {
    const res = await fetch("/api/alerts");
    if (!res.ok) return;
    const data = await res.json();
    setAlerts(data.alerts || []);
    setEvents(data.events || []);
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  useEffect(() => {
    if (prefill) {
      setOrigin(prefill.origin);
      setDestination(prefill.destination);
      setCabin(prefill.cabin);
      setMaxPoints(prefill.max_points);
      setProgram(prefill.program);
      setName(
        `${prefill.origin || "ANY"} → ${prefill.destination || "ANY"} ${
          prefill.cabin || ""
        } (≤ ${(prefill.max_points / 1000).toFixed(0)}k)`
      );
      if (onClearPrefill) onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const runCheck = async () => {
    setRunning(true);
    setRunSummary("");
    try {
      const res = await fetch("/api/alerts/run", { method: "POST" });
      if (!res.ok) return;
      const data = await res.json();
      setAlerts(data.alerts || []);
      setEvents(data.events || []);
      if (data.summary) {
        setRunSummary(
          `Checked ${data.summary.checkedAlerts} active alerts · ${data.summary.newMatches} new match(es) · ${data.summary.webhooksSent} webhook(s) sent`
        );
      }
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (!autoPoll) return;
    const interval = setInterval(() => {
      runCheck();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [autoPoll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name || `${origin || "ANY"} → ${destination || "ANY"}`,
        origin,
        destination,
        cabin,
        program,
        max_points: maxPoints,
        direct_only: directOnly,
        min_seats: 1,
        webhook_url: webhookUrl,
      }),
    });
    if (res.ok) {
      setName("");
      setOrigin("");
      setDestination("");
      setWebhookUrl("");
      await loadAlerts();
    }
  };

  const handleToggle = async (id: number, active: boolean) => {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active }),
    });
    await loadAlerts();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    await loadAlerts();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Create Alert + Active Rules */}
      <div className="space-y-6 lg:col-span-6">
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl"
        >
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
            <Bell className="h-5 w-5 text-amber-400" />
            Create Availability Alert
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Alert Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. JFK → Tokyo Business under 60k"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Origin (blank = any)
              </label>
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                placeholder="JFK"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Destination (blank = any)
              </label>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value.toUpperCase())}
                placeholder="HND"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Cabin
              </label>
              <select
                value={cabin}
                onChange={(e) => setCabin(e.target.value as CabinClass | "")}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">Any Cabin</option>
                <option value="economy">Economy</option>
                <option value="premium">Premium Economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Max Points
              </label>
              <input
                type="number"
                step={5000}
                value={maxPoints}
                onChange={(e) => setMaxPoints(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Loyalty Program (optional)
              </label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value as LoyaltyProgramId | "")}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">Any Loyalty Program</option>
                {Object.values(LOYALTY_PROGRAMS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] uppercase text-slate-400">
                <Webhook className="h-3 w-3" />
                Discord / Slack / Custom Webhook URL (optional)
              </label>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://discord.com/api/webhooks/..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={directOnly}
                onChange={(e) => setDirectOnly(e.target.checked)}
                className="rounded border-slate-600 bg-slate-900 text-sky-500"
              />
              Nonstop flights only
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Alert
            </button>
          </div>
        </form>

        {/* Active Alerts List */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-white">
              Watchlist ({alerts.length})
            </h3>
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={autoPoll}
                  onChange={(e) => setAutoPoll(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-emerald-500"
                />
                Auto-check (5m)
              </label>
              <button
                onClick={runCheck}
                disabled={running}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Run Check Now
              </button>
            </div>
          </div>

          {runSummary && (
            <div className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {runSummary}
            </div>
          )}

          <div className="space-y-2.5">
            {alerts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm">{a.name}</span>
                    {!a.active && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                        Paused
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {a.origin || "ANY"} → {a.destination || "ANY"} ·{" "}
                    {a.cabin ? a.cabin.toUpperCase() : "Any cabin"} · ≤{" "}
                    {a.max_points.toLocaleString()} pts
                    {a.direct_only ? " · Direct" : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggle(a.id, !a.active)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      a.active
                        ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {a.active ? "Active" : "Paused"}
                  </button>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Triggered Alert Feed */}
      <div className="lg:col-span-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Matched Availability Feed ({events.length})
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Click &ldquo;Run Check Now&rdquo; to scan your local SQLite cache against all active alert rules and fire configured webhooks.
          </p>

          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center text-xs text-slate-500">
              No alert matches recorded yet. Click <span className="text-emerald-400 font-semibold">Run Check Now</span> to evaluate your watchlist.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-300">
                      {ev.alert_name || `Alert #${ev.alert_id}`}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                      webhook: {ev.webhook_status}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-white">
                    {ev.summary}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    Matched {new Date(ev.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

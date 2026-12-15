"use client";

import React, { useEffect, useState } from "react";
import { Plug, Upload, CheckCircle2, AlertTriangle, Clock, Save, Activity } from "lucide-react";
import { ProviderConfig } from "@/lib/types";

export default function ProvidersView() {
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [envStatus, setEnvStatus] = useState({
    liveFetchEnabled: true,
    hasPartnerApiKey: false,
    hasDefaultWebhook: false,
  });
  const [editingUrls, setEditingUrls] = useState<Record<string, string>>({});
  const [sidecarHealth, setSidecarHealth] = useState<{
    checked: boolean;
    reachable: boolean;
    detail: string;
  }>({ checked: false, reachable: false, detail: "" });
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(
      [
        {
          program: "aeroplan",
          origin: "SFO",
          destination: "NRT",
          departure_date: new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10),
          cabin: "business",
          points: 55000,
          taxes_usd: 64,
          cash_price_usd: 4900,
          seats_available: 2,
          direct: true,
          airlines: "NH",
          flight_numbers: "NH007",
          aircraft: "Boeing 777-300ER (The Room)",
        },
      ],
      null,
      2
    )
  );
  const [importMsg, setImportMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/providers");
    if (!res.ok) return;
    const data = await res.json();
    setProviders(data.providers || []);
    if (data.envStatus) setEnvStatus(data.envStatus);
    const urls: Record<string, string> = {};
    for (const p of data.providers || []) {
      urls[p.id] = p.endpoint_url || "";
    }
    setEditingUrls(urls);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleProvider = async (id: string, enabled: boolean) => {
    const res = await fetch("/api/providers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setProviders(data.providers || []);
    }
  };

  const saveUrl = async (id: string) => {
    const res = await fetch("/api/providers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, endpoint_url: editingUrls[id] || "" }),
    });
    if (res.ok) {
      const data = await res.json();
      setProviders(data.providers || []);
    }
  };

  const checkSidecarHealth = async (url: string) => {
    setSidecarHealth({ checked: true, reachable: false, detail: "Checking..." });
    try {
      const res = await fetch(
        `/api/providers/sidecar-health?url=${encodeURIComponent(url || "http://localhost:8080/search")}`
      );
      const data = await res.json();
      if (data.reachable) {
        const adapters = Array.isArray(data.health?.adapters)
          ? data.health.adapters.join(", ")
          : "ready";
        setSidecarHealth({
          checked: true,
          reachable: true,
          detail: `Connected (${data.health?.headless ? "headless" : "headed"} · adapters: ${adapters})`,
        });
      } else {
        setSidecarHealth({
          checked: true,
          reachable: false,
          detail: data.error || "Not reachable",
        });
      }
    } catch {
      setSidecarHealth({
        checked: true,
        reachable: false,
        detail: "Failed to reach sidecar health endpoint",
      });
    }
  };

  const handleImport = async () => {
    setImportMsg("");
    try {
      const parsed = JSON.parse(jsonInput);
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportMsg(`Error: ${data.error}`);
      } else {
        setImportMsg(`Imported ${data.imported} flight(s) into local SQLite cache!`);
      }
    } catch (err) {
      setImportMsg(`Invalid JSON: ${err instanceof Error ? err.message : "parse error"}`);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Pluggable Adapters */}
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
            <Plug className="h-5 w-5 text-sky-400" />
            Pluggable Data Providers
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            OpenAwards runs 100% locally. Enable public checkers, the offline award-chart engine, a BYOK partner API, or your own local scraper sidecar.
          </p>

          <div className="mb-4 flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-slate-300">
              Live HTTP Fetch:{" "}
              <strong className={envStatus.liveFetchEnabled ? "text-emerald-400" : "text-amber-400"}>
                {envStatus.liveFetchEnabled ? "Enabled" : "Disabled"}
              </strong>
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-slate-300">
              PARTNER_AWARDS_API_KEY:{" "}
              <strong className={envStatus.hasPartnerApiKey ? "text-emerald-400" : "text-slate-500"}>
                {envStatus.hasPartnerApiKey ? "Configured" : "Not set"}
              </strong>
            </span>
          </div>

          <div className="space-y-3">
            {providers.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">{p.name}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                        {p.mode.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{p.description}</p>
                  </div>
                  <button
                    onClick={() => toggleProvider(p.id, !p.enabled)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      p.enabled
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {p.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>

                {(p.mode === "custom_webhook" || p.mode === "public_api" || p.mode === "partner_api") && (
                  <div className="mt-3 flex gap-2">
                    <input
                      value={editingUrls[p.id] ?? ""}
                      onChange={(e) =>
                        setEditingUrls((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="http://localhost:8080/search"
                      className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      onClick={() => saveUrl(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save
                    </button>
                    {p.mode === "custom_webhook" && (
                      <button
                        onClick={() => checkSidecarHealth(editingUrls[p.id] || p.endpoint_url)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-300 hover:bg-sky-500/20"
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Check Sidecar
                      </button>
                    )}
                  </div>
                )}

                {p.mode === "custom_webhook" && sidecarHealth.checked && (
                  <div
                    className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                      sidecarHealth.reachable
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {sidecarHealth.detail}
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
                  {p.last_status === "ok" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : p.last_status === "idle" ? (
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{p.last_message || "Ready"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: JSON Importer for Custom Local Scrapers */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
            <Upload className="h-5 w-5 text-emerald-400" />
            Import Custom Award JSON
          </h2>
          <p className="mb-3 text-xs text-slate-400">
            Push scraped or manually found award seats directly into your local SQLite index via UI or{" "}
            <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-300">POST /api/import</code>.
          </p>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            rows={14}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              onClick={handleImport}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Upload className="h-3.5 w-3.5" />
              Import into SQLite
            </button>
            {importMsg && (
              <span className="text-xs text-emerald-300">{importMsg}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

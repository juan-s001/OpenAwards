"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Calculator,
  Compass,
  Database,
  Plane,
  Plug,
  Radio,
} from "lucide-react";
import AlertsView from "@/components/AlertsView";
import AwardDetailModal from "@/components/AwardDetailModal";
import CalculatorView from "@/components/CalculatorView";
import ExploreView from "@/components/ExploreView";
import LiveSearchView from "@/components/LiveSearchView";
import ProvidersView from "@/components/ProvidersView";
import {
  AwardAvailability,
  CabinClass,
  LoyaltyProgramId,
  TransferBonus,
  UserPointBalance,
} from "@/lib/types";

type TabId = "explore" | "live" | "calculator" | "alerts" | "providers";

export default function HomePage() {
  const [tab, setTab] = useState<TabId>("explore");
  const [selectedAward, setSelectedAward] = useState<AwardAvailability | null>(null);
  const [bonuses, setBonuses] = useState<TransferBonus[]>([]);
  const [balances, setBalances] = useState<UserPointBalance[]>([]);
  const [stats, setStats] = useState({
    totalAwards: 0,
    routesCount: 0,
    activeAlerts: 0,
    unreadEvents: 0,
  });
  const [alertPrefill, setAlertPrefill] = useState<{
    origin: string;
    destination: string;
    cabin: CabinClass | "";
    max_points: number;
    program: LoyaltyProgramId | "";
  } | null>(null);

  useEffect(() => {
    fetch("/api/bonuses")
      .then((r) => r.json())
      .then((d) => {
        setBonuses(d.bonuses || []);
        setBalances(d.balances || []);
      })
      .catch(() => {});
  }, [tab]);

  const handleCreateAlertFromAward = (award: AwardAvailability) => {
    setAlertPrefill({
      origin: award.origin,
      destination: award.destination,
      cabin: award.cabin,
      max_points: award.points,
      program: award.program,
    });
    setTab("alerts");
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "explore", label: "Explore", icon: <Compass className="h-4 w-4" /> },
    { id: "live", label: "Live Search", icon: <Radio className="h-4 w-4" /> },
    { id: "calculator", label: "Transfer & Wallet", icon: <Calculator className="h-4 w-4" /> },
    {
      id: "alerts",
      label: "Alerts",
      icon: <Bell className="h-4 w-4" />,
      badge: stats.activeAlerts > 0 ? stats.activeAlerts : undefined,
    },
    { id: "providers", label: "Providers", icon: <Plug className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-lg shadow-sky-500/20">
              <Plane className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  OpenAwards
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                  Self-Hosted · Free
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Local Award Flight Engine (Seats.aero + Roame style)
              </p>
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-sky-500 text-slate-950 shadow"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] ${
                        active ? "bg-slate-950/20 text-slate-950" : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Local SQLite Status Pill */}
          <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 xl:flex">
            <Database className="h-3.5 w-3.5 text-sky-400" />
            <span>
              <strong className="text-white">{stats.totalAwards}</strong> awards ·{" "}
              <strong className="text-white">{stats.routesCount}</strong> routes
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === "explore" && (
          <ExploreView
            onSelectAward={setSelectedAward}
            onStatsUpdate={setStats}
          />
        )}
        {tab === "live" && <LiveSearchView onSelectAward={setSelectedAward} />}
        {tab === "calculator" && <CalculatorView />}
        {tab === "alerts" && (
          <AlertsView
            prefill={alertPrefill}
            onClearPrefill={() => setAlertPrefill(null)}
          />
        )}
        {tab === "providers" && <ProvidersView />}
      </main>

      {/* Flight Detail & Transfer Breakdown Modal */}
      <AwardDetailModal
        award={selectedAward}
        bonuses={bonuses}
        balances={balances}
        onClose={() => setSelectedAward(null)}
        onCreateAlert={handleCreateAlertFromAward}
      />
    </div>
  );
}

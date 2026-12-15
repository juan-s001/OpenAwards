"use client";

import React, { useEffect, useState } from "react";
import { Calculator, Plus, Trash2, Wallet, Sparkles, Check } from "lucide-react";
import {
  calculateCpp,
  CARD_PROGRAMS,
  getDealRating,
  getTransferOptions,
  LOYALTY_PROGRAMS,
} from "@/lib/programs";
import {
  CardProgramId,
  LoyaltyProgramId,
  TransferBonus,
  UserPointBalance,
} from "@/lib/types";

export default function CalculatorView() {
  const [bonuses, setBonuses] = useState<TransferBonus[]>([]);
  const [balances, setBalances] = useState<UserPointBalance[]>([]);
  const [savedNotice, setSavedNotice] = useState("");

  // Interactive CPP calculator state
  const [calcProgram, setCalcProgram] = useState<LoyaltyProgramId>("virgin_atlantic");
  const [calcPoints, setCalcPoints] = useState(52500);
  const [calcTaxes, setCalcTaxes] = useState(265);
  const [calcCash, setCalcCash] = useState(5400);

  // Add bonus form state
  const [newBonusCard, setNewBonusCard] = useState<CardProgramId>("amex_mr");
  const [newBonusLoyalty, setNewBonusLoyalty] = useState<LoyaltyProgramId>("aeroplan");
  const [newBonusPct, setNewBonusPct] = useState(20);

  const loadData = async () => {
    const res = await fetch("/api/bonuses");
    if (!res.ok) return;
    const data = await res.json();
    setBonuses(data.bonuses || []);
    setBalances(data.balances || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveBalance = async (card_program: CardProgramId, points: number) => {
    setBalances((prev) =>
      prev.map((b) => (b.card_program === card_program ? { ...b, points } : b))
    );
    await fetch("/api/bonuses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "balance", card_program, points }),
    });
    setSavedNotice("Wallet saved");
    setTimeout(() => setSavedNotice(""), 1800);
  };

  const addBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/bonuses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "bonus",
        card_program: newBonusCard,
        loyalty_program: newBonusLoyalty,
        bonus_percent: newBonusPct,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setBonuses(data.bonuses || []);
    }
  };

  const removeBonus = async (id: number) => {
    const res = await fetch(`/api/bonuses?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      setBonuses(data.bonuses || []);
    }
  };

  const cpp = calculateCpp(calcCash, calcPoints, calcTaxes);
  const deal = getDealRating(cpp);
  const transferOpts = getTransferOptions(calcProgram, calcPoints, bonuses);
  const balanceMap = Object.fromEntries(balances.map((b) => [b.card_program, b.points]));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: CPP & Transfer Calculator */}
      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Calculator className="h-5 w-5 text-sky-400" />
              Points Value (CPP) & Transfer Optimizer
            </h2>
            <span className={`rounded-full border px-3 py-1 text-xs font-bold ${deal.className}`}>
              {cpp}¢ / pt · {deal.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Loyalty Program
              </label>
              <select
                value={calcProgram}
                onChange={(e) => setCalcProgram(e.target.value as LoyaltyProgramId)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {Object.values(LOYALTY_PROGRAMS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Award Points
              </label>
              <input
                type="number"
                step={1000}
                value={calcPoints}
                onChange={(e) => setCalcPoints(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Taxes (USD)
              </label>
              <input
                type="number"
                value={calcTaxes}
                onChange={(e) => setCalcTaxes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-4">
              <label className="mb-1 block text-[11px] uppercase text-slate-400">
                Comparable Cash Fare (USD): <span className="text-white font-semibold">${calcCash.toLocaleString()}</span>
              </label>
              <input
                type="range"
                min={200}
                max={15000}
                step={50}
                value={calcCash}
                onChange={(e) => setCalcCash(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>
          </div>

          <div className="mt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Cheapest Card Transfers to {LOYALTY_PROGRAMS[calcProgram]?.name}
            </h3>
            {transferOpts.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
                No major transferable bank currencies partner 1:1 with this program.
              </div>
            ) : (
              <div className="space-y-2">
                {transferOpts.map((opt) => {
                  const bal = balanceMap[opt.cardProgram] ?? 0;
                  const enough = bal >= opt.effectiveCardPoints;
                  const effectiveCpp = calculateCpp(
                    calcCash,
                    opt.effectiveCardPoints,
                    calcTaxes
                  );
                  return (
                    <div
                      key={opt.cardProgram}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                        enough
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : "border-slate-800 bg-slate-950/60"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: opt.color }}
                          />
                          <span className="font-semibold text-white">{opt.cardName}</span>
                          {opt.bonusPercent > 0 && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              +{opt.bonusPercent}% BONUS
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          Ratio {opt.ratioFrom}:{opt.ratioTo} · {opt.transferTime} · Effective value:{" "}
                          <span className="text-sky-300 font-semibold">{effectiveCpp}¢/pt</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-bold text-white">
                          {opt.effectiveCardPoints.toLocaleString()} pts
                        </div>
                        <div className="text-xs">
                          {enough ? (
                            <span className="text-emerald-400">Enough in wallet</span>
                          ) : (
                            <span className="text-slate-500">
                              Need {(opt.effectiveCardPoints - bal).toLocaleString()} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Active Transfer Bonuses Manager */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Active Transfer Bonuses
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Bonuses configured here automatically recalculate card points across Explore, Live Search, and the Calculator.
          </p>

          <form onSubmit={addBonus} className="mb-4 flex flex-wrap items-end gap-2">
            <select
              value={newBonusCard}
              onChange={(e) => setNewBonusCard(e.target.value as CardProgramId)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {Object.values(CARD_PROGRAMS).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <span className="pb-2 text-xs text-slate-500">→</span>
            <select
              value={newBonusLoyalty}
              onChange={(e) => setNewBonusLoyalty(e.target.value as LoyaltyProgramId)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {Object.values(LOYALTY_PROGRAMS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={5}
                max={100}
                step={5}
                value={newBonusPct}
                onChange={(e) => setNewBonusPct(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
              />
              <span className="text-xs text-slate-400">%</span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Bonus
            </button>
          </form>

          <div className="space-y-2">
            {bonuses.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">
                    {CARD_PROGRAMS[b.card_program]?.shortName}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="font-semibold text-sky-300">
                    {LOYALTY_PROGRAMS[b.loyalty_program]?.name}
                  </span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                    +{b.bonus_percent}%
                  </span>
                </div>
                <button
                  onClick={() => removeBonus(b.id)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: My Credit Card Points Wallet */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Wallet className="h-5 w-5 text-emerald-400" />
              My Points Wallet
            </h2>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Stored locally in your SQLite database. Used to power the{" "}
            <span className="text-emerald-400">&ldquo;Bookable with my balances&rdquo;</span> filter in Explore.
          </p>

          <div className="space-y-3">
            {Object.values(CARD_PROGRAMS).map((card) => {
              const current = balanceMap[card.id] ?? 0;
              return (
                <div
                  key={card.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: card.color }}
                    />
                    <div>
                      <div className="text-sm font-semibold text-white">{card.shortName}</div>
                      <div className="text-[11px] text-slate-400">{card.name}</div>
                    </div>
                  </div>
                  <input
                    type="number"
                    step={5000}
                    min={0}
                    value={current}
                    onChange={(e) => saveBalance(card.id, Number(e.target.value))}
                    className="w-32 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-right text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Transferable Points</span>
            <span className="text-lg font-extrabold text-emerald-400">
              {balances.reduce((acc, b) => acc + b.points, 0).toLocaleString()} pts
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

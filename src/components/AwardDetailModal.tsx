"use client";

import React from "react";
import { X, ExternalLink, Bell, ArrowRight, Sparkles, Clock, Plane } from "lucide-react";
import {
  AIRLINE_NAMES,
  calculateCpp,
  getDealRating,
  getTransferOptions,
  LOYALTY_PROGRAMS,
} from "@/lib/programs";
import { AwardAvailability, TransferBonus, UserPointBalance } from "@/lib/types";
import { getAirport } from "@/lib/airports";

interface Props {
  award: AwardAvailability | null;
  bonuses: TransferBonus[];
  balances: UserPointBalance[];
  onClose: () => void;
  onCreateAlert: (award: AwardAvailability) => void;
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export default function AwardDetailModal({
  award,
  bonuses,
  balances,
  onClose,
  onCreateAlert,
}: Props) {
  if (!award) return null;

  const program = LOYALTY_PROGRAMS[award.program];
  const cpp = calculateCpp(award.cash_price_usd, award.points, award.taxes_usd);
  const deal = getDealRating(cpp);
  const transferOptions = getTransferOptions(award.program, award.points, bonuses);
  const originInfo = getAirport(award.origin);
  const destInfo = getAirport(award.destination);
  const airlineName = AIRLINE_NAMES[award.airlines.split(",")[0]] || award.airlines;

  const balanceMap = Object.fromEntries(balances.map((b) => [b.card_program, b.points]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 bg-slate-900/90 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl font-bold tracking-tight text-white">
                {award.origin}
              </span>
              <ArrowRight className="h-5 w-5 text-sky-400" />
              <span className="text-2xl font-bold tracking-tight text-white">
                {award.destination}
              </span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-sky-300">
                {award.cabin}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${deal.className}`}>
                {cpp}¢/pt · {deal.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {originInfo?.city || award.origin} to {destInfo?.city || award.destination} ·{" "}
              {award.departure_date} · {airlineName} {award.flight_numbers}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6 max-h-[80vh] overflow-y-auto">
          {/* Pricing & Flight Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs text-slate-400">Award Cost</div>
              <div className="mt-1 text-xl font-bold text-white">
                {award.points.toLocaleString()}{" "}
                <span className="text-xs font-normal text-slate-400">
                  {program?.currency || "pts"}
                </span>
              </div>
              <div className="text-xs text-slate-400">+ ${award.taxes_usd.toFixed(0)} taxes</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs text-slate-400">Schedule & Cabin</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                {award.departure_time} → {award.arrival_time}
              </div>
              <div className="text-xs text-slate-400">
                {formatDuration(award.duration_minutes)} ·{" "}
                {award.direct ? "Nonstop" : `${award.stops} stop`}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs text-slate-400">Cash Benchmark</div>
              <div className="mt-1 text-xl font-bold text-emerald-400">
                ${award.cash_price_usd.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400">
                {award.seats_available} seat{award.seats_available > 1 ? "s" : ""} ·{" "}
                <span className="capitalize">{award.source}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-slate-300">
              <Plane className="h-4 w-4 text-sky-400" />
              <span>{award.aircraft || "Widebody Jet"}</span>
            </div>
            <div className="text-xs text-slate-400">
              Book via <span className="font-semibold text-white">{program?.name}</span> ({program?.alliance})
            </div>
          </div>

          {/* Transfer Partners */}
          <div>
            <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-200">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Credit Card Transfer Options
            </h4>
            {transferOptions.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-xs text-slate-400">
                No direct 1:1 major US credit card transfer partners for {program?.name}. Book using existing {program?.shortName} miles.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {transferOptions.map((opt) => {
                  const userBal = balanceMap[opt.cardProgram] ?? 0;
                  const canAfford = userBal >= opt.effectiveCardPoints;
                  return (
                    <div
                      key={opt.cardProgram}
                      className={`flex items-center justify-between rounded-xl border p-3 ${
                        canAfford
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
                          <span className="text-sm font-medium text-white">
                            {opt.shortName}
                          </span>
                          {opt.bonusPercent > 0 && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              +{opt.bonusPercent}% BONUS
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {opt.transferTime} · Wallet: {userBal.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-white">
                          {opt.effectiveCardPoints.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {canAfford ? (
                            <span className="text-emerald-400">Can book</span>
                          ) : (
                            "card pts"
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

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/70 px-6 py-4">
          <button
            onClick={() => {
              onCreateAlert(award);
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Bell className="h-3.5 w-3.5 text-amber-400" />
            Create Alert for {award.origin} → {award.destination}
          </button>

          {program && (
            <a
              href={program.bookingUrl(award.origin, award.destination, award.departure_date)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Verify & Book on {program.shortName}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

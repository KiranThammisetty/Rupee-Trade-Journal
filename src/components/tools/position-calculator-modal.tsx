"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, TrendingUp } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useTrading } from "@/context/trading-context";
import {
  buildCompoundingPlan,
  buildMartingalePlan,
  calculateBreakEvenWinRate,
} from "@/lib/charges";
import { formatINR } from "@/lib/format";

export function PositionCalculatorModal() {
  const { isCalcOpen, setCalcOpen, activeCapital, activeBaseStake } = useTrading();
  const [tab, setTab] = useState<"compounding" | "martingale">("compounding");
  const [baseStake, setBaseStake] = useState(String(activeBaseStake || 500));
  const [payoutPct, setPayoutPct] = useState("85");
  const [compSteps, setCompSteps] = useState("5");
  const [galeMult, setGaleMult] = useState("2.2");
  const [galeSteps, setGaleSteps] = useState("3");

  const compRows = useMemo(
    () => buildCompoundingPlan(Number(baseStake) || 500, Number(payoutPct) || 85, Number(compSteps) || 5),
    [baseStake, payoutPct, compSteps]
  );

  const galeRows = useMemo(
    () =>
      buildMartingalePlan(
        Number(baseStake) || 500,
        Number(payoutPct) || 85,
        Number(galeMult) || 2.2,
        Number(galeSteps) || 3
      ),
    [baseStake, payoutPct, galeMult, galeSteps]
  );

  const beWr = calculateBreakEvenWinRate(Number(payoutPct) || 85);
  const lastGale = galeRows.at(-1);
  const capitalRiskPct =
    activeCapital > 0 && lastGale ? (lastGale.cumRisk / activeCapital) * 100 : 0;

  return (
    <Modal
      open={isCalcOpen}
      onClose={() => setCalcOpen(false)}
      title="Quotex Compounding & Martingale Calculator (₹)"
      subtitle={`Break-even win rate at ${payoutPct}% payout is ${beWr.toFixed(1)}%`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-elevated p-1">
          <button
            type="button"
            onClick={() => setTab("compounding")}
            className={`rounded-lg py-2 text-xs font-semibold ${
              tab === "compounding" ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            Compounding Plan
          </button>
          <button
            type="button"
            onClick={() => setTab("martingale")}
            className={`rounded-lg py-2 text-xs font-semibold ${
              tab === "martingale" ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            Martingale Recovery
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label-text">Base Stake (₹)</label>
            <input
              type="number"
              className="input-field font-mono tabular-nums"
              value={baseStake}
              onChange={(e) => setBaseStake(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Payout %</label>
            <input
              type="number"
              min={50}
              max={99}
              className="input-field font-mono tabular-nums"
              value={payoutPct}
              onChange={(e) => setPayoutPct(e.target.value)}
            />
          </div>
          {tab === "compounding" ? (
            <div>
              <label className="label-text">Target Steps</label>
              <input
                type="number"
                min={2}
                max={10}
                className="input-field font-mono tabular-nums"
                value={compSteps}
                onChange={(e) => setCompSteps(e.target.value)}
              />
            </div>
          ) : (
            <div>
              <label className="label-text">Multiplier (×)</label>
              <input
                type="number"
                step="0.1"
                min={1.8}
                max={3.5}
                className="input-field font-mono tabular-nums"
                value={galeMult}
                onChange={(e) => setGaleMult(e.target.value)}
              />
            </div>
          )}
        </div>

        {tab === "martingale" && (
          <div className="flex items-center justify-between rounded-xl border border-warn/40 bg-warn/10 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 text-ink-secondary">
              <AlertTriangle className="h-4 w-4 shrink-0 text-warn" />
              Max cumulative risk ({galeSteps} steps):{" "}
              <strong className="font-mono text-loss">
                {formatINR(lastGale?.cumRisk ?? 0, { decimals: 0 })}
              </strong>{" "}
              ({capitalRiskPct.toFixed(1)}% of balance)
            </span>
            <select
              className="input-field !w-24 !py-1 text-xs"
              value={galeSteps}
              onChange={(e) => setGaleSteps(e.target.value)}
            >
              <option value="1">Max G1</option>
              <option value="2">Max G2</option>
              <option value="3">Max G3</option>
              <option value="4">Max G4</option>
            </select>
          </div>
        )}

        {tab === "compounding" ? (
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated text-[10px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-3 py-2">Step</th>
                  <th className="px-3 py-2 text-right">Stake (₹)</th>
                  <th className="px-3 py-2 text-right">Profit (₹)</th>
                  <th className="px-3 py-2 text-right">New Balance (₹)</th>
                  <th className="px-3 py-2 text-right">Total Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono tabular-nums">
                {compRows.map((r) => (
                  <tr key={r.step}>
                    <td className="px-3 py-2 font-sans font-semibold text-ink">Step {r.step}</td>
                    <td className="px-3 py-2 text-right text-ink">{formatINR(r.startStake, { decimals: 0 })}</td>
                    <td className="px-3 py-2 text-right text-profit">+{formatINR(r.profit, { decimals: 0 })}</td>
                    <td className="px-3 py-2 text-right font-bold text-ink">{formatINR(r.endBalance, { decimals: 0 })}</td>
                    <td className="px-3 py-2 text-right text-accent">+{formatINR(r.cumProfit, { decimals: 0 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated text-[10px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-3 py-2">Step</th>
                  <th className="px-3 py-2 text-right">Stake (₹)</th>
                  <th className="px-3 py-2 text-right">Total Risk (₹)</th>
                  <th className="px-3 py-2 text-right">Net If Win</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono tabular-nums">
                {galeRows.map((r) => (
                  <tr key={r.label}>
                    <td className="px-3 py-2 font-sans font-semibold text-ink">{r.label}</td>
                    <td className="px-3 py-2 text-right text-ink">{formatINR(r.stake, { decimals: 0 })}</td>
                    <td className="px-3 py-2 text-right text-loss">{formatINR(r.cumRisk, { decimals: 0 })}</td>
                    <td className="px-3 py-2 text-right font-bold text-profit">
                      +{formatINR(r.netOnWin, { decimals: 0 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-ink-muted">
          <span className="flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5 text-accent" />
            Pro tip: Stop at G1 and never risk &gt;10% of capital on one sequence.
          </span>
          <button type="button" onClick={() => setCalcOpen(false)} className="btn-secondary !py-1.5">
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}

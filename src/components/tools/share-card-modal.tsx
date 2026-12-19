"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, EyeOff, IndianRupee } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useTrading } from "@/context/trading-context";
import { useAuth } from "@/context/auth-context";
import { computeMetrics } from "@/lib/analytics";
import { formatINR, formatPercent } from "@/lib/format";

export function ShareCardModal() {
  const { user } = useAuth();
  const { isShareOpen, setShareOpen, filteredTrades, activeCapital, selectedFY } = useTrading();
  const [hideAmount, setHideAmount] = useState(false);
  const [periodLabel, setPeriodLabel] = useState(
    selectedFY === "ALL" ? "Quotex Binary + Forex SMC (INR)" : `${selectedFY} Verified`
  );

  const m = useMemo(() => computeMetrics(filteredTrades, activeCapital), [filteredTrades, activeCapital]);
  const roiPct = activeCapital > 0 ? (m.netPnl / activeCapital) * 100 : 0;

  const downloadPNG = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 1080, 600);
    bg.addColorStop(0, "#0b0f1a");
    bg.addColorStop(0.55, "#111827");
    bg.addColorStop(1, m.netPnl >= 0 ? "#062c22" : "#2c0b16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 600);

    ctx.strokeStyle = m.netPnl >= 0 ? "rgba(16,185,129,0.45)" : "rgba(244,63,94,0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 1032, 552);

    ctx.fillStyle = "#818cf8";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("₹ RupeeTrade · SMC · Binary · FX", 68, 92);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px sans-serif";
    ctx.fillText(periodLabel, 68, 128);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(hideAmount ? "VERIFIED RETURN ON CAPITAL" : "NET P&L (INR ₹)", 68, 220);

    ctx.fillStyle = m.netPnl >= 0 ? "#10b981" : "#f43f5e";
    ctx.font = "bold 76px monospace";
    ctx.fillText(hideAmount ? formatPercent(roiPct, true) : formatINR(m.netPnl, { signed: true, decimals: 0 }), 68, 305);

    const stats = [
      ["WIN RATE", `${m.winRate.toFixed(1)}%`],
      ["AVG PAYOUT", `${m.avgPayoutPct.toFixed(0)}%`],
      ["TRADES", String(m.totalTrades)],
      ["DISCIPLINE", `${Math.round(m.avgRuleScore)}/100`],
    ];
    stats.forEach(([label, val], idx) => {
      const x = 68 + idx * 240;
      ctx.fillStyle = "#64748b";
      ctx.font = "600 15px sans-serif";
      ctx.fillText(label, x, 415);
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "bold 34px monospace";
      ctx.fillText(val, x, 460);
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px sans-serif";
    ctx.fillText(`Trader: ${user?.name ?? "SMC Trader"} · Quotex & Forex · IST`, 68, 535);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `rupeetrade-smc-card-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  };

  return (
    <Modal open={isShareOpen} onClose={() => setShareOpen(false)} title="Shareable P&L Card" subtitle="Export PNG snapshot with optional Hide-₹ privacy mode" maxWidthClass="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input type="text" className="input-field flex-1" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
          <button type="button" onClick={() => setHideAmount((v) => !v)} className="btn-secondary">
            {hideAmount ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {hideAmount ? "Show ₹ Amount" : "Hide ₹ (Show %)"}
          </button>
        </div>

        <div className={`rounded-2xl border p-6 text-white shadow-2xl ${m.netPnl >= 0 ? "border-emerald-500/40 bg-gradient-to-br from-[#0b0f1a] via-[#111827] to-[#062c22]" : "border-rose-500/40 bg-gradient-to-br from-[#0b0f1a] via-[#111827] to-[#2c0b16]"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
                <IndianRupee className="h-4 w-4 stroke-[2.5]" />
              </div>
              <div>
                <p className="text-sm font-bold leading-none">RupeeTrade · SMC</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{periodLabel}</p>
              </div>
            </div>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
              INR
            </span>
          </div>

          <div className="my-7">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              {hideAmount ? "Return on Capital" : "Net P&L (INR ₹)"}
            </p>
            <p className={`mt-1 font-mono text-4xl font-bold tabular-nums sm:text-5xl ${m.netPnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {hideAmount ? formatPercent(roiPct, true) : formatINR(m.netPnl, { signed: true, decimals: 0 })}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3 border-t border-white/10 pt-4">
            <div>
              <p className="text-[10px] uppercase text-slate-400">Win Rate</p>
              <p className="font-mono text-lg font-bold">{m.winRate.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-400">Avg Payout</p>
              <p className="font-mono text-lg font-bold">{m.avgPayoutPct.toFixed(0)}%</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-400">Trades</p>
              <p className="font-mono text-lg font-bold">{m.totalTrades}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-400">Discipline</p>
              <p className="font-mono text-lg font-bold text-indigo-300">{Math.round(m.avgRuleScore)}/100</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setShareOpen(false)} className="btn-secondary">Close</button>
          <button type="button" onClick={downloadPNG} className="btn-primary"><Download className="h-4 w-4" /> Download PNG</button>
        </div>
      </div>
    </Modal>
  );
}

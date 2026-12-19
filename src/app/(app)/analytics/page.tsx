"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { AlertTriangle, Brain, Clock, FileSpreadsheet, Layers, ShieldCheck, TrendingUp } from "lucide-react";
import { useTrading } from "@/context/trading-context";
import {
  buildDisciplineBuckets,
  buildEmotionBreakdown,
  buildKillzoneBreakdown,
  buildMarketTypeBreakdown,
  buildMartingaleBreakdown,
  buildMistakeLeaderboard,
  buildPairBreakdown,
  buildSMCConceptBreakdown,
  computeFYPnlSummary,
  computeMetrics,
  getAvailableFYs,
} from "@/lib/analytics";
import { formatINR, formatINRCompact, getCurrentIndianFY } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";

type TabKey = "markets" | "smc" | "psychology" | "discipline" | "killzones" | "fy";

export default function AnalyticsPage() {
  const { trades, filteredTrades, activeCapital, selectedFY } = useTrading();
  const [tab, setTab] = useState<TabKey>("markets");
  const availableFYs = useMemo(() => {
    const list = getAvailableFYs(trades);
    return list.length ? list : [getCurrentIndianFY()];
  }, [trades]);
  const [fy, setFy] = useState(selectedFY !== "ALL" ? selectedFY : availableFYs[0] ?? getCurrentIndianFY());

  const metrics = useMemo(() => computeMetrics(filteredTrades, activeCapital), [filteredTrades, activeCapital]);
  const markets = useMemo(() => buildMarketTypeBreakdown(filteredTrades), [filteredTrades]);
  const pairs = useMemo(() => buildPairBreakdown(filteredTrades), [filteredTrades]);
  const smc = useMemo(() => buildSMCConceptBreakdown(filteredTrades), [filteredTrades]);
  const gale = useMemo(() => buildMartingaleBreakdown(filteredTrades), [filteredTrades]);
  const mistakes = useMemo(() => buildMistakeLeaderboard(filteredTrades), [filteredTrades]);
  const emotions = useMemo(() => buildEmotionBreakdown(filteredTrades), [filteredTrades]);
  const discipline = useMemo(() => buildDisciplineBuckets(filteredTrades), [filteredTrades]);
  const killzones = useMemo(() => buildKillzoneBreakdown(filteredTrades), [filteredTrades]);
  const fySum = useMemo(() => computeFYPnlSummary(trades, fy), [trades, fy]);

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "markets", label: "Pairs & Live vs OTC", icon: TrendingUp },
    { key: "smc", label: "SMC & Martingale", icon: Layers },
    { key: "psychology", label: "Psychology & Mistakes", icon: Brain },
    { key: "discipline", label: "Discipline Score", icon: ShieldCheck },
    { key: "killzones", label: "Killzone Heatmap", icon: Clock },
    { key: "fy", label: "FY Summary (₹)", icon: FileSpreadsheet },
  ];

  if (filteredTrades.length === 0 && tab !== "fy") {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Analytics</h1>
        <EmptyState icon={Brain} title="No trades yet" description="Log Quotex or Forex SMC trades to unlock edge analytics." />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          SMC &amp; Binary Edge Analytics
        </h1>
        <p className="text-xs text-ink-muted">
          Avg Payout: <span className="font-mono font-semibold text-ink">{metrics.avgPayoutPct.toFixed(1)}%</span> · Break-Even WR:{" "}
          <span className="font-mono font-semibold text-warn">{metrics.breakEvenWinRate.toFixed(1)}%</span> · Your WR:{" "}
          <span className={`font-mono font-semibold ${metrics.winRate >= metrics.breakEvenWinRate ? "text-profit" : "text-loss"}`}>
            {metrics.winRate.toFixed(1)}%
          </span>
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                active ? "border-accent bg-accent/15 text-accent" : "border-border bg-surface text-ink-secondary hover:bg-elevated"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "markets" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Live vs OTC vs Forex SMC (₹)</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Spot instantly if OTC is draining your Live profits</p>
            <div className="mt-4 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={markets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => formatINRCompact(Number(v))} width={64} />
                  <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
                  <Tooltip contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }} formatter={(v: number) => [formatINR(v, { signed: true }), "Net P&L"]} />
                  <Bar dataKey="netPnl" radius={[8, 8, 0, 0]}>
                    {markets.map((m) => (
                      <Cell key={m.market} fill={m.netPnl >= 0 ? "#10b981" : "#f43f5e"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Pair Performance Leaderboard</h2>
            <div className="mt-3 divide-y divide-border rounded-xl border border-border text-xs">
              {pairs.map((p) => (
                <div key={p.pair} className="flex items-center justify-between px-3.5 py-2.5">
                  <div>
                    <p className="font-semibold text-ink">{p.pair}</p>
                    <p className="text-[10px] text-ink-muted">
                      {p.wins}W / {p.losses}L · {p.winRate.toFixed(0)}% WR
                    </p>
                  </div>
                  <span className={`font-mono font-bold tabular-nums ${p.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(p.netPnl, { signed: true, decimals: 0 })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "smc" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">SMC Confluence Win Rate &amp; P&amp;L (₹)</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Which Smart Money signals actually print money?</p>
            <div className="mt-4 space-y-2.5">
              {smc.map((c) => (
                <div key={c.concept} className="flex items-center justify-between rounded-xl border border-border bg-elevated/60 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-ink">{c.concept}</p>
                    <p className="text-[10px] text-ink-muted">{c.count} entries · {c.winRate.toFixed(0)}% WR</p>
                  </div>
                  <span className={`font-mono font-bold tabular-nums ${c.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(c.netPnl, { signed: true, decimals: 0 })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Martingale Step Breakdown (Base vs G1/G2)</h2>
            <p className="mt-0.5 text-xs text-ink-muted">See whether recovery steps help or destroy your account</p>
            <div className="mt-4 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gale}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="step" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => formatINRCompact(Number(v))} width={64} />
                  <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
                  <Tooltip contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }} formatter={(v: number) => [formatINR(v, { signed: true }), "Net P&L"]} />
                  <Bar dataKey="netPnl" radius={[8, 8, 0, 0]}>
                    {gale.map((g) => (
                      <Cell key={g.step} fill={g.netPnl >= 0 ? "#10b981" : "#f43f5e"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              {gale.map((g) => (
                <div key={g.step} className="rounded-xl border border-border bg-elevated/60 p-2.5">
                  <p className="font-bold text-ink">{g.step}</p>
                  <p className={`font-mono text-xs font-bold ${g.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(g.netPnl, { signed: true, decimals: 0 })}
                  </p>
                  <p className="text-[10px] text-ink-muted">{g.count} trades · {g.winRate.toFixed(0)}% WR</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "psychology" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <AlertTriangle className="h-4 w-4 text-loss" />
              Cost of Mistakes Leaderboard (₹)
            </h2>
            {mistakes.length === 0 ? (
              <p className="py-10 text-center text-xs text-profit">Zero mistakes tagged!</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {mistakes.map((m) => (
                  <div key={m.mistake} className="flex items-center justify-between rounded-xl border border-border bg-elevated/60 px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-ink">{m.mistake}</p>
                      <p className="text-[11px] text-ink-muted">{m.count} entries · Avg {formatINR(m.avgPnl, { signed: true, decimals: 0 })}</p>
                    </div>
                    <span className={`font-mono text-sm font-bold ${m.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                      {formatINR(m.netPnl, { signed: true, decimals: 0 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Emotion vs Net P&amp;L (₹)</h2>
            <div className="mt-4 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emotions} layout="vertical" margin={{ left: 16, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => formatINRCompact(Number(v))} />
                  <YAxis type="category" dataKey="emotion" tick={{ fill: "#94a3b8", fontSize: 11 }} width={76} />
                  <ReferenceLine x={0} stroke="rgba(148,163,184,0.4)" />
                  <Tooltip contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }} formatter={(v: number) => [formatINR(v, { signed: true }), "Net P&L"]} />
                  <Bar dataKey="netPnl" radius={[0, 8, 8, 0]}>
                    {emotions.map((e) => (
                      <Cell key={e.emotion} fill={e.netPnl >= 0 ? "#10b981" : "#f43f5e"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === "discipline" && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink">SMC Discipline Score vs Net P&amp;L (₹)</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {discipline.map((b) => (
              <div key={b.label} className="rounded-2xl border border-border bg-elevated/60 p-4">
                <p className="text-xs font-semibold text-ink">{b.label}</p>
                <p className={`mt-2 font-mono text-2xl font-bold ${b.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                  {formatINR(b.netPnl, { signed: true, decimals: 0 })}
                </p>
                <p className="mt-1 text-xs text-ink-muted">{b.count} entries · {b.winRate.toFixed(0)}% WR</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "killzones" && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Forex / SMC Killzone Performance (IST)</h2>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={killzones}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="shortLabel" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => formatINRCompact(Number(v))} width={64} />
                <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" />
                <Tooltip contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }} formatter={(v: number) => [formatINR(v, { signed: true }), "Net P&L"]} />
                <Bar dataKey="netPnl" radius={[8, 8, 0, 0]}>
                  {killzones.map((k) => (
                    <Cell key={k.killzone} fill={k.netPnl >= 0 ? "#6366f1" : "#f43f5e"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {killzones.map((k) => (
              <div key={k.killzone} className="rounded-xl border border-border bg-elevated/60 p-3">
                <p className="text-[11px] font-semibold text-ink">{k.shortLabel}</p>
                <p className={`mt-1 font-mono text-base font-bold ${k.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                  {formatINR(k.netPnl, { signed: true, decimals: 0 })}
                </p>
                <p className="text-[10px] text-ink-muted">{k.count} trades · {k.winRate.toFixed(0)}% WR</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "fy" && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Indian Financial Year Summary (Apr–Mar)</h2>
              <p className="text-xs text-ink-muted">Annual INR P&amp;L record across Binary Options &amp; Forex SMC</p>
            </div>
            <select className="input-field !w-auto !py-1.5 text-xs font-semibold" value={fy} onChange={(e) => setFy(e.target.value)}>
              {availableFYs.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-elevated/60 p-4">
              <p className="text-[10px] uppercase tracking-wider text-ink-muted">Total Net P&amp;L</p>
              <p className={`mt-1 font-mono text-xl font-bold ${fySum.totalNet >= 0 ? "text-profit" : "text-loss"}`}>
                {formatINR(fySum.totalNet, { signed: true, decimals: 0 })}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-elevated/60 p-4">
              <p className="text-[10px] uppercase tracking-wider text-ink-muted">Binary Options Net</p>
              <p className={`mt-1 font-mono text-xl font-bold ${fySum.binaryNet >= 0 ? "text-profit" : "text-loss"}`}>
                {formatINR(fySum.binaryNet, { signed: true, decimals: 0 })}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{fySum.binaryCount} trades · Staked {formatINRCompact(fySum.binaryStaked)}</p>
            </div>
            <div className="rounded-2xl border border-border bg-elevated/60 p-4">
              <p className="text-[10px] uppercase tracking-wider text-ink-muted">OTC Sub-Total</p>
              <p className={`mt-1 font-mono text-xl font-bold ${fySum.otcNet >= 0 ? "text-profit" : "text-loss"}`}>
                {formatINR(fySum.otcNet, { signed: true, decimals: 0 })}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-elevated/60 p-4">
              <p className="text-[10px] uppercase tracking-wider text-ink-muted">Forex / Gold SMC Net</p>
              <p className={`mt-1 font-mono text-xl font-bold ${fySum.forexNet >= 0 ? "text-profit" : "text-loss"}`}>
                {formatINR(fySum.forexNet, { signed: true, decimals: 0 })}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{fySum.forexCount} trades</p>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-ink-muted">
            Note: For personal record-keeping &amp; CA consultation only — not tax advice.
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  Percent,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { useAuth } from "@/context/auth-context";
import {
  buildEquityCurve,
  computeMetrics,
  detectGuardrailAlerts,
} from "@/lib/analytics";
import {
  formatINR,
  formatINRCompact,
  formatISTShortDate,
  formatPercent,
} from "@/lib/format";
import { PnLCalendar } from "@/components/dashboard/pnl-calendar";
import { NewsBanner } from "@/components/dashboard/news-banner";
import { LiveKillzoneWidget } from "@/components/dashboard/live-killzone-widget";
import { LiveMarketScanner } from "@/components/dashboard/live-market-scanner";
import { EmptyState } from "@/components/ui/empty-state";

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    filteredTrades,
    activeCapital,
    activeMaxDailyLoss,
    activeMaxTradesPerDay,
    openNewTradeModal,
    openEditTradeModal,
    loadDemoData,
    setShareOpen,
    setImportOpen,
    setCalcOpen,
  } = useTrading();

  const metrics = useMemo(
    () => computeMetrics(filteredTrades, activeCapital),
    [filteredTrades, activeCapital]
  );

  const curve = useMemo(
    () => buildEquityCurve(filteredTrades, activeCapital),
    [filteredTrades, activeCapital]
  );

  const alerts = useMemo(
    () => detectGuardrailAlerts(filteredTrades, activeMaxDailyLoss, activeMaxTradesPerDay),
    [filteredTrades, activeMaxDailyLoss, activeMaxTradesPerDay]
  );

  const roiPct = activeCapital > 0 ? (metrics.netPnl / activeCapital) * 100 : 0;
  const wrEdge = metrics.winRate - metrics.breakEvenWinRate;

  const leakStats = useMemo(() => {
    const leaky = filteredTrades.filter(
      (t) =>
        (t.ruleScore ?? 100) < 50 ||
        (t.mistakes ?? []).some((m) => m !== "None")
    );
    const leakedLoss = leaky.reduce((a, t) => a + t.netPnl, 0);
    return {
      count: leaky.length,
      potentialNet: metrics.netPnl - leakedLoss,
      extraKept: -leakedLoss,
    };
  }, [filteredTrades, metrics.netPnl]);

  if (filteredTrades.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Welcome, {user?.name?.split(" ")[0] ?? "Trader"}
          </h1>
          <p className="text-xs text-ink-muted">
            Your Quotex Binary Options + Forex SMC journal in Indian Rupees (₹).
          </p>
        </div>
        <EmptyState
          icon={TrendingUp}
          title="No trades logged yet"
          description="Log your first Quotex UP/DOWN or Forex SMC trade, import a CSV, or load realistic demo trades in INR (₹)."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" onClick={() => openNewTradeModal()} className="btn-primary">
                <Plus className="h-4 w-4" /> Log First Trade (₹)
              </button>
              <button type="button" onClick={() => setImportOpen(true)} className="btn-secondary">
                Import CSV
              </button>
              <button type="button" onClick={loadDemoData} className="btn-secondary">
                Restore DeltaTrade Backup (56 Trades)
              </button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            SMC · Binary · Forex Overview
          </h1>
          <p className="text-xs text-ink-muted">
            Balance:{" "}
            <span className="font-mono font-semibold tabular-nums text-ink-secondary">
              {formatINR(activeCapital, { decimals: 0 })}
            </span>{" "}
            · {metrics.binaryTrades} Binary · {metrics.forexTrades} Forex SMC · INR (₹) &amp; IST
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="btn-secondary !py-2 !text-xs"
          >
            Compounding / Martingale
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="btn-secondary !py-2 !text-xs"
          >
            Share P&amp;L Card
          </button>
          <button
            type="button"
            onClick={() => openNewTradeModal()}
            className="btn-primary !py-2 !text-xs"
          >
            <Plus className="h-4 w-4" /> Log Trade (₹)
          </button>
        </div>
      </div>

      {/* Forex Factory Red-Folder News Warning Banner */}
      <NewsBanner />

      {/* Real-Time IST Killzone Clock, Daily Target & Loss-Cooldown Widget */}
      <LiveKillzoneWidget compact />

      {/* Live Forex & SMC Best-Market Scanner */}
      <LiveMarketScanner />

      {/* Quick "Kill Your Leaks" Profit Opportunity Card */}
      {leakStats.count > 0 && leakStats.extraKept > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-surface to-surface px-4 py-3.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-profit">
              Kill Your Leaks · Pro Insight
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Without <strong className="text-ink">{leakStats.count} low-discipline / mistake trade{leakStats.count === 1 ? "" : "s"}</strong>, your real profit jumps from{" "}
              <strong className="font-mono text-ink">{formatINR(metrics.netPnl, { signed: true, decimals: 0 })}</strong>{" "}
              →{" "}
              <strong className="font-mono text-profit">{formatINR(leakStats.potentialNet, { signed: true, decimals: 0 })}</strong>{" "}
              (<span className="font-mono font-semibold text-profit">+{formatINR(leakStats.extraKept, { decimals: 0 })}</span> extra kept).
            </p>
          </div>
          <Link href="/review" className="btn-secondary !py-1.5 !text-xs">
            Loss Autopsy ({metrics.losingTrades}) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Guardrail Banner */}
      {alerts.length > 0 && (
        <div className="rounded-2xl border border-warn/40 bg-warn/10 p-3.5">
          <div className="flex items-start gap-3">
            {alerts[0].severity === "danger" ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-loss" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink">{alerts[0].title}</p>
                <span className="rounded-full bg-surface/70 px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                  {alerts.length} alert{alerts.length === 1 ? "" : "s"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">{alerts[0].detail}</p>
            </div>
          </div>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Net P&amp;L</span>
            {metrics.netPnl >= 0 ? (
              <TrendingUp className="h-4 w-4 text-profit" />
            ) : (
              <TrendingDown className="h-4 w-4 text-loss" />
            )}
          </div>
          <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${metrics.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
            {formatINR(metrics.netPnl, { signed: true, decimals: 0 })}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            ROI:{" "}
            <span className={`font-mono font-semibold ${roiPct >= 0 ? "text-profit" : "text-loss"}`}>
              {formatPercent(roiPct, true)}
            </span>{" "}
            · PF <span className="font-mono font-semibold text-ink">{metrics.profitFactor.toFixed(2)}</span>
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Win Rate</span>
            <Target className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {metrics.winRate.toFixed(1)}%
          </p>
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            <span className="text-profit">{metrics.winningTrades}W</span> ·{" "}
            <span className="text-loss">{metrics.losingTrades}L</span>
            {metrics.refundTrades > 0 ? ` · ${metrics.refundTrades}D` : ""} ·{" "}
            <span className={wrEdge >= 0 ? "text-profit" : "text-loss"}>
              {wrEdge >= 0 ? "+" : ""}
              {wrEdge.toFixed(1)}% vs BE
            </span>
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Payout</span>
            <Percent className="h-4 w-4 text-warn" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-warn">
            {metrics.avgPayoutPct.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Break-even WR:{" "}
            <span className="font-mono font-semibold text-ink">
              {metrics.breakEvenWinRate.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold uppercase tracking-wider">SMC Discipline</span>
            <ShieldCheck className="h-4 w-4 text-profit" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-accent">
            {Math.round(metrics.avgRuleScore)}
            <span className="text-sm font-normal text-ink-muted"> / 100</span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted">
            <Flame className="h-3.5 w-3.5 text-warn" />
            Streak:{" "}
            <span className={`font-mono font-semibold ${metrics.currentStreak.type === "WIN" ? "text-profit" : "text-loss"}`}>
              {metrics.currentStreak.count}
              {metrics.currentStreak.type === "WIN" ? "W" : metrics.currentStreak.type === "LOSS" ? "L" : ""}
            </span>{" "}
            · Best {metrics.bestStreak}W
          </p>
        </div>
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Expectancy / Trade
          </p>
          <p className={`mt-1 font-mono text-sm font-bold tabular-nums ${metrics.expectancy >= 0 ? "text-profit" : "text-loss"}`}>
            {formatINR(metrics.expectancy, { signed: true, decimals: 0 })}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Total Binary Staked
          </p>
          <p className="mt-1 font-mono text-sm font-bold tabular-nums text-ink">
            {formatINR(metrics.totalVolumeStaked, { decimals: 0 })}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Max Drawdown
          </p>
          <p className="mt-1 font-mono text-sm font-bold tabular-nums text-loss">
            -{formatINR(metrics.maxDrawdown, { decimals: 0 })}{" "}
            <span className="text-[11px] font-normal">({metrics.maxDrawdownPct.toFixed(1)}%)</span>
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Best / Worst Trade
          </p>
          <p className="mt-1 font-mono text-sm font-bold tabular-nums">
            <span className="text-profit">{formatINRCompact(metrics.largestWin, { signed: true })}</span>{" "}
            / <span className="text-loss">{formatINRCompact(metrics.largestLoss)}</span>
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Cumulative Profit Curve (₹)</h2>
              <p className="text-[11px] text-ink-muted">Combined Quotex Binary &amp; Forex SMC equity</p>
            </div>
            <span className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-xs font-semibold text-ink">
              Equity: {formatINRCompact(activeCapital + metrics.netPnl)}
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={curve} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={metrics.netPnl >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={metrics.netPnl >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} width={68} />
                <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }}
                  formatter={(value: number) => [formatINR(value, { signed: true }), "Cumulative P&L"]}
                />
                <Area type="monotone" dataKey="cumPnl" stroke={metrics.netPnl >= 0 ? "#10b981" : "#f43f5e"} strokeWidth={2.5} fill="url(#eqGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink">Drawdown Curve (₹)</h2>
            <p className="text-[11px] text-ink-muted">Peak-to-trough dips in rupees</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={curve} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} width={62} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#10131c", borderColor: "#242c3e", borderRadius: "12px", fontSize: "12px" }}
                  formatter={(value: number) => [formatINR(value), "Drawdown"]}
                />
                <Area type="monotone" dataKey="drawdown" stroke="#f43f5e" strokeWidth={2} fill="url(#ddGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Calendar + Recent Trades */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="card p-5 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">P&amp;L Calendar Heatmap</h2>
              <p className="text-[11px] text-ink-muted">Click any date to review trades or log a new session</p>
            </div>
            <Link href="/calendar" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Full view <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <PnLCalendar
            trades={filteredTrades}
            compact
            onSelectTrade={openEditTradeModal}
            onAddTradeForDate={(d) => openNewTradeModal(d)}
          />
        </div>

        <div className="card flex flex-col p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Recent Entries</h2>
            <Link href="/trades" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="flex-1 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {filteredTrades.slice(0, 7).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openEditTradeModal(t)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-elevated"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-ink">{t.pair}</span>
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      t.direction === "UP" || t.direction === "BUY" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss"
                    }`}>
                      {t.direction}
                    </span>
                    {t.martingaleStep !== "BASE" && (
                      <span className="rounded bg-warn/15 px-1 py-0.5 text-[9px] font-bold text-warn">
                        {t.martingaleStep}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[10px] text-ink-muted">
                    {formatISTShortDate(t.entryDate)} · {t.mode === "BINARY" ? `${t.expiry} (${t.payoutPct}%)` : `${t.lotSize} lots`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-mono text-xs font-bold tabular-nums ${t.netPnl > 0 ? "text-profit" : t.netPnl < 0 ? "text-loss" : "text-ink-muted"}`}>
                    {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                  </p>
                  <p className="text-[10px] text-ink-muted">
                    {t.outcome === "REFUND" ? "DRAW" : t.outcome}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

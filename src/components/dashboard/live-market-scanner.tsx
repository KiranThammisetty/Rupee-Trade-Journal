"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  Compass,
  Minus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { MarketScanResponse, MarketVerdict, ScannedPair } from "@/lib/market-scanner";

type FilterMode = "ALL" | "ACTIONABLE" | "BULLISH" | "BEARISH" | "CLEAR";

const VERDICT_STYLE: Record<MarketVerdict, string> = {
  "BEST PICK": "border-emerald-400/60 bg-emerald-500/20 text-emerald-300",
  GOOD: "border-cyan-400/50 bg-cyan-500/15 text-cyan-300",
  WAIT: "border-amber-400/40 bg-amber-500/12 text-amber-300",
  AVOID: "border-rose-400/45 bg-rose-500/15 text-rose-300",
  HOLIDAY: "border-slate-500/50 bg-slate-500/20 text-slate-300",
};

export function LiveMarketScanner() {
  const { filteredTrades } = useTrading();
  const [data, setData] = useState<MarketScanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("ALL");

  const loadScan = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(force ? "/api/market-scan?refresh=1" : "/api/market-scan");
      if (!res.ok) return;
      const json = (await res.json()) as MarketScanResponse;
      setData(json);
    } catch {
      // silent retry next cycle
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadScan(false);
    const id = setInterval(() => loadScan(false), 2 * 60 * 1000); // auto-scan every 2 min
    return () => clearInterval(id);
  }, [loadScan]);

  // Cross-reference each live pair against YOUR actual personal Win Rate from tradebook!
  const personalStats = useMemo(() => {
    const map = new Map<string, { wins: number; total: number; wr: number }>();
    for (const t of filteredTrades) {
      const basePair = t.pair.replace(/\s*OTC$/i, "").trim().toUpperCase();
      if (t.outcome !== "WIN" && t.outcome !== "LOSS") continue;
      const cur = map.get(basePair) ?? { wins: 0, total: 0, wr: 0 };
      cur.total += 1;
      if (t.outcome === "WIN") cur.wins += 1;
      cur.wr = Math.round((cur.wins / cur.total) * 100);
      map.set(basePair, cur);
    }
    return map;
  }, [filteredTrades]);

  const topPick: ScannedPair | null = useMemo(() => {
    if (!data?.pairs?.length) return null;
    return data.pairs[0];
  }, [data]);

  const visiblePairs = useMemo(() => {
    if (!data?.pairs) return [];
    return data.pairs.filter((p) => {
      if (filter === "ACTIONABLE") return p.verdict === "BEST PICK" || p.verdict === "GOOD";
      if (filter === "BULLISH") return p.trend === "Bullish";
      if (filter === "BEARISH") return p.trend === "Bearish";
      if (filter === "CLEAR") return p.newsRisk === "CLEAR";
      return true;
    });
  }, [data, filter]);

  const topPersonal = topPick ? personalStats.get(topPick.pair) : undefined;

  return (
    <div className="card overflow-hidden p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink sm:text-base">
              <Compass className="h-4 w-4 text-accent" />
              Live Forex &amp; SMC Best-Market Scanner
            </h2>
            {data && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  !data.marketOpen
                    ? "border-slate-400/50 bg-slate-500/15 text-slate-300"
                    : data.source === "live"
                      ? "border-profit/40 bg-profit/10 text-profit"
                      : data.source === "partial"
                        ? "border-warn/40 bg-warn/10 text-warn"
                        : "border-loss/40 bg-loss/10 text-loss"
                }`}
              >
                {!data.marketOpen
                  ? "● Market Closed / Holiday"
                  : data.source === "live"
                    ? "● Live 5m Candles"
                    : data.source === "partial"
                      ? "● Partial Live"
                      : "● Feed Offline"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Ranks live Forex pairs by Trend (EMA 9/21/50), BOS, FVG, Liquidity Sweep, Candle Quality &amp; Forex Factory news safety
            {data?.killzoneLabel ? ` · ${data.killzoneLabel}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadScan(true)}
          disabled={refreshing}
          className="btn-secondary !px-3 !py-1.5 !text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Scan
        </button>
      </div>

      {data?.message && (
        <div className="mb-4 rounded-xl border border-warn/40 bg-warn/10 px-3.5 py-2 text-xs text-ink-secondary">
          {data.message}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-elevated" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-elevated" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Hero Top Pick Card — hidden when Forex market is closed/holiday! */}
          {topPick && data?.marketOpen && (
            <div
              className={`rounded-2xl border p-4 ${
                topPick.verdict === "BEST PICK"
                  ? "border-emerald-500/45 bg-gradient-to-r from-emerald-500/12 via-surface to-cyan-500/8"
                  : topPick.verdict === "GOOD"
                    ? "border-cyan-500/40 bg-gradient-to-r from-cyan-500/10 via-surface to-accent/5"
                    : "border-border bg-elevated/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-profit">
                      <Sparkles className="h-3.5 w-3.5" />
                      Best Live Market for SMC + Binary
                    </span>
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${VERDICT_STYLE[topPick.verdict]}`}>
                      {topPick.verdict}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-mono text-2xl font-bold text-ink">{topPick.pair}</h3>
                    <span className="font-mono text-sm text-ink-secondary">
                      {topPick.price > 0 ? topPick.price.toFixed(topPick.decimals) : "—"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                        topPick.trend === "Bullish"
                          ? "bg-profit/15 text-profit"
                          : topPick.trend === "Bearish"
                            ? "bg-loss/15 text-loss"
                            : "bg-elevated text-ink-muted"
                      }`}
                    >
                      {topPick.trend === "Bullish" ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : topPick.trend === "Bearish" ? (
                        <TrendingDown className="h-3.5 w-3.5" />
                      ) : (
                        <Minus className="h-3.5 w-3.5" />
                      )}
                      {topPick.trend}
                    </span>
                  </div>

                  <p className="text-xs text-ink-secondary">
                    <strong className="text-ink">{topPick.bestFor}</strong>
                    {topPersonal && (
                      <>
                        {" "}
                        · Your history:{" "}
                        <strong className={topPersonal.wr >= 60 ? "text-profit" : "text-warn"}>
                          {topPersonal.wr}% WR ({topPersonal.total}T)
                        </strong>
                      </>
                    )}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {topPick.signals.map((sig) => (
                      <span
                        key={sig}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          sig.includes("Risk") || sig.includes("Chop") || sig.includes("Ranging")
                            ? "bg-loss/12 text-loss"
                            : "bg-accent/12 text-accent"
                        }`}
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      SMC Score
                    </p>
                    <p
                      className={`font-mono text-3xl font-extrabold tabular-nums ${
                        topPick.score >= 76
                          ? "text-profit"
                          : topPick.score >= 62
                            ? "text-cyan-400"
                            : topPick.score >= 46
                              ? "text-warn"
                              : "text-loss"
                      }`}
                    >
                      {topPick.score}
                      <span className="text-sm font-normal text-ink-muted">/100</span>
                    </p>
                  </div>
                  <Link
                    href={`/live?pair=${encodeURIComponent(topPick.pair)}`}
                    className="btn-primary !py-2.5 !text-xs"
                  >
                    Open Chart <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["ALL", "All Pairs"],
                ["ACTIONABLE", "Best & Good"],
                ["BULLISH", "Bullish"],
                ["BEARISH", "Bearish"],
                ["CLEAR", "News Clear"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  filter === key
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-elevated text-ink-secondary hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Ranked Table */}
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-border bg-elevated/70 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-3 py-2.5">Pair</th>
                  <th className="px-3 py-2.5">Trend</th>
                  <th className="px-3 py-2.5 text-center">Score</th>
                  <th className="px-3 py-2.5">Verdict</th>
                  <th className="px-3 py-2.5">SMC Signals</th>
                  <th className="px-3 py-2.5 text-center">News</th>
                  <th className="px-3 py-2.5 text-right">Your WR</th>
                  <th className="px-3 py-2.5 text-right">Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visiblePairs.map((p) => {
                  const mine = personalStats.get(p.pair);
                  return (
                    <tr key={p.pair} className="transition-colors hover:bg-elevated/55">
                      <td className="px-3 py-2.5">
                        <p className="font-mono font-bold text-ink">{p.pair}</p>
                        <p className="font-mono text-[10px] text-ink-muted">
                          {p.price > 0 ? p.price.toFixed(p.decimals) : "—"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            p.trend === "Bullish"
                              ? "bg-profit/15 text-profit"
                              : p.trend === "Bearish"
                                ? "bg-loss/15 text-loss"
                                : "bg-elevated text-ink-muted"
                          }`}
                        >
                          {p.trend === "Bullish" ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : p.trend === "Bearish" ? (
                            <TrendingDown className="h-3 w-3" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                          {p.trend}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <div className="h-1.5 w-12 overflow-hidden rounded-full bg-elevated">
                            <div
                              className={`h-full rounded-full ${
                                p.score >= 76
                                  ? "bg-profit"
                                  : p.score >= 62
                                    ? "bg-cyan-400"
                                    : p.score >= 46
                                      ? "bg-warn"
                                      : "bg-loss"
                              }`}
                              style={{ width: `${p.score}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold tabular-nums text-ink">{p.score}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${VERDICT_STYLE[p.verdict]}`}>
                          {p.verdict}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex max-w-[210px] flex-wrap gap-1">
                          {p.signals.slice(0, 3).map((s) => (
                            <span
                              key={s}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                                s.includes("Risk") || s.includes("Chop") || s.includes("Ranging")
                                  ? "bg-loss/12 text-loss"
                                  : "bg-elevated text-ink-secondary"
                              }`}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {p.newsRisk === "CLEAR" ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-profit">
                            <ShieldCheck className="h-3.5 w-3.5" /> Clear
                          </span>
                        ) : p.newsRisk === "HOLIDAY" ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300"
                            title={p.newsNote}
                          >
                            Holiday
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                              p.newsRisk === "HIGH" ? "text-loss" : "text-warn"
                            }`}
                            title={p.newsNote}
                          >
                            <AlertOctagon className="h-3.5 w-3.5" /> {p.newsRisk}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11px]">
                        {mine ? (
                          <span className={mine.wr >= 60 ? "font-bold text-profit" : "text-warn"}>
                            {mine.wr}% ({mine.total})
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Link
                          href={`/live?pair=${encodeURIComponent(p.pair)}`}
                          className="inline-flex items-center gap-0.5 rounded-lg bg-elevated px-2 py-1 text-[10px] font-semibold text-accent hover:bg-accent/15"
                        >
                          Live <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[10px] text-ink-muted">
            Algorithmic 5m candle + SMC structure scan (auto-refreshes every 2 min) for decision support only — always confirm your own HTF bias &amp; liquidity sweep. Not financial advice.
          </p>
        </div>
      )}
    </div>
  );
}

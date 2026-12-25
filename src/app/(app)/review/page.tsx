"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  Flame,
  ImageOff,
  Scissors,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { formatINR, formatISTDate, formatISTTime } from "@/lib/format";
import { Modal } from "@/components/ui/modal";
import { Trade } from "@/lib/types";

const REVIEW_STORAGE_KEY = "rtj_loss_autopsy_v1";

interface AutopsyEntry {
  htfAligned?: "yes" | "no";
  setupValid?: "yes" | "no";
  verdict?: "good_loss" | "preventable";
  lesson?: string;
  reviewedAt: string;
}

export default function ReviewPage() {
  const { filteredTrades, openEditTradeModal, pushToast } = useTrading();

  // Simulator toggles
  const [skipLowScore, setSkipLowScore] = useState(true);
  const [skipMistakes, setSkipMistakes] = useState(true);
  const [skipOversized, setSkipOversized] = useState(false);
  const [skipOtc, setSkipOtc] = useState(false);
  const [skipDeepGale, setSkipDeepGale] = useState(false);

  // Autopsy state persisted in localStorage
  const [reviews, setReviews] = useState<Record<string, AutopsyEntry>>({});
  const [queueFilter, setQueueFilter] = useState<"ALL" | "UNREVIEWED" | "PREVENTABLE" | "GOOD">("ALL");
  const [zoomImg, setZoomImg] = useState<{ title: string; src: string } | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(REVIEW_STORAGE_KEY);
      if (raw) setReviews(JSON.parse(raw) as Record<string, AutopsyEntry>);
    } catch {
      // ignore
    }
  }, []);

  const saveReview = (tradeId: string, patch: Partial<AutopsyEntry>) => {
    setReviews((prev) => {
      const cur = prev[tradeId] ?? { reviewedAt: new Date().toISOString() };
      const next = {
        ...prev,
        [tradeId]: { ...cur, ...patch, reviewedAt: new Date().toISOString() },
      };
      try {
        window.localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Average stake across all binary/staked trades to detect oversized loss spikes
  const avgStake = useMemo(() => {
    const stakes = filteredTrades
      .map((t) => t.stake ?? (t.netPnl < 0 ? Math.abs(t.netPnl) : 0))
      .filter((s) => s > 0);
    if (!stakes.length) return 0;
    return stakes.reduce((a, b) => a + b, 0) / stakes.length;
  }, [filteredTrades]);

  // "Kill Your Leaks" Profit Simulator
  const sim = useMemo(() => {
    const actualNet = filteredTrades.reduce((a, t) => a + t.netPnl, 0);
    const actualDecided = filteredTrades.filter((t) => t.outcome === "WIN" || t.outcome === "LOSS");
    const actualWins = actualDecided.filter((t) => t.outcome === "WIN").length;
    const actualWR = actualDecided.length > 0 ? (actualWins / actualDecided.length) * 100 : 0;

    const isLeak = (t: Trade) => {
      if (skipLowScore && (t.ruleScore ?? 100) < 50) return true;
      if (skipMistakes && (t.mistakes ?? []).some((m) => m !== "None")) return true;
      if (skipOversized && avgStake > 0 && t.outcome === "LOSS" && Math.abs(t.netPnl) >= avgStake * 2) return true;
      if (skipOtc && t.marketType === "BINARY_OTC") return true;
      if (skipDeepGale && (t.martingaleStep === "G2" || t.martingaleStep === "G3+")) return true;
      return false;
    };

    const skipped = filteredTrades.filter(isLeak);
    const kept = filteredTrades.filter((t) => !isLeak(t));
    const simNet = kept.reduce((a, t) => a + t.netPnl, 0);
    const keptDecided = kept.filter((t) => t.outcome === "WIN" || t.outcome === "LOSS");
    const keptWins = keptDecided.filter((t) => t.outcome === "WIN").length;
    const simWR = keptDecided.length > 0 ? (keptWins / keptDecided.length) * 100 : 0;
    const gain = simNet - actualNet;
    const pctBoost = actualNet > 0 ? (gain / actualNet) * 100 : 0;

    return { actualNet, actualWR, simNet, simWR, gain, pctBoost, skippedCount: skipped.length, skipped };
  }, [filteredTrades, skipLowScore, skipMistakes, skipOversized, skipOtc, skipDeepGale, avgStake]);

  // All losing trades ordered worst ₹ loss first
  const losses = useMemo(() => {
    return filteredTrades
      .filter((t) => t.outcome === "LOSS" || t.netPnl < -0.5)
      .sort((a, b) => a.netPnl - b.netPnl);
  }, [filteredTrades]);

  const reviewedCount = useMemo(
    () => losses.filter((t) => Boolean(reviews[t.id]?.verdict)).length,
    [losses, reviews]
  );
  const preventableSum = useMemo(
    () =>
      losses
        .filter((t) => reviews[t.id]?.verdict === "preventable")
        .reduce((a, t) => a + Math.abs(t.netPnl), 0),
    [losses, reviews]
  );

  const visibleLosses = useMemo(() => {
    return losses.filter((t) => {
      const r = reviews[t.id];
      if (queueFilter === "UNREVIEWED") return !r?.verdict;
      if (queueFilter === "PREVENTABLE") return r?.verdict === "preventable";
      if (queueFilter === "GOOD") return r?.verdict === "good_loss";
      return true;
    });
  }, [losses, reviews, queueFilter]);

  // Worst leaking pairs & mistakes breakdown
  const leakBuckets = useMemo(() => {
    const byPairLoss = new Map<string, { label: string; count: number; total: number }>();
    for (const t of losses) {
      const cur = byPairLoss.get(t.pair) ?? { label: t.pair, count: 0, total: 0 };
      cur.count += 1;
      cur.total += t.netPnl;
      byPairLoss.set(t.pair, cur);
    }
    const worstPairs = Array.from(byPairLoss.values())
      .sort((a, b) => a.total - b.total)
      .slice(0, 5);

    const byMistake = new Map<string, { label: string; count: number; total: number }>();
    for (const t of filteredTrades) {
      for (const m of t.mistakes ?? []) {
        if (m === "None") continue;
        const cur = byMistake.get(m) ?? { label: m, count: 0, total: 0 };
        cur.count += 1;
        cur.total += t.netPnl;
        byMistake.set(m, cur);
      }
    }
    const worstMistakes = Array.from(byMistake.values())
      .sort((a, b) => a.total - b.total)
      .slice(0, 5);

    return { worstPairs, worstMistakes };
  }, [losses, filteredTrades]);

  const reviewPct = losses.length > 0 ? Math.round((reviewedCount / losses.length) * 100) : 100;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">
          <Scissors className="h-5 w-5 text-loss" />
          Loss Autopsy &amp; &ldquo;Kill Your Leaks&rdquo;
        </h1>
        <p className="text-xs text-ink-muted">
          See how much extra ₹ you keep by cutting preventable losses, and review every losing chart screenshot side-by-side.
        </p>
      </div>

      {/* HERO: "Kill Your Leaks" Profit Simulator */}
      <div className="card border-emerald-500/35 bg-gradient-to-br from-surface via-surface to-emerald-500/8 p-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-profit/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-profit">
                <TrendingUp className="h-3 w-3" /> Profit Leak Simulator
              </span>
              <span className="text-[11px] text-ink-muted">
                Toggle rules below to simulate your real Net P&amp;L without leaks:
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: "Skip Random / Low Score (<50)", on: skipLowScore, set: setSkipLowScore },
                { label: "Skip Tagged Mistakes", on: skipMistakes, set: setSkipMistakes },
                { label: `Skip Oversized Losses (≥2× avg ₹${Math.round(avgStake)})`, on: skipOversized, set: setSkipOversized },
                { label: "Skip OTC Pairs", on: skipOtc, set: setSkipOtc },
                { label: "Skip G2+ Martingale", on: skipDeepGale, set: setSkipDeepGale },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => chip.set(!chip.on)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                    chip.on
                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300"
                      : "border-border bg-elevated text-ink-secondary hover:text-ink"
                  }`}
                >
                  {chip.on ? "✓ " : ""}
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-elevated/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-ink-muted">Actual Net P&amp;L</p>
                <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${sim.actualNet >= 0 ? "text-ink" : "text-loss"}`}>
                  {formatINR(sim.actualNet, { signed: true, decimals: 0 })}
                </p>
                <p className="text-[10px] text-ink-muted">{sim.actualWR.toFixed(1)}% WR</p>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                <p className="text-[10px] uppercase tracking-wider text-emerald-300">Without Leaks</p>
                <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${sim.simNet >= 0 ? "text-profit" : "text-loss"}`}>
                  {formatINR(sim.simNet, { signed: true, decimals: 0 })}
                </p>
                <p className="text-[10px] text-emerald-300/80">{sim.simWR.toFixed(1)}% WR</p>
              </div>
              <div className="rounded-xl border border-border bg-elevated/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-ink-muted">Extra ₹ Kept</p>
                <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${sim.gain > 0 ? "text-profit" : sim.gain < 0 ? "text-loss" : "text-ink-muted"}`}>
                  {formatINR(sim.gain, { signed: true, decimals: 0 })}
                </p>
                <p className="text-[10px] text-ink-muted">
                  {sim.actualNet > 0 ? `${sim.pctBoost >= 0 ? "+" : ""}${sim.pctBoost.toFixed(1)}% boost` : "Simulated delta"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-elevated/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-ink-muted">Trades Filtered</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-warn">
                  {sim.skippedCount}
                </p>
                <p className="text-[10px] text-ink-muted">out of {filteredTrades.length}</p>
              </div>
            </div>
          </div>

          {/* Review Progress */}
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-elevated/60 p-4">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <ShieldCheck className="h-4 w-4 text-accent" /> Loss Review Progress
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-ink">
                {reviewedCount}
                <span className="text-base font-normal text-ink-muted"> / {losses.length}</span>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${reviewPct}%` }}
                />
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-3 text-xs">
              <p className="text-ink-muted">Marked as Preventable Mistakes:</p>
              <p className="mt-0.5 font-mono text-base font-bold text-loss">
                -{formatINR(preventableSum, { decimals: 0 })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Leak Breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-ink">
            <AlertTriangle className="h-4 w-4 text-loss" /> Biggest Rupee Losses by Mistake
          </h2>
          {leakBuckets.worstMistakes.length === 0 ? (
            <p className="py-6 text-center text-xs text-profit">No mistake tags recorded yet!</p>
          ) : (
            <div className="space-y-2 text-xs">
              {leakBuckets.worstMistakes.map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-border bg-elevated/55 px-3.5 py-2.5">
                  <div>
                    <p className="font-semibold text-ink">{item.label}</p>
                    <p className="text-[10px] text-ink-muted">{item.count} trade{item.count === 1 ? "" : "s"}</p>
                  </div>
                  <span className={`font-mono text-sm font-bold ${item.total >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(item.total, { signed: true, decimals: 0 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-4">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-ink">
            <Flame className="h-4 w-4 text-warn" /> Top Losing Pairs (Gross Loss ₹)
          </h2>
          {leakBuckets.worstPairs.length === 0 ? (
            <p className="py-6 text-center text-xs text-profit">Zero losing trades!</p>
          ) : (
            <div className="space-y-2 text-xs">
              {leakBuckets.worstPairs.map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-border bg-elevated/55 px-3.5 py-2.5">
                  <div>
                    <p className="font-mono font-bold text-ink">{item.label}</p>
                    <p className="text-[10px] text-ink-muted">{item.count} losing trade{item.count === 1 ? "" : "s"}</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-loss">
                    {formatINR(item.total, { signed: true, decimals: 0 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Loss Autopsy Queue */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">
            Loss Autopsy Queue ({visibleLosses.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", `All (${losses.length})`],
                ["UNREVIEWED", `Unreviewed (${losses.length - reviewedCount})`],
                ["PREVENTABLE", "Preventable"],
                ["GOOD", "Good Losses"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setQueueFilter(k)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  queueFilter === k
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-elevated text-ink-secondary hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleLosses.length === 0 ? (
          <div className="card py-12 text-center text-xs text-ink-muted">
            No losing trades in this filter — keep up the disciplined execution!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {visibleLosses.map((t) => {
              const r = reviews[t.id];
              return (
                <div
                  key={t.id}
                  className={`card flex flex-col overflow-hidden ${
                    r?.verdict === "preventable"
                      ? "border-rose-500/45"
                      : r?.verdict === "good_loss"
                        ? "border-emerald-500/45"
                        : ""
                  }`}
                >
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-3 border-b border-border bg-elevated/50 px-4 py-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-ink">{t.pair}</span>
                        <span className="rounded bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                          {formatISTDate(t.entryDate)} · {formatISTTime(t.entryTime)}
                        </span>
                        {r?.verdict === "preventable" && (
                          <span className="rounded bg-loss/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-loss">
                            Preventable
                          </span>
                        )}
                        {r?.verdict === "good_loss" && (
                          <span className="rounded bg-profit/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-profit">
                            Good Loss
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {t.notes || t.setupName || "No notes recorded"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-loss">
                        {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditTradeModal(t)}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
                        title="Edit trade"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Chart Screenshot */}
                  <div className="relative bg-black/35">
                    {t.beforeScreenshot ? (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomImg({
                            title: `${t.pair} (${formatINR(t.netPnl, { decimals: 0 })}) — ${t.entryDate}`,
                            src: t.beforeScreenshot!,
                          })
                        }
                        className="group relative block w-full"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={t.beforeScreenshot}
                          alt={`${t.pair} losing chart`}
                          className="h-44 w-full object-contain transition-opacity group-hover:opacity-90"
                        />
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <Eye className="h-3 w-3" /> Zoom
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-28 flex-col items-center justify-center gap-1 text-[11px] text-ink-muted">
                        <ImageOff className="h-5 w-5 opacity-60" />
                        No screenshot attached
                      </div>
                    )}
                  </div>

                  {/* 3-Question Pro Review Form */}
                  <div className="space-y-3 p-4 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          1. HTF Trend Aligned?
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {(["yes", "no"] as const).map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => saveReview(t.id, { htfAligned: v })}
                              className={`rounded-lg border py-1 font-semibold uppercase ${
                                r?.htfAligned === v
                                  ? v === "yes"
                                    ? "border-profit bg-profit/15 text-profit"
                                    : "border-loss bg-loss/15 text-loss"
                                  : "border-border bg-elevated text-ink-secondary"
                              }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          2. Valid Setup / Sweep?
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {(["yes", "no"] as const).map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => saveReview(t.id, { setupValid: v })}
                              className={`rounded-lg border py-1 font-semibold uppercase ${
                                r?.setupValid === v
                                  ? v === "yes"
                                    ? "border-profit bg-profit/15 text-profit"
                                    : "border-loss bg-loss/15 text-loss"
                                  : "border-border bg-elevated text-ink-secondary"
                              }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        3. Final Verdict
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            saveReview(t.id, { verdict: "good_loss" });
                            pushToast("success", `${t.pair} marked as Good Loss (followed process)`);
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-bold ${
                            r?.verdict === "good_loss"
                              ? "border-profit bg-profit/20 text-profit"
                              : "border-border bg-elevated text-ink-secondary hover:text-ink"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Good Loss
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveReview(t.id, { verdict: "preventable" });
                            pushToast("info", `${t.pair} marked as Preventable Mistake`);
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-bold ${
                            r?.verdict === "preventable"
                              ? "border-loss bg-loss/20 text-loss"
                              : "border-border bg-elevated text-ink-secondary hover:text-ink"
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Preventable Mistake
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      className="input-field !py-2 text-xs"
                      placeholder="One-line lesson so you never repeat this loss..."
                      value={r?.lesson ?? ""}
                      onChange={(e) => saveReview(t.id, { lesson: e.target.value })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Screenshot Lightbox */}
      <Modal
        open={Boolean(zoomImg)}
        onClose={() => setZoomImg(null)}
        title={zoomImg?.title ?? "Chart Screenshot"}
        maxWidthClass="max-w-4xl"
      >
        {zoomImg && (
          <div className="overflow-hidden rounded-xl border border-border bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomImg.src}
              alt={zoomImg.title}
              className="max-h-[75vh] w-full object-contain"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

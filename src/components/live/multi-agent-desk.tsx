"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BellOff,
  Bot,
  ChevronDown,
  ChevronUp,
  Eye,
  Minus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { IBT_PATTERNS, IBTPatternDef } from "@/lib/ibt-patterns";
import { AgentResult, AgentSignalsResponse, PairAgentSignal } from "@/lib/multi-agent";
import { Modal } from "@/components/ui/modal";

const AGENT_PREFS_KEY = "rtj_multi_agent_prefs_v1";

function playSignalChime(dir: "UP" | "DOWN") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    // Rising chord for UP (CALL), falling chord for DOWN (PUT)
    const freqs = dir === "UP" ? [523, 659, 784] : [784, 659, 523];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.21);
    });
  } catch {
    // ignore autoplay restriction
  }
}

export function MultiAgentDesk({
  onSelectPair,
}: {
  onSelectPair?: (pairLabel: string) => void;
}) {
  const { filteredTrades, pushToast } = useTrading();
  const [data, setData] = useState<AgentSignalsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedPair, setExpandedPair] = useState<string | null>(null);
  const [monitorOn, setMonitorOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [minConf, setMinConf] = useState(72);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [refModal, setRefModal] = useState<{
    title: string;
    subtitle: string;
    images: string[];
    ruleText?: string;
  } | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);

  const alertedMapRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AGENT_PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.monitorOn === "boolean") setMonitorOn(p.monitorOn);
        if (typeof p.soundOn === "boolean") setSoundOn(p.soundOn);
        if (typeof p.minConf === "number") setMinConf(p.minConf);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistPrefs = (next: { monitorOn?: boolean; soundOn?: boolean; minConf?: number }) => {
    const merged = {
      monitorOn: next.monitorOn ?? monitorOn,
      soundOn: next.soundOn ?? soundOn,
      minConf: next.minConf ?? minConf,
    };
    try {
      window.localStorage.setItem(AGENT_PREFS_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
  };

  // Compute personal Win Rate by pair AND by IBT pattern (powers Agent 5)
  const historyIndex = useMemo(() => {
    const byPair = new Map<string, { w: number; total: number }>();
    const byTag = new Map<string, { w: number; total: number }>();
    for (const t of filteredTrades) {
      if (t.outcome !== "WIN" && t.outcome !== "LOSS") continue;
      const pKey = t.pair.replace(/\s*OTC$/i, "").trim().toUpperCase();
      const curP = byPair.get(pKey) ?? { w: 0, total: 0 };
      curP.total += 1;
      if (t.outcome === "WIN") curP.w += 1;
      byPair.set(pKey, curP);

      const tags = [
        ...(t.smcConcepts ?? []).map((x) => x.toLowerCase()),
        (t.setupName ?? "").toLowerCase(),
      ];
      for (const pat of IBT_PATTERNS) {
        if (pat.tagMatch.some((m) => tags.some((tg) => tg.includes(m)))) {
          const curT = byTag.get(pat.id) ?? { w: 0, total: 0 };
          curT.total += 1;
          if (t.outcome === "WIN") curT.w += 1;
          byTag.set(pat.id, curT);
        }
      }
    }
    return { byPair, byTag };
  }, [filteredTrades]);

  const enrichWithAgent5 = useCallback(
    (sig: PairAgentSignal): PairAgentSignal => {
      const pStat = historyIndex.byPair.get(sig.pair.toUpperCase());
      const patStat = sig.detectedPattern
        ? historyIndex.byTag.get(sig.detectedPattern.patternId)
        : undefined;

      const pairWr = pStat && pStat.total > 0 ? Math.round((pStat.w / pStat.total) * 100) : null;
      const patWr = patStat && patStat.total > 0 ? Math.round((patStat.w / patStat.total) * 100) : null;

      let vote: AgentResult["vote"] = "WAIT";
      let conf = 55;
      let reason = "No matching history yet for this pair/pattern";

      if (patWr !== null && patStat!.total >= 2) {
        if (patWr >= 65 && sig.finalCall !== "WAIT") {
          vote = sig.finalCall;
          conf = Math.min(94, patWr);
          reason = `Your ${sig.detectedPattern!.patternName} WR: ${patWr}% (${patStat!.w}W/${patStat!.total}T)${pairWr !== null ? ` · ${sig.pair}: ${pairWr}%` : ""}`;
        } else if (patWr < 54) {
          vote = "WAIT";
          conf = 35;
          reason = `Low historical edge on ${sig.detectedPattern!.patternName}: ${patWr}% WR`;
        } else {
          reason = `Your ${sig.detectedPattern!.patternName} WR: ${patWr}% (${patStat!.total}T)`;
        }
      } else if (pairWr !== null) {
        reason = `Your ${sig.pair} WR: ${pairWr}% (${pStat!.w}W/${pStat!.total}T)`;
        if (pairWr >= 65 && sig.finalCall !== "WAIT") {
          vote = sig.finalCall;
          conf = Math.min(90, pairWr);
        }
      }

      const agent5: AgentResult = {
        agentId: "personal-history",
        agentName: "Your History Agent",
        vote,
        confidence: conf,
        reason,
      };

      const boost = vote === sig.finalCall && sig.finalCall !== "WAIT" ? (conf >= 75 ? 4 : 2) : 0;
      return {
        ...sig,
        confidence: Math.min(97, sig.confidence + boost),
        agents: [...sig.agents, agent5],
      };
    },
    [historyIndex]
  );

  const notifySignal = useCallback(
    (sig: PairAgentSignal, isTest = false) => {
      const dir = sig.finalCall === "DOWN" ? "DOWN" : "UP";
      if (soundOn) playSignalChime(dir);

      const title = `${isTest ? "TEST " : ""}IBT SIGNAL: ${sig.pair} ${dir === "UP" ? "▲ UP (CALL)" : "▼ DOWN (PUT)"}`;
      const body = `${sig.confidence}% confidence · ${sig.detectedPattern?.patternName ?? "SMC Confluence"} · Expiry ${sig.recommendedExpiry} · News CLEAR`;
      pushToast(dir === "UP" ? "success" : "error", `${title} — ${body}`);

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        const opts = {
          body,
          icon: "/icon.svg",
          badge: "/icon.svg",
          tag: `ibt-${sig.pair}-${dir}`,
          requireInteraction: true,
          data: { url: "/live" },
        };
        if (navigator.serviceWorker?.controller) {
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, opts))
            .catch(() => new Notification(title, opts));
        } else {
          try {
            new Notification(title, opts);
          } catch {
            // ignore
          }
        }
      }
    },
    [soundOn, pushToast]
  );

  const runScan = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      else if (!data) setLoading(true);
      try {
        const res = await fetch(force ? "/api/agent-signals?refresh=1" : "/api/agent-signals");
        if (!res.ok) return;
        const json = (await res.json()) as AgentSignalsResponse;
        setData(json);
        setSecondsLeft(60);

        if (monitorOn && json.marketOpen) {
          const now = Date.now();
          for (const rawSig of json.signals) {
            const sig = enrichWithAgent5(rawSig);
            if (sig.finalCall !== "WAIT" && sig.confidence >= minConf && sig.newsRisk === "CLEAR") {
              const key = `${sig.pair}-${sig.finalCall}`;
              const lastAlerted = alertedMapRef.current.get(key) ?? 0;
              if (now - lastAlerted > 5 * 60_000) {
                alertedMapRef.current.set(key, now);
                notifySignal(sig, false);
                break; // alert top signal cleanly without spamming
              }
            }
          }
        }
      } catch {
        // silent retry
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [data, monitorOn, minConf, enrichWithAgent5, notifySignal]
  );

  useEffect(() => {
    runScan(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scan every 60s when Monitor is ON
  useEffect(() => {
    if (!monitorOn) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          runScan(false);
          return 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [monitorOn, runScan]);

  const enrichedSignals = useMemo(() => {
    if (!data?.signals) return [];
    return data.signals
      .map(enrichWithAgent5)
      .sort((a, b) => {
        const aa = a.finalCall !== "WAIT" ? 1 : 0;
        const ba = b.finalCall !== "WAIT" ? 1 : 0;
        if (aa !== ba) return ba - aa;
        return b.confidence - a.confidence;
      });
  }, [data, enrichWithAgent5]);

  const actionableCount = enrichedSignals.filter((s) => s.finalCall !== "WAIT").length;

  const triggerTest = () => {
    const sample: PairAgentSignal = enrichedSignals[0] ?? {
      pair: "EUR/USD",
      base: "EUR",
      quote: "USD",
      tvSymbol: "FX:EURUSD",
      price: 1.0542,
      decimals: 5,
      finalCall: "UP",
      confidence: 84,
      recommendedExpiry: "1m",
      newsRisk: "CLEAR",
      detectedPattern: {
        patternId: "trap",
        patternName: "TRAP",
        direction: "UP",
        strength: 86,
        reason: "Bear Trap reversal confirmed",
        idealExpiry: "1m",
        refImages: ["/ibt-patterns/trap-1.jpg", "/ibt-patterns/trap-2.jpg"],
      },
      allPatternsDetected: [],
      agents: [],
      summary: "Test signal",
      updatedAt: new Date().toISOString(),
    };
    notifySignal(
      { ...sample, finalCall: sample.finalCall === "DOWN" ? "DOWN" : "UP", confidence: Math.max(82, sample.confidence) },
      true
    );
  };

  const openPatternRef = (pat: IBTPatternDef) => {
    setRefModal({
      title: `IBT Course: ${pat.name}`,
      subtitle: `${pat.courseCount} course charts studied · Ideal expiry: ${pat.idealExpiry}`,
      images: pat.refImages,
      ruleText: `▲ UP: ${pat.bullishRule}  |  ▼ DOWN: ${pat.bearishRule}`,
    });
  };

  return (
    <div className="card space-y-4 border-indigo-500/35 bg-gradient-to-br from-surface via-surface to-indigo-500/5 p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Bot className="h-5 w-5 text-accent" />
              Multi-Agent IBT Signal Desk
            </h2>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                monitorOn
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-border bg-elevated text-ink-muted"
              }`}
            >
              {monitorOn ? `● Monitoring · ${secondsLeft}s` : "Paused"}
            </span>
            {actionableCount > 0 && (
              <span className="rounded-full bg-profit/20 px-2 py-0.5 text-[10px] font-bold text-profit">
                {actionableCount} Active Call{actionableCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            5 live agents scanning 1m &amp; 5m candles against your <strong>192 IBT Course Strategy charts</strong> + <strong>56 DeltaTrade trades</strong> + Forex Factory news
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = !monitorOn;
              setMonitorOn(next);
              persistPrefs({ monitorOn: next });
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              monitorOn
                ? "border-profit/45 bg-profit/15 text-profit"
                : "border-border bg-elevated text-ink-secondary"
            }`}
          >
            {monitorOn ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
            {monitorOn ? "Auto Alerts ON" : "Alerts OFF"}
          </button>

          <select
            value={minConf}
            onChange={(e) => {
              const v = Number(e.target.value);
              setMinConf(v);
              persistPrefs({ minConf: v });
            }}
            className="input-field !w-auto !py-1.5 text-xs font-semibold"
            title="Minimum confidence % to notify"
          >
            <option value={65}>Min 65%</option>
            <option value={72}>Min 72%</option>
            <option value={80}>Min 80%</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              persistPrefs({ soundOn: next });
            }}
            className="btn-secondary !px-2.5 !py-1.5 !text-xs"
            title="Toggle chime"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5 text-profit" /> : <VolumeX className="h-3.5 w-3.5 text-ink-muted" />}
          </button>

          <button type="button" onClick={triggerTest} className="btn-secondary !py-1.5 !text-xs">
            Test Alert
          </button>

          <button
            type="button"
            onClick={() => runScan(true)}
            disabled={refreshing}
            className="btn-primary !py-1.5 !text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Scan Now
          </button>
        </div>
      </div>

      {/* The 5 Agents Status Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { name: "1. IBT Pattern", desc: "7 Course Setups (1m)" },
          { name: "2. HTF Structure", desc: "EMA 9/21/50 + BOS (5m)" },
          { name: "3. Candle Quality", desc: "Clean Body vs Chop" },
          { name: "4. News & KZ", desc: "FF Red/Med Veto" },
          { name: "5. Your History", desc: "56 Real Trades WR" },
        ].map((a) => (
          <div key={a.name} className="rounded-xl border border-border bg-elevated/60 px-3 py-2">
            <p className="text-[11px] font-bold text-ink">{a.name}</p>
            <p className="text-[10px] text-ink-muted">{a.desc}</p>
          </div>
        ))}
      </div>

      {data?.message && (
        <div className="rounded-xl border border-warn/40 bg-warn/10 px-3.5 py-2 text-xs text-ink-secondary">
          {data.message}
        </div>
      )}

      {/* Live Pair Signal Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-elevated" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {enrichedSignals.map((sig) => {
            const isUp = sig.finalCall === "UP";
            const isDown = sig.finalCall === "DOWN";
            const expanded = expandedPair === sig.pair;
            return (
              <div
                key={sig.pair}
                className={`rounded-2xl border p-4 transition-all ${
                  isUp
                    ? "border-emerald-400/60 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.12)]"
                    : isDown
                      ? "border-rose-400/60 bg-rose-500/10 shadow-[0_0_20px_rgba(244,63,94,0.12)]"
                      : "border-border bg-elevated/45"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-bold text-ink">{sig.pair}</span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {sig.price > 0 ? sig.price.toFixed(sig.decimals) : "—"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      {sig.detectedPattern ? (
                        <span className="font-semibold text-accent">
                          {sig.detectedPattern.patternName} · {sig.recommendedExpiry}
                        </span>
                      ) : (
                        <span>Scanning IBT setups…</span>
                      )}
                    </p>
                  </div>

                  {/* UP / DOWN / WAIT Signal Pill */}
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                        isUp
                          ? "bg-profit text-white"
                          : isDown
                            ? "bg-loss text-white"
                            : "bg-surface border border-border text-ink-muted"
                      }`}
                    >
                      {isUp ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : isDown ? (
                        <ArrowDownRight className="h-3.5 w-3.5" />
                      ) : (
                        <Minus className="h-3.5 w-3.5" />
                      )}
                      {sig.finalCall}
                    </span>
                    <p className="mt-0.5 font-mono text-[10px] font-bold text-ink-muted">
                      {sig.confidence}% conf
                    </p>
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-[11px] text-ink-secondary">{sig.summary}</p>

                {/* News pill + Quick Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                      sig.newsRisk === "CLEAR"
                        ? "text-profit"
                        : sig.newsRisk === "HIGH"
                          ? "text-loss"
                          : "text-warn"
                    }`}
                  >
                    {sig.newsRisk === "CLEAR" ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    )}
                    {sig.newsRisk === "CLEAR" ? "News Clear" : `${sig.newsRisk} News`}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {sig.detectedPattern && (
                      <button
                        type="button"
                        onClick={() =>
                          setRefModal({
                            title: `${sig.pair} — ${sig.detectedPattern!.patternName} Reference`,
                            subtitle: `Detected ${sig.detectedPattern!.direction} · Suggested expiry ${sig.detectedPattern!.idealExpiry}`,
                            images: sig.detectedPattern!.refImages,
                            ruleText: sig.detectedPattern!.reason,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-accent/15 px-2 py-1 text-[10px] font-semibold text-accent hover:bg-accent/25"
                        title="Compare with IBT course reference chart"
                      >
                        <Eye className="h-3 w-3" /> Ref
                      </button>
                    )}
                    {onSelectPair && (
                      <button
                        type="button"
                        onClick={() => onSelectPair(sig.pair)}
                        className="rounded-lg bg-elevated px-2 py-1 text-[10px] font-semibold text-ink hover:bg-subtle"
                      >
                        Chart
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedPair(expanded ? null : sig.pair)}
                      className="rounded-lg bg-elevated p-1 text-ink-muted hover:text-ink"
                      title="Show all 5 agent votes"
                    >
                      {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expandable 5-Agent Vote Breakdown */}
                {expanded && (
                  <div className="mt-3 space-y-1.5 border-t border-border/70 pt-2.5 text-[11px]">
                    {sig.agents.map((ag) => (
                      <div key={ag.agentId} className="rounded-lg bg-surface/80 px-2.5 py-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-ink">{ag.agentName}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              ag.vote === "UP"
                                ? "bg-profit/20 text-profit"
                                : ag.vote === "DOWN"
                                  ? "bg-loss/20 text-loss"
                                  : ag.vote === "VETO"
                                    ? "bg-loss text-white"
                                    : "bg-elevated text-ink-muted"
                            }`}
                          >
                            {ag.vote} · {ag.confidence}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-ink-muted">{ag.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible IBT Course Visual Reference Library (All 7 Folders / 192 Charts) */}
      <div className="border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowLibrary((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-ink-secondary hover:text-ink"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            IBT Course Reference Library (7 Strategies · 192 Charts Studied)
          </span>
          {showLibrary ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showLibrary && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {IBT_PATTERNS.map((pat) => (
              <button
                key={pat.id}
                type="button"
                onClick={() => openPatternRef(pat)}
                className="group overflow-hidden rounded-xl border border-border bg-elevated text-left transition-all hover:border-accent"
              >
                <div className="h-16 w-full overflow-hidden bg-black/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pat.refImages[0]}
                    alt={pat.name}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                </div>
                <div className="p-2">
                  <p className="truncate text-[10px] font-bold text-ink">{pat.name}</p>
                  <p className="text-[9px] text-ink-muted">
                    {pat.courseCount} imgs · {pat.idealExpiry}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-[10px] text-ink-muted">
        Multi-agent algorithmic monitoring &amp; alerts only — always verify the pattern visually on Quotex before placing any manual trade. Not financial advice.
      </p>

      {/* Reference Image Comparison Modal */}
      <Modal
        open={Boolean(refModal)}
        onClose={() => setRefModal(null)}
        title={refModal?.title ?? "IBT Pattern Reference"}
        subtitle={refModal?.subtitle}
        maxWidthClass="max-w-4xl"
      >
        {refModal && (
          <div className="space-y-4">
            {refModal.ruleText && (
              <div className="rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-xs text-ink">
                {refModal.ruleText}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {refModal.images.map((src, i) => (
                <div key={src} className="overflow-hidden rounded-xl border border-border bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${refModal.title} example ${i + 1}`}
                    className="max-h-[60vh] w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertOctagon, ArrowRight, CheckCircle2, MinusCircle, XCircle, Zap } from "lucide-react";
import { LiveKillzoneWidget } from "@/components/dashboard/live-killzone-widget";
import { MultiAgentDesk } from "@/components/live/multi-agent-desk";
import { useTrading } from "@/context/trading-context";
import { useAuth } from "@/context/auth-context";
import { useNewsGuardian } from "@/components/layout/news-guardian";
import { calculateBinaryPnl, calculateBreakEvenWinRate } from "@/lib/charges";
import { detectKillzoneFromIST, formatINR, getTodayIST } from "@/lib/format";
import { BinaryOutcome, SMCConcept, Trade } from "@/lib/types";

const CHART_PAIRS = [
  { label: "EUR/USD", tv: "FX:EURUSD" },
  { label: "GBP/USD", tv: "FX:GBPUSD" },
  { label: "USD/JPY", tv: "FX:USDJPY" },
  { label: "AUD/USD", tv: "FX:AUDUSD" },
  { label: "USD/CAD", tv: "FX:USDCAD" },
  { label: "XAU/USD", tv: "OANDA:XAUUSD" },
  { label: "AUD/CAD", tv: "FX:AUDCAD" },
  { label: "CHF/JPY", tv: "FX:CHFJPY" },
  { label: "GBP/JPY", tv: "FX:GBPJPY" },
  { label: "EUR/JPY", tv: "FX:EURJPY" },
  { label: "BTC/USD", tv: "BINANCE:BTCUSDT" },
];

const QUICK_CONCEPTS: SMCConcept[] = ["IFVG", "FVG", "CFVG", "Trap", "Gap Sweep", "Bag", "Liquidity Sweep", "Order Block"];
const QUICK_STAKES = [100, 200, 500, 1000, 2000];

function TradingViewWidget({ symbol, theme }: { symbol: string; theme: "dark" | "light" }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol,
      interval: "1",
      timezone: "Asia/Kolkata",
      theme,
      style: "1",
      locale: "en",
      enable_publishing: false,
      allow_symbol_change: true,
      hide_side_toolbar: false,
      support_host: "https://www.tradingview.com",
    });
    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container__widget";
    wrapper.style.height = "100%";
    wrapper.style.width = "100%";
    el.appendChild(wrapper);
    el.appendChild(script);
    return () => {
      el.innerHTML = "";
    };
  }, [symbol, theme]);

  return <div ref={containerRef} className="tradingview-widget-container h-[440px] w-full overflow-hidden rounded-xl" />;
}

export default function LiveDeskPage() {
  const { user } = useAuth();
  const {
    theme,
    accounts,
    activeBaseStake,
    filteredTrades,
    addTrade,
    openEditTradeModal,
    playbooks,
  } = useTrading();
  const { events } = useNewsGuardian();

  const [selectedPair, setSelectedPair] = useState(CHART_PAIRS[0]);

  // Honor ?pair=EUR/USD when jumping from the Dashboard Live Market Scanner
  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("pair");
    if (!param) return;
    const match = CHART_PAIRS.find((p) => p.label.toUpperCase() === param.toUpperCase());
    if (match) setSelectedPair(match);
  }, []);
  const [stake, setStake] = useState(String(activeBaseStake || 100));
  const [payoutPct, setPayoutPct] = useState("85");
  const [concepts, setConcepts] = useState<SMCConcept[]>(["IFVG", "Trap"]);
  const [isOtc, setIsOtc] = useState(false);

  const todayIST = getTodayIST();
  const todayTrades = useMemo(
    () =>
      filteredTrades
        .filter((t) => t.entryDate === todayIST)
        .sort((a, b) => b.entryTime.localeCompare(a.entryTime)),
    [filteredTrades, todayIST]
  );

  const upcomingNews = useMemo(() => {
    const now = Date.now();
    return events
      .filter((e) => (e.impact === "High" || e.impact === "Medium") && e.timestampMs >= now - 15 * 60_000)
      .slice(0, 5);
  }, [events]);

  const toggleConcept = (c: SMCConcept) => {
    setConcepts((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const quickLog = (outcome: BinaryOutcome) => {
    const s = Math.max(10, Number(stake) || 100);
    const p = Math.max(50, Math.min(99, Number(payoutPct) || 85));
    const net = calculateBinaryPnl(s, p, outcome);
    const nowTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    const pairLabel = isOtc ? `${selectedPair.label} OTC` : selectedPair.label;
    const strat = concepts.join(" + ") || "IFVG";
    const acc = accounts[0];
    const nowIso = new Date().toISOString();

    const trade: Trade = {
      id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: user?.id ?? "local",
      accountId: acc?.id ?? "acc-quotex",
      platformId: acc?.platformId ?? "quotex",
      mode: "BINARY",
      marketType: isOtc ? "BINARY_OTC" : "BINARY_LIVE",
      pair: pairLabel,
      direction: "UP",
      entryDate: todayIST,
      entryTime: nowTime,
      timeframe: "1m",
      killzone: detectKillzoneFromIST(nowTime, isOtc),
      htfBias: "Bullish",
      stake: s,
      payoutPct: p,
      expiry: "1m",
      outcome,
      martingaleStep: "BASE",
      grossPnl: net,
      netPnl: net,
      setupId: playbooks[0]?.id,
      setupName: strat,
      smcConcepts: concepts,
      emotions: outcome === "WIN" ? ["Calm", "Focused"] : ["Calm"],
      mistakes: ["None"],
      followedRuleIds: [],
      ruleScore: outcome === "WIN" ? 100 : 86,
      notes: `Strategy: ${strat} · Quick Live Desk`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    addTrade(trade);
  };

  const beWr = calculateBreakEvenWinRate(Number(payoutPct) || 85);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">
            <Zap className="h-5 w-5 text-emerald-400" />
            Live Trading Desk
          </h1>
          <p className="text-xs text-ink-muted">
            Real-time IST Killzone clock, live TradingView charts, 1-tap ₹ Quotex logging &amp; news guardrails.
          </p>
        </div>
      </div>

      {/* Real-Time IST Clock + Target + Cooldown */}
      <LiveKillzoneWidget />

      {/* 5-Agent Real-Time IBT Signal Desk (UP / DOWN / WAIT + Push Alerts) */}
      <MultiAgentDesk
        onSelectPair={(pairLabel) => {
          const match = CHART_PAIRS.find(
            (p) => p.label.toUpperCase() === pairLabel.toUpperCase()
          );
          if (match) setSelectedPair(match);
        }}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Live TradingView Chart */}
        <div className="card space-y-3 p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {CHART_PAIRS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSelectedPair(p)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition-all ${
                  selectedPair.label === p.label
                    ? "border-accent bg-accent/20 text-accent"
                    : "border-border bg-elevated text-ink-secondary hover:text-ink"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <TradingViewWidget symbol={selectedPair.tv} theme={theme} />
        </div>

        {/* 1-Tap Quick Session Logger */}
        <div className="card flex flex-col justify-between space-y-4 p-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">1-Tap Quotex Logger (₹)</h2>
              <button
                type="button"
                onClick={() => setIsOtc((v) => !v)}
                className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                  isOtc ? "border-warn/50 bg-warn/15 text-warn" : "border-profit/50 bg-profit/15 text-profit"
                }`}
              >
                {isOtc ? "OTC" : "LIVE"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="label-text">Stake (₹)</label>
                <input
                  type="number"
                  min={10}
                  className="input-field font-mono font-bold tabular-nums"
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                />
              </div>
              <div>
                <label className="label-text">Payout % (BE {beWr.toFixed(1)}%)</label>
                <input
                  type="number"
                  min={50}
                  max={99}
                  className="input-field font-mono font-bold tabular-nums"
                  value={payoutPct}
                  onChange={(e) => setPayoutPct(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_STAKES.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setStake(String(amt))}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold ${
                    Number(stake) === amt
                      ? "border-accent bg-accent/20 text-accent"
                      : "border-border bg-elevated text-ink-secondary"
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>

            <div>
              <p className="label-text">Setup Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CONCEPTS.map((c) => {
                  const active = concepts.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleConcept(c)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        active
                          ? "border-indigo-400 bg-indigo-500/20 text-indigo-300"
                          : "border-border bg-elevated text-ink-secondary"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => quickLog("WIN")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-profit py-3 text-sm font-bold text-white shadow-lg transition-transform hover:brightness-110 active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4" />
              WIN (+{formatINR(calculateBinaryPnl(Number(stake) || 100, Number(payoutPct) || 85, "WIN"), { decimals: 0 })})
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickLog("LOSS")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-loss py-2.5 text-xs font-bold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
              >
                <XCircle className="h-4 w-4" />
                LOSS (-{formatINR(Number(stake) || 100, { decimals: 0 })})
              </button>
              <button
                type="button"
                onClick={() => quickLog("REFUND")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-elevated py-2.5 text-xs font-bold text-ink hover:bg-subtle"
              >
                <MinusCircle className="h-4 w-4" />
                BREAK EVEN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Today's Live Log + Upcoming News */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">Today&apos;s Live Session ({todayTrades.length})</h3>
            <Link href="/trades" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Full Tradebook <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {todayTrades.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              No trades logged today yet. Tap WIN / LOSS above as you trade!
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border">
              {todayTrades.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openEditTradeModal(t)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs hover:bg-elevated"
                >
                  <div>
                    <span className="font-semibold text-ink">{t.pair}</span>
                    <span className="ml-2 text-ink-muted">{t.entryTime} IST</span>
                  </div>
                  <span className={`font-mono font-bold ${t.netPnl > 0 ? "text-profit" : t.netPnl < 0 ? "text-loss" : "text-ink-muted"}`}>
                    {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <AlertOctagon className="h-4 w-4 text-loss" />
              Upcoming High &amp; Medium News (IST)
            </h3>
            <Link href="/news" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Full Calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {upcomingNews.length === 0 ? (
            <p className="py-8 text-center text-xs text-profit">
              Clear calendar ahead — safe for clean SMC entries!
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border text-xs">
              {upcomingNews.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span
                      className={`mr-1.5 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        ev.impact === "High"
                          ? "bg-rose-500/20 text-loss"
                          : "bg-amber-500/20 text-amber-400"
                      }`}
                    >
                      {ev.impact.toUpperCase()}
                    </span>
                    <span className="font-mono font-bold text-ink">{ev.country}</span>
                    <span className="ml-1.5 truncate text-ink-secondary">{ev.title}</span>
                  </div>
                  <span className="shrink-0 font-mono font-semibold text-ink-muted">
                    {ev.istTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

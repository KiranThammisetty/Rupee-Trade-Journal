"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ShieldCheck, Upload, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useTrading } from "@/context/trading-context";
import { useAuth } from "@/context/auth-context";
import { POPULAR_PAIRS } from "@/lib/charges";
import { detectKillzoneFromIST, formatINR, getTodayIST } from "@/lib/format";
import {
  BinaryOutcome,
  EmotionTag,
  KillzoneSession,
  MarketType,
  MistakeTag,
  SMCConcept,
  Timeframe,
  Trade,
} from "@/lib/types";

const SMC_CONCEPTS: SMCConcept[] = [
  "IFVG",
  "FVG",
  "CFVG",
  "Trap",
  "Gap Sweep",
  "Bag",
  "Liquidity Sweep",
  "Order Block",
  "BOS",
  "CHoCH",
  "Inducement",
  "Mitigation",
  "Supply/Demand",
  "Breaker Block",
  "S/R Rejection",
];

const KILLZONES: KillzoneSession[] = [
  "Asian (5:30–10:30 AM)",
  "London (12:30–4:30 PM)",
  "London/NY Overlap (5:30–9:30 PM)",
  "New York (6:30–10:30 PM)",
  "OTC / Off-Session",
];

const TIMEFRAMES: Timeframe[] = ["15s", "1m", "3m", "5m", "15m", "H1", "H4", "D1"];

const EMOTIONS: EmotionTag[] = [
  "Calm", "Focused", "Confident", "FOMO", "Revenge", "Greedy", "Hesitant", "Anxious",
];

const MISTAKES: MistakeTag[] = [
  "None",
  "Over-Martingale",
  "Entered OTC Chop",
  "No Liquidity Sweep",
  "Early Entry",
  "Traded Against HTF",
  "Overtraded",
  "Revenge Entry",
  "Ignored News",
];

const QUICK_STRATEGIES = [
  "IFVG",
  "Gap Sweep",
  "Trap + IFVG",
  "Trap + FVG + IFVG",
  "Trap + FVG",
  "Ifvg + Fvg",
  "Bag",
  "CFVG",
  "Liquidity sweep + FVG + TRAP",
];

const OUTCOME_OPTIONS: { key: BinaryOutcome; label: string; activeClass: string }[] = [
  {
    key: "WIN",
    label: "WIN",
    activeClass: "border-emerald-400/80 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.28)]",
  },
  {
    key: "LOSS",
    label: "LOSS",
    activeClass: "border-rose-400/80 bg-rose-500/20 text-rose-300 shadow-[0_0_16px_rgba(244,63,94,0.28)]",
  },
  {
    key: "REFUND",
    label: "BREAK EVEN",
    activeClass: "border-amber-400/80 bg-amber-500/20 text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.22)]",
  },
  {
    key: "HEDGE",
    label: "HEDGE",
    activeClass: "border-indigo-400/80 bg-indigo-500/20 text-indigo-300 shadow-[0_0_16px_rgba(99,102,241,0.28)]",
  },
];

export function TradeModal() {
  const { user } = useAuth();
  const {
    isTradeModalOpen,
    editingTrade,
    prefillDate,
    closeTradeModal,
    accounts,
    playbooks,
    rules,
    activeBaseStake,
    addTrade,
    updateTrade,
  } = useTrading();

  const activeRules = useMemo(() => rules.filter((r) => r.active), [rules]);

  // Image 1 fields (NO Trade Side / Direction per user request, strictly INR ₹)
  const [symbol, setSymbol] = useState("");
  const [strategyInput, setStrategyInput] = useState("");
  const [entryAmount, setEntryAmount] = useState("");
  const [profitPrice, setProfitPrice] = useState("");
  const [outcome, setOutcome] = useState<BinaryOutcome>("WIN");
  const [screenshot, setScreenshot] = useState<string | undefined>();
  const [isDragging, setIsDragging] = useState(false);
  const [notes, setNotes] = useState("");

  // Image 2 fields (exact layout & controls)
  const [entryDate, setEntryDate] = useState(getTodayIST());
  const [entryTime, setEntryTime] = useState("18:30");
  const [timeframe, setTimeframe] = useState<Timeframe>("1m");
  const [htfBias, setHtfBias] = useState<"Bullish" | "Bearish" | "Ranging">("Bullish");
  const [marketType, setMarketType] = useState<MarketType>("BINARY_LIVE");
  const [killzone, setKillzone] = useState<KillzoneSession>("London/NY Overlap (5:30–9:30 PM)");
  const [setupId, setSetupId] = useState("");
  const [smcConcepts, setSmcConcepts] = useState<SMCConcept[]>(["FVG", "Liquidity Sweep"]);
  const [emotions, setEmotions] = useState<EmotionTag[]>(["Calm"]);
  const [mistakes, setMistakes] = useState<MistakeTag[]>(["None"]);
  const [followedRuleIds, setFollowedRuleIds] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isTradeModalOpen) return;
    setError(null);
    if (editingTrade) {
      setSymbol(editingTrade.pair);
      const rawStrat =
        editingTrade.notes?.match(/Strategy:\s*([^·\n]+)/i)?.[1]?.trim() ||
        editingTrade.setupName ||
        "";
      setStrategyInput(rawStrat);
      const stake = editingTrade.stake ?? (editingTrade.netPnl < 0 ? Math.abs(editingTrade.netPnl) : 0);
      setEntryAmount(stake ? String(stake) : "");
      if (editingTrade.outcome === "WIN") {
        setProfitPrice(String(stake + editingTrade.netPnl));
      } else if (editingTrade.outcome === "LOSS") {
        setProfitPrice("0");
      } else {
        setProfitPrice(stake ? String(stake) : "0");
      }
      setOutcome(editingTrade.outcome);
      setScreenshot(editingTrade.beforeScreenshot || editingTrade.afterScreenshot);
      setNotes(editingTrade.notes ?? "");

      setEntryDate(editingTrade.entryDate);
      setEntryTime(editingTrade.entryTime);
      setTimeframe(editingTrade.timeframe);
      setHtfBias(editingTrade.htfBias);
      setMarketType(editingTrade.marketType);
      setKillzone(editingTrade.killzone);
      setSetupId(editingTrade.setupId ?? "");
      setSmcConcepts(editingTrade.smcConcepts ?? []);
      setEmotions(editingTrade.emotions ?? ["Calm"]);
      setMistakes(editingTrade.mistakes ?? ["None"]);
      setFollowedRuleIds(editingTrade.followedRuleIds ?? []);
    } else {
      const d = prefillDate || getTodayIST();
      const nowTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      setSymbol("");
      setStrategyInput("");
      setEntryAmount(activeBaseStake ? String(activeBaseStake) : "");
      setProfitPrice("");
      setOutcome("WIN");
      setScreenshot(undefined);
      setNotes("");

      setEntryDate(d);
      setEntryTime(nowTime || "18:30");
      setTimeframe("1m");
      setHtfBias("Bullish");
      setMarketType("BINARY_LIVE");
      setKillzone(detectKillzoneFromIST(nowTime || "18:30", false));
      setSetupId(playbooks[0]?.id ?? "");
      setSmcConcepts(["FVG", "Liquidity Sweep"]);
      setEmotions(["Calm"]);
      setMistakes(["None"]);
      setFollowedRuleIds(activeRules.map((r) => r.id));
    }
  }, [isTradeModalOpen, editingTrade, prefillDate, playbooks, activeRules, activeBaseStake]);

  const readImageFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 3_500_000) {
      setError("Screenshot must be under 3.5 MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setScreenshot(String(reader.result));
    reader.readAsDataURL(file);
  }, []);

  // Global Ctrl+V clipboard image paste while modal is open
  useEffect(() => {
    if (!isTradeModalOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            readImageFile(file);
          }
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [isTradeModalOpen, readImageFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readImageFile(file);
  };

  // Compute exact INR Net P&L and payout % matching DeltaTrade format
  const calc = useMemo(() => {
    const entry = Math.max(0, Number(entryAmount) || 0);
    const exit = Math.max(0, Number(profitPrice) || 0);
    let netPnl = 0;

    if (outcome === "WIN") {
      // DeltaTrade convention: exitPrice = total return (e.g. Entry 1000, Return 1940 → +940).
      // If user enters a value smaller than Entry (direct profit e.g. 940), treat it gracefully as profit when > 0.
      if (exit > 0) netPnl = exit > entry ? exit - entry : exit;
      else netPnl = Math.round(entry * 0.85 * 100) / 100;
    } else if (outcome === "LOSS") {
      netPnl = -entry;
    } else {
      // BREAK EVEN / HEDGE
      netPnl = exit > 0 && entry > 0 ? exit - entry : 0;
    }

    netPnl = Math.round(netPnl * 100) / 100;
    const payoutPct =
      outcome === "WIN" && entry > 0 ? Math.round((netPnl / entry) * 100) : 85;
    const ruleScore =
      activeRules.length > 0
        ? Math.round((followedRuleIds.length / activeRules.length) * 100)
        : 100;

    return { entry, exit, netPnl, payoutPct, ruleScore };
  }, [entryAmount, profitPrice, outcome, followedRuleIds, activeRules.length]);

  const toggleArr = <T,>(arr: T[], item: T, setter: (v: T[]) => void) => {
    setter(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);
  };

  const toggleMistake = (m: MistakeTag) => {
    if (m === "None") {
      setMistakes(["None"]);
      return;
    }
    setMistakes((prev) => {
      const cleaned = prev.filter((x) => x !== "None");
      const next = cleaned.includes(m) ? cleaned.filter((x) => x !== m) : [...cleaned, m];
      return next.length ? next : ["None"];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPair = symbol.trim().toUpperCase();
    if (!cleanPair) {
      setError("Please enter a Symbol / Pair (e.g. EUR/USD, AUD/CAD OTC).");
      return;
    }
    if (calc.entry <= 0) {
      setError("Please enter an Entry Amount (₹) greater than 0.");
      return;
    }

    const setup = playbooks.find((p) => p.id === setupId);
    const cleanStrat = strategyInput.trim();
    const noteParts: string[] = [];
    if (cleanStrat && !notes.toLowerCase().includes("strategy:")) {
      noteParts.push(`Strategy: ${cleanStrat}`);
    }
    if (notes.trim()) noteParts.push(notes.trim());

    const isOtc = cleanPair.includes("OTC") || marketType === "BINARY_OTC";
    const account = accounts[0];
    const now = new Date().toISOString();

    const trade: Trade = {
      id: editingTrade?.id ?? `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user?.id ?? "local",
      accountId: editingTrade?.accountId ?? account?.id ?? "acc-quotex",
      platformId: editingTrade?.platformId ?? account?.platformId ?? user?.defaultPlatformId ?? "quotex",
      mode: marketType === "FOREX" || marketType === "METALS" ? "FOREX" : "BINARY",
      marketType: isOtc && marketType === "BINARY_LIVE" ? "BINARY_OTC" : marketType,
      pair: cleanPair,
      // Preserve existing direction on edit; default UP when hidden per user's instruction
      direction: editingTrade?.direction ?? (htfBias === "Bearish" ? "DOWN" : "UP"),
      entryDate,
      entryTime,
      timeframe,
      killzone,
      htfBias,
      stake: calc.entry,
      payoutPct: calc.payoutPct,
      expiry: editingTrade?.expiry ?? "1m",
      outcome,
      martingaleStep: editingTrade?.martingaleStep ?? "BASE",
      grossPnl: calc.netPnl,
      netPnl: calc.netPnl,
      setupId: setup?.id,
      setupName: cleanStrat || setup?.name,
      smcConcepts,
      emotions: emotions.length ? emotions : ["Calm"],
      mistakes: mistakes.length ? mistakes : ["None"],
      followedRuleIds,
      ruleScore: calc.ruleScore,
      notes: noteParts.join(" · "),
      beforeScreenshot: screenshot,
      afterScreenshot: editingTrade?.afterScreenshot,
      createdAt: editingTrade?.createdAt ?? now,
      updatedAt: now,
    };

    if (editingTrade) updateTrade(trade);
    else addTrade(trade);
    closeTradeModal();
  };

  return (
    <Modal
      open={isTradeModalOpen}
      onClose={closeTradeModal}
      title={editingTrade ? `Edit Trade — ${editingTrade.pair}` : "Log New Trade"}
      subtitle="INR (₹) · Paste screenshot directly with Ctrl+V"
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSave} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs font-medium text-loss">
            {error}
          </div>
        )}

        {/* ===== IMAGE 1 SECTION (No Trade Side / Direction, INR ₹) ===== */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Symbol
            </label>
            <input
              list="quick-pairs"
              className="input-field uppercase font-medium"
              placeholder="E.G. EUR/USD, AUD/CAD OTC"
              value={symbol}
              onChange={(e) => {
                const v = e.target.value;
                setSymbol(v);
                if (v.toUpperCase().includes("OTC")) {
                  setMarketType("BINARY_OTC");
                  setKillzone("OTC / Off-Session");
                }
              }}
            />
            <datalist id="quick-pairs">
              {POPULAR_PAIRS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Strategy / Setup
            </label>
            <input
              list="quick-strategies"
              className="input-field"
              placeholder="e.g. Trap + IFVG, Gap Sweep"
              value={strategyInput}
              onChange={(e) => setStrategyInput(e.target.value)}
            />
            <datalist id="quick-strategies">
              {QUICK_STRATEGIES.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Date / Time / Chart TF / HTF Bias / Market Type (Image 2 Row 1) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label className="label-text">Date (IST)</label>
            <input
              type="date"
              className="input-field !px-2.5 text-xs"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Time (IST)</label>
            <input
              type="time"
              className="input-field !px-2.5 font-mono text-xs"
              value={entryTime}
              onChange={(e) => {
                setEntryTime(e.target.value);
                setKillzone(detectKillzoneFromIST(e.target.value, marketType === "BINARY_OTC"));
              }}
            />
          </div>
          <div>
            <label className="label-text">Chart TF</label>
            <select
              className="input-field font-mono text-xs"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as Timeframe)}
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf}>
                  {tf}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">HTF Bias</label>
            <select
              className="input-field text-xs"
              value={htfBias}
              onChange={(e) => setHtfBias(e.target.value as "Bullish" | "Bearish" | "Ranging")}
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Ranging">Ranging</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="label-text">Market Type</label>
            <select
              className="input-field text-xs"
              value={marketType}
              onChange={(e) => {
                const next = e.target.value as MarketType;
                setMarketType(next);
                setKillzone(detectKillzoneFromIST(entryTime, next === "BINARY_OTC"));
              }}
            >
              <option value="BINARY_LIVE">Binary Live</option>
              <option value="BINARY_OTC">Binary OTC</option>
              <option value="FOREX">Forex (SMC)</option>
              <option value="METALS">Gold / Metals</option>
              <option value="CRYPTO">Crypto OTC</option>
            </select>
          </div>
        </div>

        {/* Entry Price (₹) / Profit Price (₹) (Image 1 INR fields) */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Entry Price (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input-field font-mono tabular-nums"
              placeholder="0.00"
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Profit Price (₹)
              </label>
              {calc.entry > 0 && (
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${
                    calc.netPnl > 0 ? "text-profit" : calc.netPnl < 0 ? "text-loss" : "text-ink-muted"
                  }`}
                >
                  Net: {formatINR(calc.netPnl, { signed: true, decimals: 0 })}
                  {outcome === "WIN" ? ` (${calc.payoutPct}%)` : ""}
                </span>
              )}
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input-field font-mono tabular-nums"
              placeholder="0.00 (return e.g. 1850 or profit e.g. 850)"
              value={profitPrice}
              onChange={(e) => setProfitPrice(e.target.value)}
            />
          </div>
        </div>

        {/* Trade Outcome: WIN / LOSS / BREAK EVEN / HEDGE (Image 1) */}
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            Trade Outcome
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-elevated p-1 sm:grid-cols-4">
            {OUTCOME_OPTIONS.map((opt) => {
              const active = outcome === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setOutcome(opt.key)}
                  className={`rounded-lg border py-2 text-xs font-bold tracking-wide transition-all ${
                    active
                      ? opt.activeClass
                      : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Screenshot: Click, Drag & Drop, or Paste Ctrl+V (Image 1) */}
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            Chart Screenshot
          </label>
          {screenshot ? (
            <div className="relative overflow-hidden rounded-xl border border-border bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshot}
                alt="Chart screenshot"
                className="max-h-48 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setScreenshot(undefined)}
                className="absolute right-2 top-2 rounded-lg bg-black/75 p-1.5 text-white transition-colors hover:bg-loss"
                title="Remove screenshot"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-all ${
                isDragging
                  ? "border-cyan-400 bg-cyan-500/10 text-cyan-300"
                  : "border-border-strong bg-elevated/40 text-ink-secondary hover:border-accent hover:bg-accent/5"
              }`}
            >
              <Upload className="mb-2 h-6 w-6 opacity-80" />
              <span className="text-xs font-medium">
                Click to Upload, Drag &amp; Drop or Paste Image (Ctrl+V)
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readImageFile(file);
                }}
              />
            </label>
          )}
        </div>

        {/* ===== IMAGE 2 SECTION (Taken As-Is) ===== */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label-text">Killzone Session</label>
            <select
              className="input-field text-xs"
              value={killzone}
              onChange={(e) => setKillzone(e.target.value as KillzoneSession)}
            >
              {KILLZONES.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Playbook Setup</label>
            <select
              className="input-field text-xs"
              value={setupId}
              onChange={(e) => setSetupId(e.target.value)}
            >
              <option value="">No specific setup</option>
              {playbooks.map((pb) => (
                <option key={pb.id} value={pb.id}>
                  {pb.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* SMC Confluences Used */}
        <div>
          <p className="label-text">SMC Confluences Used</p>
          <div className="flex flex-wrap gap-1.5">
            {SMC_CONCEPTS.map((c) => {
              const active = smcConcepts.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleArr(smcConcepts, c, setSmcConcepts)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? "border-indigo-400 bg-indigo-500/20 text-indigo-300"
                      : "border-border bg-elevated text-ink-secondary hover:text-ink"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        {/* Emotion & Mistakes */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="label-text">Emotion</p>
            <div className="flex flex-wrap gap-1.5">
              {EMOTIONS.map((em) => {
                const active = emotions.includes(em);
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => toggleArr(emotions, em, setEmotions)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                      active
                        ? "border-indigo-400 bg-indigo-500/20 text-indigo-300"
                        : "border-border bg-elevated text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {em}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="label-text">Mistakes</p>
            <div className="flex flex-wrap gap-1.5">
              {MISTAKES.map((m) => {
                const active = mistakes.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMistake(m)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                      active
                        ? m === "None"
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                          : "border-rose-400 bg-rose-500/20 text-rose-300"
                        : "border-border bg-elevated text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SMC & Quotex Rule Checklist */}
        {activeRules.length > 0 && (
          <div className="rounded-xl border border-border bg-elevated/40 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-accent" />
                SMC &amp; Quotex Rule Checklist
              </p>
              <span className="font-mono text-xs font-bold text-indigo-400">
                {calc.ruleScore}%
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeRules.map((rule) => {
                const checked = followedRuleIds.includes(rule.id);
                return (
                  <label
                    key={rule.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      checked
                        ? "border-emerald-500/50 bg-emerald-500/10 text-ink"
                        : "border-border bg-surface text-ink-secondary"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleArr(followedRuleIds, rule.id, setFollowedRuleIds)}
                      className="h-3.5 w-3.5 rounded accent-emerald-500"
                    />
                    <span className="flex-1">{rule.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="label-text">Notes (Optional)</label>
          <textarea
            rows={2}
            className="input-field resize-none text-xs"
            placeholder="Quick trade observation..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Footer matching Image 1 */}
        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={closeTradeModal}
            className="rounded-xl border border-border bg-elevated px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition-all hover:brightness-110 active:scale-[0.98]"
          >
            {editingTrade ? "Update Log" : "Save Log"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, NotebookPen, Save } from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { DailyJournalEntry, KillzoneSession } from "@/lib/types";
import { formatINR, formatISTDate, getTodayIST } from "@/lib/format";

const KILLZONES: KillzoneSession[] = [
  "Asian (5:30–10:30 AM)",
  "London (12:30–4:30 PM)",
  "London/NY Overlap (5:30–9:30 PM)",
  "New York (6:30–10:30 PM)",
  "OTC / Off-Session",
];

export default function JournalPage() {
  const { journalEntries, trades, saveJournalEntry } = useTrading();
  const [date, setDate] = useState(journalEntries[0]?.date ?? getTodayIST());

  const existing = useMemo(() => journalEntries.find((j) => j.date === date), [journalEntries, date]);
  const dayTrades = useMemo(() => trades.filter((t) => t.entryDate === date), [trades, date]);
  const dayPnl = dayTrades.reduce((a, b) => a + b.netPnl, 0);

  const [primaryKillzone, setPrimaryKillzone] = useState<KillzoneSession>("London/NY Overlap (5:30–9:30 PM)");
  const [dxyBias, setDxyBias] = useState<DailyJournalEntry["dxyBias"]>("Ranging");
  const [goldBias, setGoldBias] = useState<DailyJournalEntry["goldBias"]>("Ranging");
  const [keyLevels, setKeyLevels] = useState("");
  const [watchlist, setWatchlist] = useState("");
  const [preMarketPlan, setPreMarketPlan] = useState("");
  const [otcAvoided, setOtcAvoided] = useState(true);
  const [mentalState, setMentalState] = useState(4);
  const [sleptWell, setSleptWell] = useState(true);
  const [followedPlan, setFollowedPlan] = useState(true);
  const [eodReflection, setEodReflection] = useState("");
  const [lessonsLearned, setLessonsLearned] = useState("");

  useEffect(() => {
    if (existing) {
      setPrimaryKillzone(existing.primaryKillzone);
      setDxyBias(existing.dxyBias);
      setGoldBias(existing.goldBias);
      setKeyLevels(existing.keyLevels);
      setWatchlist(existing.watchlist);
      setPreMarketPlan(existing.preMarketPlan);
      setOtcAvoided(existing.otcAvoided);
      setMentalState(existing.mentalState);
      setSleptWell(existing.sleptWell);
      setFollowedPlan(existing.followedPlan);
      setEodReflection(existing.eodReflection);
      setLessonsLearned(existing.lessonsLearned);
    } else {
      setPrimaryKillzone("London/NY Overlap (5:30–9:30 PM)");
      setDxyBias("Ranging");
      setGoldBias("Ranging");
      setKeyLevels("");
      setWatchlist("");
      setPreMarketPlan("");
      setOtcAvoided(true);
      setMentalState(4);
      setSleptWell(true);
      setFollowedPlan(true);
      setEodReflection("");
      setLessonsLearned("");
    }
  }, [existing, date]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveJournalEntry({
      id: existing?.id ?? `j-${date}`,
      date,
      primaryKillzone,
      dxyBias,
      goldBias,
      keyLevels,
      watchlist,
      preMarketPlan,
      otcAvoided,
      mentalState,
      sleptWell,
      followedPlan,
      eodReflection,
      lessonsLearned,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Killzone Game Plan &amp; Session Journal
          </h1>
          <p className="text-xs text-ink-muted">
            Mark DXY/Gold bias, Order Blocks, FVG levels &amp; emotional discipline before trading Quotex or Forex.
          </p>
        </div>
        <input type="date" className="input-field !w-auto !py-2 text-xs font-semibold" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <form onSubmit={handleSave} className="card space-y-4 p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                <NotebookPen className="h-4 w-4 text-accent" />
                {formatISTDate(date)}
              </h2>
              <p className="text-[11px] text-ink-muted">
                {dayTrades.length} entries
                {dayTrades.length > 0 && (
                  <>
                    {" "}· Net:{" "}
                    <span className={`font-mono font-semibold ${dayPnl >= 0 ? "text-profit" : "text-loss"}`}>
                      {formatINR(dayPnl, { signed: true, decimals: 0 })}
                    </span>
                  </>
                )}
              </p>
            </div>
            <button type="submit" className="btn-primary !py-2 !text-xs">
              <Save className="h-3.5 w-3.5" /> Save Session
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="label-text">Primary Killzone (IST)</label>
              <select className="input-field" value={primaryKillzone} onChange={(e) => setPrimaryKillzone(e.target.value as KillzoneSession)}>
                {KILLZONES.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">DXY Bias</label>
              <select className="input-field" value={dxyBias} onChange={(e) => setDxyBias(e.target.value as DailyJournalEntry["dxyBias"])}>
                <option value="Bullish">Bullish</option>
                <option value="Bearish">Bearish</option>
                <option value="Ranging">Ranging</option>
              </select>
            </div>
            <div>
              <label className="label-text">XAU/USD (Gold) Bias</label>
              <select className="input-field" value={goldBias} onChange={(e) => setGoldBias(e.target.value as DailyJournalEntry["goldBias"])}>
                <option value="Bullish">Bullish</option>
                <option value="Bearish">Bearish</option>
                <option value="Ranging">Ranging</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Key OB / FVG / Liquidity Zones</label>
            <input type="text" className="input-field font-mono text-xs" placeholder="EUR/USD 1.0520 OB · XAU/USD 2635 FVG · Asia High Liquidity" value={keyLevels} onChange={(e) => setKeyLevels(e.target.value)} />
          </div>

          <div>
            <label className="label-text">Focus Pairs</label>
            <input type="text" className="input-field" placeholder="EUR/USD, GBP/USD, XAU/USD, USD/JPY" value={watchlist} onChange={(e) => setWatchlist(e.target.value)} />
          </div>

          <div>
            <label className="label-text">Pre-Session Game Plan</label>
            <textarea rows={3} className="input-field resize-none" placeholder="Base stake ₹, max G1 rule, news blackout window, A+ scenarios..." value={preMarketPlan} onChange={(e) => setPreMarketPlan(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-elevated/50 p-3.5 sm:grid-cols-4">
            <div>
              <p className="label-text">Focus / Mood (1–5)</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMentalState(n)}
                    className={`h-7 w-7 rounded-lg font-mono text-xs font-bold ${
                      mentalState === n ? "bg-accent text-white" : "border border-border bg-surface text-ink-secondary"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 self-center text-xs text-ink">
              <input type="checkbox" checked={otcAvoided} onChange={(e) => setOtcAvoided(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              Avoided OTC chop
            </label>
            <label className="flex cursor-pointer items-center gap-2 self-center text-xs text-ink">
              <input type="checkbox" checked={sleptWell} onChange={(e) => setSleptWell(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              Well rested
            </label>
            <label className="flex cursor-pointer items-center gap-2 self-center text-xs text-ink">
              <input type="checkbox" checked={followedPlan} onChange={(e) => setFollowedPlan(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              Followed plan
            </label>
          </div>

          <div>
            <label className="label-text">Post-Session Reflection</label>
            <textarea rows={3} className="input-field resize-none" value={eodReflection} onChange={(e) => setEodReflection(e.target.value)} />
          </div>

          <div>
            <label className="label-text">Key Lesson</label>
            <input type="text" className="input-field" value={lessonsLearned} onChange={(e) => setLessonsLearned(e.target.value)} />
          </div>
        </form>

        <div className="card p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Past Sessions</h3>
          <div className="space-y-2.5">
            {journalEntries.slice().sort((a, b) => b.date.localeCompare(a.date)).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDate(entry.date)}
                className={`w-full rounded-xl border p-3 text-left transition-all ${
                  entry.date === date ? "border-accent bg-accent/10" : "border-border bg-elevated/50 hover:bg-subtle"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">{formatISTDate(entry.date)}</span>
                  {entry.followedPlan && <CheckCircle2 className="h-3.5 w-3.5 text-profit" />}
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  DXY: {entry.dxyBias} · Mood: {entry.mentalState}/5
                </p>
                {entry.lessonsLearned && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-ink-secondary">&ldquo;{entry.lessonsLearned}&rdquo;</p>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

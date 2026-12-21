"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Clock,
  PauseCircle,
  Play,
  RotateCcw,
  Target,
  Trophy,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { useNewsGuardian } from "@/components/layout/news-guardian";
import { formatINR, getTodayIST } from "@/lib/format";

const TARGET_STORAGE_KEY = "rtj_daily_target_inr_v1";
const COOLDOWN_STORAGE_KEY = "rtj_cooldown_until_v1";

interface SessionWindow {
  id: string;
  label: string;
  short: string;
  startMin: number; // IST minutes since midnight
  endMin: number;
  color: string;
  badgeClass: string;
  isLive: boolean;
}

const KILLZONE_WINDOWS: SessionWindow[] = [
  {
    id: "asian",
    label: "Asian Killzone",
    short: "Asian",
    startMin: 5 * 60 + 30, // 05:30 IST
    endMin: 10 * 60 + 30, // 10:30 IST
    color: "bg-sky-500",
    badgeClass: "border-sky-400/40 bg-sky-500/15 text-sky-300",
    isLive: true,
  },
  {
    id: "london",
    label: "London Killzone",
    short: "London",
    startMin: 12 * 60 + 30, // 12:30 IST
    endMin: 16 * 60 + 30, // 16:30 IST
    color: "bg-indigo-500",
    badgeClass: "border-indigo-400/40 bg-indigo-500/15 text-indigo-300",
    isLive: true,
  },
  {
    id: "overlap",
    label: "London / NY Overlap",
    short: "LDN/NY",
    startMin: 17 * 60 + 30, // 17:30 IST
    endMin: 21 * 60 + 30, // 21:30 IST
    color: "bg-emerald-500",
    badgeClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-300",
    isLive: true,
  },
  {
    id: "ny",
    label: "New York Killzone",
    short: "New York",
    startMin: 21 * 60 + 30, // 21:30 IST
    endMin: 23 * 60 + 30, // 23:30 IST
    color: "bg-amber-500",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-300",
    isLive: true,
  },
];

function getISTClockParts(nowMs: number) {
  const d = new Date(nowMs);
  const timeStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  })
    .format(d)
    .toUpperCase();

  const h24 = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(d)
  );
  const m = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", minute: "2-digit" }).format(d)
  );
  const s = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", second: "2-digit" }).format(d)
  );
  const minsNow = (h24 % 24) * 60 + m;
  const secsNow = minsNow * 60 + s;

  const active = KILLZONE_WINDOWS.find((w) => minsNow >= w.startMin && minsNow < w.endMin) ?? null;

  let nextWindow = KILLZONE_WINDOWS.find((w) => w.startMin > minsNow) ?? KILLZONE_WINDOWS[0];
  let secsToChange = 0;
  if (active) {
    secsToChange = active.endMin * 60 - secsNow;
  } else {
    secsToChange =
      nextWindow.startMin > minsNow
        ? nextWindow.startMin * 60 - secsNow
        : 24 * 3600 - secsNow + nextWindow.startMin * 60;
  }

  return { timeStr, minsNow, active, nextWindow, secsToChange };
}

function formatHMS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (hh > 0) return `${hh}h ${String(mm).padStart(2, "0")}m ${String(ss).padStart(2, "0")}s`;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function LiveKillzoneWidget({ compact = false }: { compact?: boolean }) {
  const { filteredTrades, activeMaxDailyLoss, pushToast } = useTrading();
  const { events } = useNewsGuardian();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [mounted, setMounted] = useState(false);
  const [dailyTarget, setDailyTarget] = useState<number>(400);
  const [editingTarget, setEditingTarget] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);

  useEffect(() => {
    setMounted(true);
    try {
      const savedTarget = window.localStorage.getItem(TARGET_STORAGE_KEY);
      if (savedTarget && Number(savedTarget) > 0) setDailyTarget(Number(savedTarget));
      const savedCd = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
      if (savedCd && Number(savedCd) > Date.now()) setCooldownUntil(Number(savedCd));
    } catch {
      // ignore storage errors
    }
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Notify when cooldown completes
  useEffect(() => {
    if (cooldownUntil > 0 && nowMs >= cooldownUntil) {
      setCooldownUntil(0);
      try {
        window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
      } catch {
        // ignore
      }
      pushToast("success", "Cooldown complete! Re-check HTF bias & Liquidity before entering.");
    }
  }, [cooldownUntil, nowMs, pushToast]);

  const clock = useMemo(() => getISTClockParts(nowMs), [nowMs]);
  const todayIST = getTodayIST();

  const todayStats = useMemo(() => {
    const todays = filteredTrades
      .filter((t) => t.entryDate === todayIST)
      .sort((a, b) => a.entryTime.localeCompare(b.entryTime));
    const net = todays.reduce((acc, t) => acc + t.netPnl, 0);
    const wins = todays.filter((t) => t.outcome === "WIN").length;
    const losses = todays.filter((t) => t.outcome === "LOSS").length;
    let lossStreak = 0;
    for (let i = todays.length - 1; i >= 0; i--) {
      if (todays[i].outcome === "LOSS") lossStreak += 1;
      else if (todays[i].outcome === "WIN") break;
    }
    return { count: todays.length, net, wins, losses, lossStreak };
  }, [filteredTrades, todayIST]);

  const nextNews = useMemo(() => {
    return (
      events.find(
        (e) =>
          (e.impact === "High" || e.impact === "Medium") &&
          e.timestampMs >= nowMs
      ) ?? null
    );
  }, [events, nowMs]);

  const startCooldown = (mins: number) => {
    const until = Date.now() + mins * 60_000;
    setCooldownUntil(until);
    try {
      window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(until));
    } catch {
      // ignore
    }
    pushToast("info", `Started ${mins}-minute reset cooldown. Step away from charts.`);
  };

  const resetCooldown = () => {
    setCooldownUntil(0);
    try {
      window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const saveTarget = (val: number) => {
    const clean = Math.max(50, Math.round(val) || 400);
    setDailyTarget(clean);
    setEditingTarget(false);
    try {
      window.localStorage.setItem(TARGET_STORAGE_KEY, String(clean));
    } catch {
      // ignore
    }
  };

  const targetPct = dailyTarget > 0 ? Math.min(100, Math.max(0, (todayStats.net / dailyTarget) * 100)) : 0;
  const targetHit = todayStats.net >= dailyTarget && dailyTarget > 0;
  const lossLocked = activeMaxDailyLoss > 0 && todayStats.net <= -activeMaxDailyLoss;
  const cdSecsLeft = cooldownUntil > nowMs ? Math.ceil((cooldownUntil - nowMs) / 1000) : 0;

  return (
    <div className="card overflow-hidden border-accent/25 bg-gradient-to-br from-surface via-surface to-accent/5 p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Column 1: Live IST Clock & Active Killzone */}
        <div className="flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live IST Session Clock
            </span>
            {compact && (
              <Link
                href="/live"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
              >
                Open Live Desk <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5">
            <p className="font-mono text-2xl font-bold tabular-nums tracking-tight text-ink sm:text-[26px]">
              {mounted ? clock.timeStr : "--:--:-- --"}
            </p>
            <span
              className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                clock.active
                  ? clock.active.badgeClass
                  : "border-border bg-elevated text-ink-muted"
              }`}
            >
              {clock.active ? clock.active.label : "OTC / Off-Session"}
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
            <Clock className="h-3.5 w-3.5 text-accent" />
            {clock.active ? (
              <>
                Ends in{" "}
                <strong className="font-mono text-ink">
                  {mounted ? formatHMS(clock.secsToChange) : "--:--"}
                </strong>
              </>
            ) : (
              <>
                Next KZ ({clock.nextWindow.short}) in{" "}
                <strong className="font-mono text-ink">
                  {mounted ? formatHMS(clock.secsToChange) : "--:--"}
                </strong>
              </>
            )}
          </p>

          {/* Mini 24h IST Timeline Bar */}
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-elevated">
            {KILLZONE_WINDOWS.map((w) => {
              const left = (w.startMin / 1440) * 100;
              const width = ((w.endMin - w.startMin) / 1440) * 100;
              return (
                <div
                  key={w.id}
                  className={`absolute top-0 h-full opacity-75 ${w.color}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  title={`${w.label}`}
                />
              );
            })}
            {mounted && (
              <div
                className="absolute top-0 h-full w-0.5 bg-white shadow-[0_0_8px_#fff]"
                style={{ left: `${(clock.minsNow / 1440) * 100}%` }}
              />
            )}
          </div>
        </div>

        {/* Column 2: Real-Time Daily Target (₹) */}
        <div className="flex flex-col justify-between space-y-2 border-t border-border pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
              <Target className="h-3.5 w-3.5 text-profit" />
              Today&apos;s Target (INR)
            </span>
            {editingTarget ? (
              <input
                autoFocus
                type="number"
                defaultValue={dailyTarget}
                onBlur={(e) => saveTarget(Number(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTarget(Number((e.target as HTMLInputElement).value));
                }}
                className="w-20 rounded-lg border border-accent bg-elevated px-2 py-0.5 font-mono text-xs text-ink outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingTarget(true)}
                className="font-mono text-[11px] font-semibold text-accent hover:underline"
                title="Click to edit today's target"
              >
                Goal: {formatINR(dailyTarget, { decimals: 0 })}
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between">
            <p
              className={`font-mono text-2xl font-bold tabular-nums ${
                todayStats.net > 0 ? "text-profit" : todayStats.net < 0 ? "text-loss" : "text-ink"
              }`}
            >
              {formatINR(todayStats.net, { signed: true, decimals: 0 })}
            </p>
            <span className="font-mono text-xs text-ink-muted">
              {todayStats.wins}W · {todayStats.losses}L
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                targetHit
                  ? "bg-gradient-to-r from-emerald-400 to-cyan-400"
                  : lossLocked
                    ? "bg-loss"
                    : "bg-accent"
              }`}
              style={{ width: `${lossLocked ? 100 : targetPct}%` }}
            />
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
            {targetHit ? (
              <>
                <Trophy className="h-3.5 w-3.5 text-profit" />
                <span className="font-semibold text-profit">Target hit! Protect profits &amp; close session.</span>
              </>
            ) : lossLocked ? (
              <span className="font-semibold text-loss">
                Daily loss lock hit ({formatINR(-activeMaxDailyLoss, { decimals: 0 })}). Stop today.
              </span>
            ) : (
              <>
                Remaining:{" "}
                <strong className="font-mono text-ink">
                  {formatINR(Math.max(0, dailyTarget - todayStats.net), { decimals: 0 })}
                </strong>{" "}
                ({targetPct.toFixed(0)}%)
              </>
            )}
          </p>
        </div>

        {/* Column 3: Loss-Cooldown Timer & Next News */}
        <div className="flex flex-col justify-between space-y-2.5 border-t border-border pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
              <PauseCircle className="h-3.5 w-3.5 text-warn" />
              Cooldown Timer
            </span>
            {todayStats.lossStreak >= 2 && cdSecsLeft === 0 && (
              <span className="rounded bg-loss/15 px-1.5 py-0.5 text-[10px] font-bold text-loss">
                {todayStats.lossStreak}L Streak!
              </span>
            )}
          </div>

          {cdSecsLeft > 0 ? (
            <div className="flex items-center justify-between rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Step Away — Resetting
                </p>
                <p className="font-mono text-xl font-bold tabular-nums text-amber-200">
                  {formatHMS(cdSecsLeft)}
                </p>
              </div>
              <button
                type="button"
                onClick={resetCooldown}
                className="rounded-lg bg-black/30 p-2 text-amber-200 hover:bg-black/50"
                title="End cooldown"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startCooldown(15)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-elevated px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-warn hover:text-warn"
              >
                <Play className="h-3.5 w-3.5" /> Start 15m Cooldown
              </button>
              <button
                type="button"
                onClick={() => startCooldown(5)}
                className="rounded-xl border border-border bg-elevated px-2.5 py-2 font-mono text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                5m
              </button>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1 truncate">
              <Activity className="h-3.5 w-3.5 shrink-0 text-accent" />
              {nextNews && mounted ? (
                <span className="truncate">
                  Next {nextNews.impact === "High" ? "Red" : "Med"}:{" "}
                  <strong className="text-ink-secondary">
                    {nextNews.country} {nextNews.istTime}
                  </strong>
                </span>
              ) : (
                <span>No upcoming High/Med news</span>
              )}
            </span>
            <Link href="/news" className="shrink-0 pl-2 font-semibold text-accent hover:underline">
              News
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertOctagon, ArrowRight, X } from "lucide-react";
import { EconomicEvent, formatTimeRemaining, NewsFeedResponse } from "@/lib/news";
import { getTodayIST } from "@/lib/format";

export function NewsBanner() {
  const [nextRed, setNextRed] = useState<{ event: EconomicEvent; count: number; diffMs: number } | null>(null);
  const [source, setSource] = useState<"live" | "fallback">("live");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/news");
        if (!res.ok) return;
        const data = (await res.json()) as NewsFeedResponse;
        if (!active) return;
        setSource(data.source);

        const today = getTodayIST();
        const now = Date.now();
        const todayHigh = data.events.filter(
          (e) =>
            (e.impact === "High" || e.impact === "Medium") &&
            e.istDate === today
        );
        if (todayHigh.length === 0) return;

        // Only show upcoming events OR events released within the last 20 min
        // Never keep warning about news that finished hours ago!
        const upcoming =
          todayHigh.find(
            (e) => e.impact === "High" && e.timestampMs >= now - 20 * 60_000
          ) ??
          todayHigh.find((e) => e.timestampMs >= now - 20 * 60_000);

        if (!upcoming) {
          setNextRed(null);
          return;
        }
        setNextRed({
          event: upcoming,
          count: todayHigh.filter((e) => e.timestampMs >= now - 20 * 60_000).length,
          diffMs: upcoming.timestampMs - now,
        });
      } catch {
        // silent fail on dashboard
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (dismissed || !nextRed) return null;

  const isImminent = Math.abs(nextRed.diffMs) <= 60 * 60_000;

  return (
    <div
      className={`rounded-2xl border p-3.5 transition-all ${
        isImminent
          ? "border-rose-500/55 bg-rose-500/12 shadow-[0_0_24px_rgba(244,63,94,0.16)]"
          : "border-rose-500/35 bg-rose-500/8"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertOctagon
            className={`mt-0.5 h-5 w-5 shrink-0 text-loss ${isImminent ? "animate-pulse" : ""}`}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                nextRed.event.impact === "High"
                  ? "bg-rose-500/20 text-loss"
                  : "bg-amber-500/20 text-amber-400"
              }`}>
                {isImminent
                  ? `${nextRed.event.impact.toUpperCase()} BLACKOUT`
                  : `${nextRed.event.impact.toUpperCase()}-IMPACT NEWS`}
              </span>
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                {nextRed.event.country}
              </span>
              <span className="text-[11px] font-semibold text-ink">
                {nextRed.event.title}
              </span>
              {source === "fallback" && (
                <span className="text-[10px] text-ink-muted">(Sample)</span>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {nextRed.event.istTime} IST ·{" "}
              <strong className="text-ink">{formatTimeRemaining(nextRed.diffMs)}</strong>
              {nextRed.count > 1 ? ` · ${nextRed.count} high-impact events today` : ""} — Avoid
              1m–5m Binary entries ±15m around release.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/news"
            className="hidden items-center gap-1 rounded-lg bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-subtle sm:inline-flex"
          >
            Calendar <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label="Dismiss news warning"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

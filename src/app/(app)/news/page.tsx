"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  BellRing,
  Clock,
  ExternalLink,
  Folder,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useNewsGuardian } from "@/components/layout/news-guardian";
import {
  CURRENCY_META,
  EconomicEvent,
  formatTimeRemaining,
  NewsFeedResponse,
  NewsImpact,
} from "@/lib/news";
import { getTodayIST } from "@/lib/format";

const CURRENCIES = ["ALL", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD", "CNY"];

const IMPACT_STYLES: Record<NewsImpact, { badge: string; folder: string; label: string }> = {
  High: {
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-400",
    folder: "text-rose-500 fill-rose-500/80",
    label: "HIGH",
  },
  Medium: {
    badge: "border-amber-500/40 bg-amber-500/15 text-amber-400",
    folder: "text-amber-500 fill-amber-500/80",
    label: "MED",
  },
  Low: {
    badge: "border-yellow-400/40 bg-yellow-400/15 text-yellow-300",
    folder: "text-yellow-400 fill-yellow-400/70",
    label: "LOW",
  },
  Holiday: {
    badge: "border-slate-500/40 bg-slate-500/15 text-slate-300",
    folder: "text-slate-400 fill-slate-400/50",
    label: "HOL",
  },
};

export default function NewsPage() {
  const {
    prefs,
    permission,
    updatePrefs,
    requestNotificationPermission,
    triggerTestAlert,
  } = useNewsGuardian();
  const [events, setEvents] = useState<EconomicEvent[]>([]);
  const [source, setSource] = useState<"live" | "fallback">("live");
  const [message, setMessage] = useState<string | undefined>();
  const [updatedAt, setUpdatedAt] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [range, setRange] = useState<"today" | "upcoming" | "week">("week");
  const [impactFilter, setImpactFilter] = useState<NewsImpact | "ALL">("ALL");
  const [currency, setCurrency] = useState("ALL");
  const [search, setSearch] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchNews = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(force ? "/api/news?refresh=1" : "/api/news");
      const data = (await res.json()) as NewsFeedResponse;
      setEvents(data.events ?? []);
      setSource(data.source);
      setMessage(data.message);
      setUpdatedAt(data.updatedAt);
    } catch {
      setMessage("Unable to reach news API right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNews(false);
  }, [fetchNews]);

  // Tick countdown every 30s
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const todayIST = getTodayIST();

  const nextHighEvent = useMemo(() => {
    return (
      events.find(
        (e) => e.impact === "High" && e.timestampMs >= nowMs - 30 * 60_000
      ) ?? null
    );
  }, [events, nowMs]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (range === "today" && e.istDate !== todayIST) return false;
      if (range === "upcoming" && e.timestampMs < nowMs - 30 * 60_000) return false;
      if (impactFilter !== "ALL" && e.impact !== impactFilter) return false;
      if (currency !== "ALL" && e.country !== currency) return false;
      if (search.trim()) {
        const hay = `${e.title} ${e.country} ${e.istDateLabel}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [events, range, impactFilter, currency, search, todayIST, nowMs]);

  // Group events by IST Date label
  const grouped = useMemo(() => {
    const map = new Map<string, { label: string; isToday: boolean; items: EconomicEvent[] }>();
    for (const e of filtered) {
      const cur = map.get(e.istDate) ?? {
        label: e.istDateLabel,
        isToday: e.istDate === todayIST,
        items: [],
      };
      cur.items.push(e);
      map.set(e.istDate, cur);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered, todayIST]);

  const highTodayCount = useMemo(
    () => events.filter((e) => e.impact === "High" && e.istDate === todayIST).length,
    [events, todayIST]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Forex Factory News (IST)
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                source === "live"
                  ? "border-profit/40 bg-profit/10 text-profit"
                  : "border-warn/40 bg-warn/10 text-warn"
              }`}
            >
              {source === "live" ? "● Live Feed" : "● Offline Sample"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Avoid Red-Folder high-impact spikes (±15m) when taking Quotex Binary or Forex SMC entries
            {updatedAt
              ? ` · Synced ${new Intl.DateTimeFormat("en-IN", {
                  timeZone: "Asia/Kolkata",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                }).format(new Date(updatedAt))}`
              : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://www.forexfactory.com/calendar"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary !py-2 !text-xs"
          >
            ForexFactory.com <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => fetchNews(true)}
            disabled={refreshing}
            className="btn-primary !py-2 !text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-warn/40 bg-warn/10 px-4 py-2.5 text-xs text-ink-secondary">
          {message}
        </div>
      )}

      {/* Real-Time 10-Min Pre-News STOP TRADING Alert Controls */}
      <div className="card border-accent/35 bg-gradient-to-r from-surface via-surface to-accent/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">
                10-Minute Pre-News STOP TRADING Guardian
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Auto-refreshes every 5 min · Sends browser push alert + audible chime{" "}
                <strong>{prefs.leadMinutes} min before</strong>{" "}
                <strong>{prefs.includeMedium ? "High & Medium" : "High"}</strong> impact news.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input-field !w-auto !py-1.5 text-xs font-semibold"
              value={prefs.leadMinutes}
              onChange={(e) => updatePrefs({ leadMinutes: Number(e.target.value) })}
              title="Minutes before news to notify"
            >
              <option value={5}>5 min before</option>
              <option value={10}>10 min before</option>
              <option value={15}>15 min before</option>
              <option value={30}>30 min before</option>
            </select>

            <button
              type="button"
              onClick={() => updatePrefs({ includeMedium: !prefs.includeMedium })}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                prefs.includeMedium
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-rose-500/50 bg-rose-500/15 text-rose-300"
              }`}
            >
              {prefs.includeMedium ? "High + Medium" : "High Only"}
            </button>

            <button
              type="button"
              onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
              className="btn-secondary !px-2.5 !py-1.5 !text-xs"
              title="Toggle alert chime"
            >
              {prefs.soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-profit" /> : <VolumeX className="h-3.5 w-3.5 text-ink-muted" />}
            </button>

            {permission !== "granted" ? (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="btn-primary !py-1.5 !text-xs"
              >
                Enable Notifications
              </button>
            ) : (
              <span className="rounded-xl border border-profit/40 bg-profit/10 px-2.5 py-1.5 text-[11px] font-bold text-profit">
                ● Push Alerts ON
              </span>
            )}

            <button
              type="button"
              onClick={triggerTestAlert}
              className="btn-secondary !py-1.5 !text-xs"
            >
              Test Alert
            </button>
          </div>
        </div>
      </div>

      {/* Next Red-Folder Countdown Hero */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card relative overflow-hidden border-rose-500/35 bg-gradient-to-br from-surface via-surface to-rose-500/10 p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-loss">
                <AlertOctagon className="h-4 w-4" />
                Next High-Impact (Red Folder) Event
              </p>
              {nextHighEvent ? (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-xs font-bold text-ink">
                      {nextHighEvent.country}
                    </span>
                    <h2 className="text-lg font-bold text-ink">{nextHighEvent.title}</h2>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-secondary">
                    <Clock className="h-3.5 w-3.5 text-loss" />
                    {nextHighEvent.istDateLabel} ·{" "}
                    <span className="font-mono font-semibold text-ink">{nextHighEvent.istTime} IST</span>
                    {nextHighEvent.forecast ? ` · Forecast: ${nextHighEvent.forecast}` : ""}
                    {nextHighEvent.previous ? ` · Prev: ${nextHighEvent.previous}` : ""}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-ink-secondary">
                  No upcoming Red-Folder events remaining in this week&apos;s feed.
                </p>
              )}
            </div>
            {nextHighEvent && (
              <div className="shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                  Countdown
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-loss">
                  {formatTimeRemaining(nextHighEvent.timestampMs - nowMs)}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Today&apos;s Red-Folder Risk
            </p>
            <p className={`mt-2 font-mono text-3xl font-bold ${highTodayCount > 0 ? "text-loss" : "text-profit"}`}>
              {highTodayCount}
              <span className="ml-1.5 font-sans text-xs font-medium text-ink-muted">
                high-impact event{highTodayCount === 1 ? "" : "s"}
              </span>
            </p>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-secondary">
            {highTodayCount > 0
              ? "Pause live 1m–5m Quotex entries 15 min before and after Red-Folder releases to avoid algorithmic spread spikes."
              : "Clear economic calendar today — ideal conditions for clean SMC structure setups."}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl border border-border bg-elevated p-1">
            {(
              [
                ["today", "Today"],
                ["upcoming", "Upcoming"],
                ["week", "This Week"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  range === k ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              className="input-field !py-1.5 pl-9 text-xs"
              placeholder="Search CPI, FOMC, NFP, PMI..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Impact:
          </span>
          {(["ALL", "High", "Medium", "Low", "Holiday"] as const).map((imp) => (
            <button
              key={imp}
              type="button"
              onClick={() => setImpactFilter(imp)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                impactFilter === imp
                  ? imp === "ALL"
                    ? "border-accent bg-accent/15 text-accent"
                    : IMPACT_STYLES[imp].badge
                  : "border-border bg-elevated text-ink-secondary hover:text-ink"
              }`}
            >
              {imp !== "ALL" && <Folder className={`h-3 w-3 ${IMPACT_STYLES[imp].folder}`} />}
              {imp}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Currency:
          </span>
          {CURRENCIES.map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setCurrency(cur)}
              className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition-all ${
                currency === cur
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-border bg-elevated text-ink-secondary hover:text-ink"
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Event Table */}
      {loading ? (
        <div className="card space-y-3 p-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-xl bg-elevated" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <div className="card py-14 text-center text-xs text-ink-muted">
          No economic events match your current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, group]) => (
            <div key={dateKey} className="card overflow-hidden">
              <div
                className={`flex items-center justify-between border-b border-border px-4 py-2.5 text-xs font-bold ${
                  group.isToday ? "bg-accent/10 text-accent" : "bg-elevated/70 text-ink"
                }`}
              >
                <span>
                  {group.label} {group.isToday ? "· TODAY (IST)" : ""}
                </span>
                <span className="font-mono text-[10px] font-medium text-ink-muted">
                  {group.items.length} event{group.items.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="divide-y divide-border">
                {group.items.map((ev) => {
                  const st = IMPACT_STYLES[ev.impact];
                  const diffMs = ev.timestampMs - nowMs;
                  const isBlackout = ev.impact === "High" && Math.abs(diffMs) <= 30 * 60_000;
                  const isPast = diffMs < -30 * 60_000;
                  return (
                    <div
                      key={ev.id}
                      className={`grid grid-cols-12 items-center gap-2 px-4 py-3 text-xs transition-colors hover:bg-elevated/50 ${
                        isBlackout
                          ? "bg-rose-500/10"
                          : isPast
                            ? "opacity-60"
                            : ""
                      }`}
                    >
                      <div className="col-span-3 font-mono font-semibold text-ink-secondary sm:col-span-2">
                        {ev.istTime}
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
                        <span
                          className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink"
                          title={CURRENCY_META[ev.country]?.name}
                        >
                          {ev.country}
                        </span>
                      </div>
                      <div className="col-span-3 flex items-center gap-1.5 sm:col-span-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${st.badge}`}
                        >
                          <Folder className={`h-3 w-3 ${st.folder}`} />
                          {st.label}
                        </span>
                        {isBlackout && (
                          <span className="hidden rounded bg-loss px-1.5 py-0.5 text-[9px] font-bold text-white lg:inline-block">
                            BLACKOUT
                          </span>
                        )}
                      </div>
                      <div className="col-span-12 font-semibold text-ink sm:col-span-4">
                        {ev.title}
                      </div>
                      <div className="col-span-6 text-[11px] text-ink-muted sm:col-span-1 sm:text-right">
                        <span className="sm:hidden">Fcst: </span>
                        <span className="font-mono text-ink-secondary">
                          {ev.forecast || "—"}
                        </span>
                      </div>
                      <div className="col-span-6 text-right text-[11px] text-ink-muted sm:col-span-2">
                        <span className="sm:hidden">Prev: </span>
                        <span className="font-mono text-ink-secondary">
                          {ev.previous || "—"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

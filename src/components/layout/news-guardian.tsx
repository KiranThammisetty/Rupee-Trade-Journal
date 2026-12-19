"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  AlertOctagon,
  Bell,
  BellOff,
  BellRing,
  Clock,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { EconomicEvent, NewsFeedResponse } from "@/lib/news";
import { useTrading } from "@/context/trading-context";

const PREFS_KEY = "rtj_news_guardian_prefs_v1";
const NOTIFIED_KEY = "rtj_news_notified_v1";

interface GuardianPrefs {
  enabled: boolean;
  soundEnabled: boolean;
  leadMinutes: number; // default 10 min before news
  postBlackoutMinutes: number; // keep warning 15 min after release
  includeMedium: boolean; // true => High + Medium
}

const DEFAULT_PREFS: GuardianPrefs = {
  enabled: true,
  soundEnabled: true,
  leadMinutes: 10,
  postBlackoutMinutes: 15,
  includeMedium: true,
};

interface NewsGuardianContextValue {
  events: EconomicEvent[];
  source: "live" | "fallback";
  updatedAt: string;
  prefs: GuardianPrefs;
  permission: NotificationPermission | "unsupported";
  activeBlackoutEvent: EconomicEvent | null;
  blackoutDiffMs: number;
  updatePrefs: (patch: Partial<GuardianPrefs>) => void;
  requestNotificationPermission: () => Promise<NotificationPermission | "unsupported">;
  refreshNews: (force?: boolean) => Promise<void>;
  triggerTestAlert: () => void;
}

const NewsGuardianContext = createContext<NewsGuardianContextValue | null>(null);

function playAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 660, 880]; // urgent 3-tone trading halt alert
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.22;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  } catch {
    // autoplay may be blocked until first click
  }
}

function formatCountdownMMSS(diffMs: number): string {
  const absSec = Math.max(0, Math.floor(Math.abs(diffMs) / 1000));
  const m = Math.floor(absSec / 60);
  const s = absSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function NewsGuardianProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useTrading();
  const [events, setEvents] = useState<EconomicEvent[]>([]);
  const [source, setSource] = useState<"live" | "fallback">("live");
  const [updatedAt, setUpdatedAt] = useState("");
  const [prefs, setPrefs] = useState<GuardianPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [testBannerEvent, setTestBannerEvent] = useState<EconomicEvent | null>(null);
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const notifiedRef = useRef<Set<string>>(new Set());
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  // Register Service Worker for reliable OS notifications & Web Push readiness
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        swRegRef.current = reg;
      })
      .catch(() => {
        // ignore SW registration failure in restricted environments
      });
  }, []);

  // Load saved prefs + notified ids + browser permission
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFS_KEY);
      if (saved) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(saved) });
      const prevNotified = window.localStorage.getItem(NOTIFIED_KEY);
      if (prevNotified) {
        notifiedRef.current = new Set(JSON.parse(prevNotified) as string[]);
      }
    } catch {
      // ignore storage errors
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  const updatePrefs = useCallback((patch: Partial<GuardianPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const refreshNews = useCallback(async (force = false) => {
    try {
      const res = await fetch(force ? "/api/news?refresh=1" : "/api/news");
      if (!res.ok) return;
      const data = (await res.json()) as NewsFeedResponse;
      setEvents(data.events ?? []);
      setSource(data.source);
      setUpdatedAt(data.updatedAt);
    } catch {
      // retry next interval
    }
  }, []);

  // Poll live Forex Factory feed every 5 minutes automatically (all day, every day)
  useEffect(() => {
    refreshNews(false);
    const id = setInterval(() => refreshNews(false), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [refreshNews]);

  // Tick every second so countdown timer stays razor-sharp
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      pushToast("error", "Browser notifications are not supported on this device.");
      return "unsupported";
    }
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === "granted") {
      pushToast("success", "10-min pre-news STOP TRADING notifications enabled!");
    } else {
      pushToast("info", "Notifications blocked. Allow them in browser site settings.");
    }
    return res;
  }, [pushToast]);

  const fireBrowserNotification = useCallback((ev: EconomicEvent, leadMins: number, isTest = false) => {
    if (prefs.soundEnabled) playAlertChime();

    const title = isTest
      ? "TEST: STOP TRADING — High-Impact News in 10m"
      : `STOP TRADING (${ev.impact.toUpperCase()}): ${ev.country} ${ev.title}`;
    const body = isTest
      ? "Your 10-minute Forex Factory alert is working! Pause Quotex/SMC entries before volatility."
      : `Releases at ${ev.istTime} IST (in ~${leadMins} min). Pause Binary & SMC entries until 15 min after release.`;

    pushToast("error", `${title} · ${ev.istTime} IST`);

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      const options = {
        body,
        icon: "/icon.svg",
        badge: "/icon.svg",
        tag: ev.id,
        requireInteraction: true,
        data: { url: "/news" },
      };
      if (swRegRef.current?.showNotification) {
        swRegRef.current.showNotification(title, options).catch(() => {
          try {
            new Notification(title, options);
          } catch {
            // ignore
          }
        });
      } else {
        try {
          new Notification(title, options);
        } catch {
          // ignore OS notification error
        }
      }
    }
  }, [prefs.soundEnabled, pushToast]);

  // Watch for any High or Medium event entering the 10-minute pre-news window
  const monitoredEvents = useMemo(() => {
    return events.filter((e) =>
      prefs.includeMedium ? e.impact === "High" || e.impact === "Medium" : e.impact === "High"
    );
  }, [events, prefs.includeMedium]);

  const activeBlackout = useMemo(() => {
    if (testBannerEvent) {
      const diff = testBannerEvent.timestampMs - nowMs;
      if (diff > -15 * 60_000) return { event: testBannerEvent, diffMs: diff };
    }
    if (!prefs.enabled) return null;
    const leadMs = prefs.leadMinutes * 60_000;
    const postMs = prefs.postBlackoutMinutes * 60_000;

    // Choose the most imminent active event (High prioritized if overlapping)
    const candidates = monitoredEvents
      .map((e) => ({ event: e, diffMs: e.timestampMs - nowMs }))
      .filter(({ diffMs }) => diffMs <= leadMs && diffMs >= -postMs)
      .sort((a, b) => {
        if (a.event.impact !== b.event.impact) {
          return a.event.impact === "High" ? -1 : 1;
        }
        return Math.abs(a.diffMs) - Math.abs(b.diffMs);
      });

    return candidates[0] ?? null;
  }, [monitoredEvents, nowMs, prefs.enabled, prefs.leadMinutes, prefs.postBlackoutMinutes, testBannerEvent]);

  // Fire one-time notification per event as soon as it crosses inside the 10-minute mark
  useEffect(() => {
    if (!prefs.enabled || monitoredEvents.length === 0) return;
    const leadMs = prefs.leadMinutes * 60_000;

    for (const ev of monitoredEvents) {
      const diffMs = ev.timestampMs - nowMs;
      if (diffMs <= leadMs && diffMs > 0 && !notifiedRef.current.has(ev.id)) {
        notifiedRef.current.add(ev.id);
        try {
          const trimmed = Array.from(notifiedRef.current).slice(-120);
          window.localStorage.setItem(NOTIFIED_KEY, JSON.stringify(trimmed));
        } catch {
          // ignore
        }
        const minsLeft = Math.max(1, Math.ceil(diffMs / 60_000));
        fireBrowserNotification(ev, minsLeft, false);
        setDismissedId(null);
      }
    }
  }, [monitoredEvents, nowMs, prefs.enabled, prefs.leadMinutes, fireBrowserNotification]);

  const triggerTestAlert = useCallback(() => {
    const fakeTs = Date.now() + 10 * 60_000;
    const istTime = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
      .format(new Date(fakeTs))
      .toUpperCase();
    const fakeEv: EconomicEvent = {
      id: `test-${Date.now()}`,
      title: "TEST: US CPI / NFP Release",
      country: "USD",
      dateISO: new Date(fakeTs).toISOString(),
      istDate: "",
      istDateLabel: "Today",
      istTime,
      timestampMs: fakeTs,
      impact: "High",
      forecast: "0.3%",
      previous: "0.2%",
    };
    setDismissedId(null);
    setTestBannerEvent(fakeEv);
    fireBrowserNotification(fakeEv, 10, true);
  }, [fireBrowserNotification]);

  const visibleBlackout =
    activeBlackout && activeBlackout.event.id !== dismissedId ? activeBlackout : null;

  return (
    <NewsGuardianContext.Provider
      value={{
        events,
        source,
        updatedAt,
        prefs,
        permission,
        activeBlackoutEvent: visibleBlackout?.event ?? null,
        blackoutDiffMs: visibleBlackout?.diffMs ?? 0,
        updatePrefs,
        requestNotificationPermission,
        refreshNews,
        triggerTestAlert,
      }}
    >
      {children}
    </NewsGuardianContext.Provider>
  );
}

export function useNewsGuardian() {
  const ctx = useContext(NewsGuardianContext);
  if (!ctx) throw new Error("useNewsGuardian must be used inside NewsGuardianProvider");
  return ctx;
}

/**
 * Global sticky STOP TRADING banner rendered inside AppShell across ALL pages
 * whenever a High or Medium impact Forex Factory event is within 10 minutes.
 */
export function NewsGuardianBanner() {
  const { activeBlackoutEvent, blackoutDiffMs } = useNewsGuardian();
  const [hiddenKey, setHiddenKey] = useState<string | null>(null);

  if (!activeBlackoutEvent || hiddenKey === activeBlackoutEvent.id) return null;

  const isBefore = blackoutDiffMs > 0;
  const isHigh = activeBlackoutEvent.impact === "High";

  return (
    <div
      className={`border-b px-4 py-2.5 text-xs ${
        isHigh
          ? "border-rose-500/60 bg-gradient-to-r from-rose-950/90 via-rose-900/75 to-rose-950/90 text-rose-100"
          : "border-amber-500/60 bg-gradient-to-r from-amber-950/90 via-amber-900/75 to-amber-950/90 text-amber-100"
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <AlertOctagon className={`h-4 w-4 shrink-0 animate-pulse ${isHigh ? "text-rose-400" : "text-amber-400"}`} />
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
              isHigh ? "bg-rose-500 text-white" : "bg-amber-500 text-slate-950"
            }`}
          >
            STOP TRADING · {activeBlackoutEvent.impact.toUpperCase()}
          </span>
          <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-bold">
            {activeBlackoutEvent.country}
          </span>
          <span className="font-bold">{activeBlackoutEvent.title}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 font-mono text-[11px] font-bold">
            <Clock className="h-3 w-3" />
            {isBefore
              ? `In ${formatCountdownMMSS(blackoutDiffMs)}`
              : `Released ${formatCountdownMMSS(blackoutDiffMs)} ago`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/news"
            className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/25"
          >
            Open Calendar
          </Link>
          <button
            type="button"
            onClick={() => setHiddenKey(activeBlackoutEvent.id)}
            className="rounded-lg p-1 hover:bg-white/15"
            aria-label="Hide banner"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact bell toggle shown in the top bar of every page.
 */
export function NewsAlertBellButton() {
  const { prefs, permission, activeBlackoutEvent, updatePrefs, requestNotificationPermission } =
    useNewsGuardian();

  const handleClick = async () => {
    if (permission === "default") {
      await requestNotificationPermission();
    } else {
      updatePrefs({ enabled: !prefs.enabled });
    }
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        className={`relative rounded-xl border p-2 transition-colors ${
          activeBlackoutEvent
            ? "border-rose-500/60 bg-rose-500/15 text-loss animate-pulse"
            : prefs.enabled && permission === "granted"
              ? "border-profit/40 bg-profit/10 text-profit"
              : "border-border bg-elevated text-ink-secondary hover:bg-subtle hover:text-ink"
        }`}
        title={
          permission === "default"
            ? "Enable 10-min pre-news STOP TRADING notifications"
            : prefs.enabled
              ? `News Alerts ON (${prefs.leadMinutes}m before High/Med)`
              : "News Alerts Paused — click to resume"
        }
      >
        {activeBlackoutEvent ? (
          <BellRing className="h-4 w-4" />
        ) : prefs.enabled ? (
          <Bell className="h-4 w-4" />
        ) : (
          <BellOff className="h-4 w-4" />
        )}
      </button>
      <button
        type="button"
        onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
        className="hidden rounded-xl border border-border bg-elevated p-2 text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
        title={prefs.soundEnabled ? "Mute news alert chime" : "Unmute news alert chime"}
      >
        {prefs.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-ink-muted" />}
      </button>
    </div>
  );
}

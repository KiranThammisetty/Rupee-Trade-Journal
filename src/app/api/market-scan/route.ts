import { NextResponse } from "next/server";
import {
  analyzePairCandles,
  getKillzoneInfo,
  isForexMarketOpen,
  MarketScanResponse,
  OHLC,
  PairNewsRisk,
  SCAN_PAIRS,
  ScannedPair,
} from "@/lib/market-scanner";

export const dynamic = "force-dynamic";

interface RawYahooResponse {
  chart?: {
    result?: {
      meta?: {
        regularMarketTime?: number;
      };
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
        }[];
      };
    }[];
  };
}

interface RawFFItem {
  title?: string;
  country?: string;
  date?: string;
  impact?: string;
}

// 90-second cache so dashboard refreshes stay snappy & polite
let cache: { expiresAt: number; data: MarketScanResponse } | null = null;

async function fetchYahooCandles(
  symbol: string
): Promise<{ candles: OHLC[]; lastTickMs: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=5m&range=1d`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 RupeeTrade-Scanner/1.0" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { candles: [], lastTickMs: 0 };
    const json = (await res.json()) as RawYahooResponse;
    const result = json.chart?.result?.[0];
    const quote = result?.indicators?.quote?.[0];
    const lastTickSec = result?.meta?.regularMarketTime ?? 0;
    const lastTickMs = lastTickSec > 0 ? lastTickSec * 1000 : 0;
    if (!quote?.close?.length) return { candles: [], lastTickMs };

    const out: OHLC[] = [];
    for (let i = 0; i < quote.close.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      if (o != null && h != null && l != null && c != null) {
        out.push({ open: o, high: h, low: l, close: c });
      }
    }
    return { candles: out, lastTickMs };
  } catch {
    clearTimeout(timer);
    return { candles: [], lastTickMs: 0 };
  }
}

async function fetchActiveNewsEvents(): Promise<RawFFItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://nfs.faireconomy.media/ff_calendar_thisweek.json", {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "RupeeTrade-Scanner/1.0" },
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json) ? (json as RawFFItem[]) : [];
  } catch {
    clearTimeout(timer);
    return [];
  }
}

function getTodayHolidayCurrencies(events: RawFFItem[]): string[] {
  const todayUTC = new Date().toISOString().slice(0, 10);
  const set = new Set<string>();
  for (const ev of events) {
    const imp = String(ev.impact || "").toLowerCase();
    const d = String(ev.date || "").slice(0, 10);
    if (imp.includes("hol") && d === todayUTC) {
      set.add(String(ev.country || "").toUpperCase());
    }
  }
  return Array.from(set);
}

function getPairNewsRisk(
  base: string,
  quote: string,
  events: RawFFItem[],
  holidayCurrencies: string[],
  nowMs: number
): { risk: PairNewsRisk; note?: string } {
  const relevant = new Set(base === "XAU" ? ["USD"] : [base, quote]);
  const hitHol = holidayCurrencies.find((c) => relevant.has(c));
  if (hitHol) {
    return { risk: "HOLIDAY", note: `${hitHol} Bank Holiday today` };
  }
  let worst: PairNewsRisk = "CLEAR";
  let note: string | undefined;

  for (const ev of events) {
    const c = String(ev.country || "").toUpperCase();
    if (!relevant.has(c)) continue;
    const impact = String(ev.impact || "").toLowerCase();
    if (!impact.includes("high") && !impact.includes("med")) continue;
    const ts = new Date(String(ev.date || "")).getTime();
    if (!Number.isFinite(ts)) continue;
    const diffMins = (ts - nowMs) / 60000;

    if (impact.includes("high") && diffMins <= 35 && diffMins >= -20) {
      return { risk: "HIGH", note: `${c} ${ev.title ?? "High-impact news"}` };
    }
    if (impact.includes("med") && diffMins <= 20 && diffMins >= -15 && worst === "CLEAR") {
      worst = "MEDIUM";
      note = `${c} ${ev.title ?? "Medium-impact news"}`;
    }
  }
  return { risk: worst, note };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("refresh") === "1";

  if (!force && cache && Date.now() < cache.expiresAt) {
    return NextResponse.json(cache.data);
  }

  const now = new Date();
  const nowMs = now.getTime();
  const baseMarketOpen = isForexMarketOpen(now);
  const kz = getKillzoneInfo(now);

  const [newsEvents, candleResults] = await Promise.all([
    fetchActiveNewsEvents(),
    Promise.allSettled(SCAN_PAIRS.map((spec) => fetchYahooCandles(spec.yahoo))),
  ]);

  const holidayCurrencies = getTodayHolidayCurrencies(newsEvents);
  const majorHoliday = holidayCurrencies.length >= 3;
  const marketOpen = baseMarketOpen && !majorHoliday;

  let liveCount = 0;
  let freshCount = 0;
  const scanned: ScannedPair[] = [];

  for (let i = 0; i < SCAN_PAIRS.length; i++) {
    const spec = SCAN_PAIRS[i];
    const r = candleResults[i];
    const { candles, lastTickMs } =
      r.status === "fulfilled" ? r.value : { candles: [], lastTickMs: 0 };
    if (candles.length >= 25) liveCount += 1;
    // Mark stale if latest real market tick is > 30 min old (holiday / closed feed)
    const isStale = lastTickMs > 0 && nowMs - lastTickMs > 30 * 60_000;
    if (!isStale && candles.length >= 25) freshCount += 1;

    const { risk, note } = getPairNewsRisk(
      spec.base,
      spec.quote,
      newsEvents,
      holidayCurrencies,
      nowMs
    );
    scanned.push(
      analyzePairCandles({
        spec,
        candles,
        newsRisk: risk,
        newsNote: note,
        preferredCurrencies: kz.preferredCurrencies,
        marketOpen,
        isStale,
      })
    );
  }

  scanned.sort((a, b) => b.score - a.score);

  const holidayMsg =
    holidayCurrencies.length > 0
      ? `Bank Holiday today (${holidayCurrencies.join(", ")}) — live Forex markets are closed or frozen. Avoid live entries.`
      : !baseMarketOpen
        ? "Live Forex markets are closed today (Weekend / Global Holiday) — avoid live entries."
        : freshCount === 0 && liveCount > 0
          ? "Market feed is stale (no new ticks in 30+ min) — live Forex market appears closed."
          : undefined;

  const payload: MarketScanResponse = {
    source:
      !marketOpen || freshCount === 0
        ? "fallback"
        : liveCount === SCAN_PAIRS.length
          ? "live"
          : "partial",
    marketOpen: marketOpen && freshCount > 0,
    holidayCurrencies,
    killzoneLabel: kz.label,
    updatedAt: now.toISOString(),
    message:
      holidayMsg ??
      (liveCount === 0
        ? "Live candle feed temporarily unavailable. Try Refresh in a moment."
        : undefined),
    pairs: scanned,
  };

  cache = { expiresAt: Date.now() + 90 * 1000, data: payload };
  return NextResponse.json(payload);
}

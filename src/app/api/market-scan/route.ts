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

async function fetchYahooCandles(symbol: string): Promise<OHLC[]> {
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
    if (!res.ok) return [];
    const json = (await res.json()) as RawYahooResponse;
    const quote = json.chart?.result?.[0]?.indicators?.quote?.[0];
    if (!quote?.close?.length) return [];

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
    return out;
  } catch {
    clearTimeout(timer);
    return [];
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

function getPairNewsRisk(
  base: string,
  quote: string,
  events: RawFFItem[],
  nowMs: number
): { risk: PairNewsRisk; note?: string } {
  // XAU is primarily USD-sensitive
  const relevant = new Set(base === "XAU" ? ["USD"] : [base, quote]);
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
  const marketOpen = isForexMarketOpen(now);
  const kz = getKillzoneInfo(now);

  const [newsEvents, candleResults] = await Promise.all([
    fetchActiveNewsEvents(),
    Promise.allSettled(SCAN_PAIRS.map((spec) => fetchYahooCandles(spec.yahoo))),
  ]);

  let liveCount = 0;
  const scanned: ScannedPair[] = [];

  for (let i = 0; i < SCAN_PAIRS.length; i++) {
    const spec = SCAN_PAIRS[i];
    const r = candleResults[i];
    const candles = r.status === "fulfilled" ? r.value : [];
    if (candles.length >= 25) liveCount += 1;
    const { risk, note } = getPairNewsRisk(spec.base, spec.quote, newsEvents, nowMs);
    scanned.push(
      analyzePairCandles({
        spec,
        candles,
        newsRisk: risk,
        newsNote: note,
        preferredCurrencies: kz.preferredCurrencies,
        marketOpen,
      })
    );
  }

  scanned.sort((a, b) => b.score - a.score);

  const payload: MarketScanResponse = {
    source: liveCount === SCAN_PAIRS.length ? "live" : liveCount > 0 ? "partial" : "fallback",
    marketOpen,
    killzoneLabel: kz.label,
    updatedAt: now.toISOString(),
    message:
      liveCount === 0
        ? "Live candle feed temporarily unavailable. Try Refresh in a moment."
        : !marketOpen
          ? "Live Forex markets are closed for the weekend — review Quotex OTC carefully."
          : undefined,
    pairs: scanned,
  };

  cache = { expiresAt: Date.now() + 90 * 1000, data: payload };
  return NextResponse.json(payload);
}

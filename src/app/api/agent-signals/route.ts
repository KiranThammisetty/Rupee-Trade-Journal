import { NextResponse } from "next/server";
import { getKillzoneInfo, isForexMarketOpen, OHLC, PairNewsRisk, SCAN_PAIRS } from "@/lib/market-scanner";
import { AgentSignalsResponse, PairAgentSignal, runMultiAgentAnalysis } from "@/lib/multi-agent";

export const dynamic = "force-dynamic";

interface RawYahooResp {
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

// 30-second server cache so continuous live monitoring stays snappy without rate limits
let cache: { expiresAt: number; data: AgentSignalsResponse } | null = null;

async function fetchCandles(symbol: string, interval: "1m" | "5m"): Promise<OHLC[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=1d`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 RupeeTrade-Agents/1.0" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as RawYahooResp;
    const q = json.chart?.result?.[0]?.indicators?.quote?.[0];
    if (!q?.close?.length) return [];
    const out: OHLC[] = [];
    for (let i = 0; i < q.close.length; i++) {
      const o = q.open?.[i];
      const h = q.high?.[i];
      const l = q.low?.[i];
      const c = q.close?.[i];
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

async function fetchNews(): Promise<RawFFItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://nfs.faireconomy.media/ff_calendar_thisweek.json", {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "RupeeTrade-Agents/1.0" },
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

function pairNewsRisk(
  base: string,
  quote: string,
  events: RawFFItem[],
  nowMs: number
): { risk: PairNewsRisk; note?: string } {
  const currencies = new Set(base === "XAU" ? ["USD"] : [base, quote]);
  let worst: PairNewsRisk = "CLEAR";
  let note: string | undefined;

  for (const ev of events) {
    const c = String(ev.country || "").toUpperCase();
    if (!currencies.has(c)) continue;
    const imp = String(ev.impact || "").toLowerCase();
    if (!imp.includes("high") && !imp.includes("med")) continue;
    const ts = new Date(String(ev.date || "")).getTime();
    if (!Number.isFinite(ts)) continue;
    const diffMins = (ts - nowMs) / 60000;
    if (imp.includes("high") && diffMins <= 30 && diffMins >= -20) {
      return { risk: "HIGH", note: `${c} ${ev.title ?? "High-impact news"}` };
    }
    if (imp.includes("med") && diffMins <= 15 && diffMins >= -15 && worst === "CLEAR") {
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

  // Focus on top 8 active Quotex/SMC pairs for blazing fast 1m + 5m parallel scan
  const targets = SCAN_PAIRS.slice(0, 9);

  const [newsEvents, c1Results, c5Results] = await Promise.all([
    fetchNews(),
    Promise.allSettled(targets.map((s) => fetchCandles(s.yahoo, "1m"))),
    Promise.allSettled(targets.map((s) => fetchCandles(s.yahoo, "5m"))),
  ]);

  let liveCount = 0;
  const signals: PairAgentSignal[] = [];

  for (let i = 0; i < targets.length; i++) {
    const spec = targets[i];
    const r1 = c1Results[i];
    const r5 = c5Results[i];
    const c1 = r1.status === "fulfilled" ? r1.value : [];
    const c5 = r5.status === "fulfilled" ? r5.value : [];
    if (c1.length >= 20 || c5.length >= 25) liveCount += 1;
    const { risk, note } = pairNewsRisk(spec.base, spec.quote, newsEvents, nowMs);

    signals.push(
      runMultiAgentAnalysis({
        spec,
        candles1m: c1,
        candles5m: c5,
        newsRisk: risk,
        newsNote: note,
        preferredCurrencies: kz.preferredCurrencies,
        killzoneLabel: kz.label,
        marketOpen,
      })
    );
  }

  // Sort: UP/DOWN actionable signals first, then highest confidence
  signals.sort((a, b) => {
    const aAct = a.finalCall !== "WAIT" ? 1 : 0;
    const bAct = b.finalCall !== "WAIT" ? 1 : 0;
    if (aAct !== bAct) return bAct - aAct;
    return b.confidence - a.confidence;
  });

  const payload: AgentSignalsResponse = {
    source: liveCount === targets.length ? "live" : liveCount > 0 ? "partial" : "fallback",
    marketOpen,
    killzoneLabel: kz.label,
    updatedAt: now.toISOString(),
    message:
      liveCount === 0
        ? "Live 1m/5m candle feed temporarily unavailable. Click Refresh."
        : !marketOpen
          ? "Live Forex closed for weekend — agents in standby mode."
          : undefined,
    signals,
  };

  cache = { expiresAt: Date.now() + 30 * 1000, data: payload };
  return NextResponse.json(payload);
}

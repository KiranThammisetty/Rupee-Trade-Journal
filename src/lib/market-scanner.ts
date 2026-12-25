export type TrendDirection = "Bullish" | "Bearish" | "Ranging";
export type MarketVerdict = "BEST PICK" | "GOOD" | "WAIT" | "AVOID" | "HOLIDAY";
export type PairNewsRisk = "CLEAR" | "MEDIUM" | "HIGH" | "HOLIDAY";

export interface ScannedPair {
  pair: string; // e.g. "EUR/USD"
  base: string;
  quote: string;
  tvSymbol: string;
  price: number;
  decimals: number;
  changePct: number; // change over loaded window
  trend: TrendDirection;
  score: number; // 0-100
  verdict: MarketVerdict;
  bodyRatio: number; // 0-1 (clean candles vs wicky chop)
  signals: string[]; // ["FVG", "BOS", "Clean Candles", "London/NY KZ", etc.]
  newsRisk: PairNewsRisk;
  newsNote?: string;
  isStale?: boolean;
  bestFor: string; // e.g. "Calls / UP (1m–5m)" or "Avoid — Choppy"
  updatedAt: string;
}

export interface MarketScanResponse {
  source: "live" | "partial" | "fallback";
  marketOpen: boolean;
  holidayCurrencies?: string[];
  killzoneLabel: string;
  updatedAt: string;
  message?: string;
  pairs: ScannedPair[];
}

export interface PairSpec {
  pair: string;
  yahoo: string;
  base: string;
  quote: string;
  tvSymbol: string;
  decimals: number;
}

export const SCAN_PAIRS: PairSpec[] = [
  { pair: "EUR/USD", yahoo: "EURUSD=X", base: "EUR", quote: "USD", tvSymbol: "FX:EURUSD", decimals: 5 },
  { pair: "GBP/USD", yahoo: "GBPUSD=X", base: "GBP", quote: "USD", tvSymbol: "FX:GBPUSD", decimals: 5 },
  { pair: "USD/JPY", yahoo: "JPY=X", base: "USD", quote: "JPY", tvSymbol: "FX:USDJPY", decimals: 3 },
  { pair: "AUD/USD", yahoo: "AUDUSD=X", base: "AUD", quote: "USD", tvSymbol: "FX:AUDUSD", decimals: 5 },
  { pair: "USD/CAD", yahoo: "CAD=X", base: "USD", quote: "CAD", tvSymbol: "FX:USDCAD", decimals: 5 },
  { pair: "EUR/JPY", yahoo: "EURJPY=X", base: "EUR", quote: "JPY", tvSymbol: "FX:EURJPY", decimals: 3 },
  { pair: "GBP/JPY", yahoo: "GBPJPY=X", base: "GBP", quote: "JPY", tvSymbol: "FX:GBPJPY", decimals: 3 },
  { pair: "AUD/CAD", yahoo: "AUDCAD=X", base: "AUD", quote: "CAD", tvSymbol: "FX:AUDCAD", decimals: 5 },
  { pair: "CHF/JPY", yahoo: "CHFJPY=X", base: "CHF", quote: "JPY", tvSymbol: "FX:CHFJPY", decimals: 3 },
  { pair: "XAU/USD", yahoo: "GC=F", base: "XAU", quote: "USD", tvSymbol: "OANDA:XAUUSD", decimals: 2 },
];

export interface OHLC {
  open: number;
  high: number;
  low: number;
  close: number;
}

export function isForexMarketOpen(now = new Date()): boolean {
  const day = now.getUTCDay(); // 0=Sun, 6=Sat
  const hour = now.getUTCHours();
  const month = now.getUTCMonth() + 1;
  const date = now.getUTCDate();
  // Global fixed Forex holidays (Christmas Day & New Year's Day)
  if ((month === 12 && date === 25) || (month === 1 && date === 1)) return false;
  // Closed from Friday 22:00 UTC to Sunday 21:00 UTC
  if (day === 6) return false;
  if (day === 5 && hour >= 22) return false;
  if (day === 0 && hour < 21) return false;
  return true;
}

export function getKillzoneInfo(now = new Date()): { label: string; preferredCurrencies: string[] } {
  const h24 = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(now)
  );
  const m = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", minute: "2-digit" }).format(now)
  );
  const mins = (h24 % 24) * 60 + m;

  if (mins >= 17 * 60 + 30 && mins < 21 * 60 + 30) {
    return { label: "London / NY Overlap (Peak)", preferredCurrencies: ["EUR", "GBP", "USD", "XAU", "CAD", "JPY"] };
  }
  if (mins >= 12 * 60 + 30 && mins < 16 * 60 + 30) {
    return { label: "London Killzone", preferredCurrencies: ["EUR", "GBP", "CHF", "USD"] };
  }
  if (mins >= 21 * 60 + 30 && mins < 23 * 60 + 30) {
    return { label: "New York Killzone", preferredCurrencies: ["USD", "CAD", "XAU", "EUR"] };
  }
  if (mins >= 5 * 60 + 30 && mins < 10 * 60 + 30) {
    return { label: "Asian Killzone", preferredCurrencies: ["JPY", "AUD", "NZD"] };
  }
  return { label: "Off-Session (OTC / Low Vol)", preferredCurrencies: [] };
}

function calcEMA(values: number[], period: number): number {
  if (values.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

/**
 * Scores a single Forex/Gold pair for SMC + Binary Options quality using live 5m OHLC candles.
 */
export function analyzePairCandles(params: {
  spec: PairSpec;
  candles: OHLC[];
  newsRisk: PairNewsRisk;
  newsNote?: string;
  preferredCurrencies: string[];
  marketOpen: boolean;
  isStale?: boolean;
}): ScannedPair {
  const { spec, candles, newsRisk, newsNote, preferredCurrencies, marketOpen, isStale = false } = params;
  const valid = candles.filter(
    (c) =>
      Number.isFinite(c.open) &&
      Number.isFinite(c.high) &&
      Number.isFinite(c.low) &&
      Number.isFinite(c.close) &&
      c.high > 0 &&
      c.low > 0
  );

  const last = valid.at(-1) ?? { open: 0, high: 0, low: 0, close: 0 };
  const first = valid[0] ?? last;
  const closes = valid.map((c) => c.close);
  const price = last.close;
  const changePct = first.close > 0 ? ((price - first.close) / first.close) * 100 : 0;

  if (valid.length < 25) {
    return {
      pair: spec.pair,
      base: spec.base,
      quote: spec.quote,
      tvSymbol: spec.tvSymbol,
      price,
      decimals: spec.decimals,
      changePct: Number(changePct.toFixed(3)),
      trend: "Ranging",
      score: 40,
      verdict: "WAIT",
      bodyRatio: 0,
      signals: ["Insufficient candles"],
      newsRisk,
      newsNote,
      bestFor: "Wait for more 5m data",
      updatedAt: new Date().toISOString(),
    };
  }

  const ema9 = calcEMA(closes.slice(-30), 9);
  const ema21 = calcEMA(closes.slice(-45), 21);
  const ema50 = calcEMA(closes.slice(-70), 50);

  // Recent swing slope check (compare last 12 vs prior 12)
  const recent12 = valid.slice(-12);
  const prior12 = valid.slice(-24, -12);
  const recentHigh = Math.max(...recent12.map((c) => c.high));
  const recentLow = Math.min(...recent12.map((c) => c.low));
  const priorHigh = Math.max(...prior12.map((c) => c.high));
  const priorLow = Math.min(...prior12.map((c) => c.low));

  const bullAlign = ema9 > ema21 && ema21 > ema50;
  const bearAlign = ema9 < ema21 && ema21 < ema50;
  const bullStruct = recentHigh > priorHigh && recentLow >= priorLow;
  const bearStruct = recentLow < priorLow && recentHigh <= priorHigh;

  let trend: TrendDirection = "Ranging";
  if ((bullAlign && !bearStruct) || (ema9 > ema21 && bullStruct)) trend = "Bullish";
  else if ((bearAlign && !bullStruct) || (ema9 < ema21 && bearStruct)) trend = "Bearish";

  // Candle quality: body / full range (clean directional candles vs wicky chop)
  const last10 = valid.slice(-10);
  let ratioSum = 0;
  let ratioCnt = 0;
  for (const c of last10) {
    const range = c.high - c.low;
    if (range > 0) {
      ratioSum += Math.abs(c.close - c.open) / range;
      ratioCnt += 1;
    }
  }
  const bodyRatio = ratioCnt > 0 ? ratioSum / ratioCnt : 0.4;

  // Detect recent Fair Value Gap (FVG) in last 8 candles
  let hasFVG = false;
  let fvgDir: "Bullish" | "Bearish" | null = null;
  for (let i = Math.max(2, valid.length - 8); i < valid.length; i++) {
    const c0 = valid[i - 2];
    const c2 = valid[i];
    if (c2.low > c0.high) {
      hasFVG = true;
      fvgDir = "Bullish";
    } else if (c2.high < c0.low) {
      hasFVG = true;
      fvgDir = "Bearish";
    }
  }

  // Detect recent Liquidity Sweep (wick broke prior 12-bar extreme & closed back inside)
  let hasSweep = false;
  const sweepWindow = valid.slice(-4);
  for (const c of sweepWindow) {
    if ((c.high > priorHigh && c.close < priorHigh) || (c.low < priorLow && c.close > priorLow)) {
      hasSweep = true;
    }
  }

  // Detect Break of Structure (BOS)
  const hasBOS =
    (trend === "Bullish" && last.close > priorHigh) ||
    (trend === "Bearish" && last.close < priorLow);

  // Scoring (0–100) tailored for SMC + Quotex Binary Options
  let score = 42;
  const signals: string[] = [];

  if (trend === "Bullish" || trend === "Bearish") {
    score += bullAlign || bearAlign ? 22 : 14;
    signals.push(bullAlign || bearAlign ? "Strong Trend" : "Trending");
  } else {
    score -= 10;
    signals.push("Ranging / Sideways");
  }

  if (hasBOS) {
    score += 10;
    signals.push("BOS");
  }
  if (hasFVG) {
    score += fvgDir === trend ? 10 : 5;
    signals.push("FVG");
  }
  if (hasSweep) {
    score += 9;
    signals.push("Liq Sweep");
  }

  if (bodyRatio >= 0.56) {
    score += 10;
    signals.push("Clean Candles");
  } else if (bodyRatio >= 0.44) {
    score += 3;
  } else {
    score -= 12;
    signals.push("Wicky Chop");
  }

  const kzMatch =
    preferredCurrencies.includes(spec.base) || preferredCurrencies.includes(spec.quote);
  if (kzMatch) {
    score += 7;
    signals.push("KZ Fit");
  }

  if (newsRisk === "HIGH") {
    score -= 35;
    signals.push("Red News Risk");
  } else if (newsRisk === "HOLIDAY") {
    score = 0;
    signals.length = 0;
    signals.push("Bank Holiday");
  } else if (newsRisk === "MEDIUM") {
    score -= 18;
    signals.push("Med News Risk");
  } else {
    score += 3;
    signals.push("News Clear");
  }

  if (!marketOpen || isStale || newsRisk === "HOLIDAY") {
    score = 0;
    if (isStale && !signals.includes("Stale Feed")) signals.unshift("Market Closed");
    if (!marketOpen && !signals.includes("Bank Holiday")) signals.unshift("Holiday / Closed");
  }

  score = Math.max(0, Math.min(98, Math.round(score)));

  let verdict: MarketVerdict = "WAIT";
  if (!marketOpen || isStale || newsRisk === "HOLIDAY") verdict = "HOLIDAY";
  else if (newsRisk === "HIGH") verdict = "AVOID";
  else if (score >= 76) verdict = "BEST PICK";
  else if (score >= 62) verdict = "GOOD";
  else if (score >= 46) verdict = "WAIT";
  else verdict = "AVOID";

  let bestFor = "Wait for clean displacement";
  if (!marketOpen || newsRisk === "HOLIDAY") bestFor = "Bank Holiday — Live Forex closed (avoid)";
  else if (isStale) bestFor = "Stale feed — market closed or paused";
  else if (newsRisk === "HIGH") bestFor = "Pause — High-impact news window";
  else if (verdict === "BEST PICK" || verdict === "GOOD") {
    bestFor =
      trend === "Bullish"
        ? "Pullback UP / Calls (1m–5m)"
        : trend === "Bearish"
          ? "Pullback DOWN / Puts (1m–5m)"
          : "Range OB rejections only";
  } else if (bodyRatio < 0.4) {
    bestFor = "Avoid — heavy wick chop";
  }

  return {
    pair: spec.pair,
    base: spec.base,
    quote: spec.quote,
    tvSymbol: spec.tvSymbol,
    price,
    decimals: spec.decimals,
    changePct: Number(changePct.toFixed(3)),
    trend: !marketOpen || isStale || newsRisk === "HOLIDAY" ? "Ranging" : trend,
    score,
    verdict,
    bodyRatio: Number(bodyRatio.toFixed(2)),
    signals: signals.slice(0, 5),
    newsRisk,
    newsNote,
    isStale,
    bestFor,
    updatedAt: new Date().toISOString(),
  };
}

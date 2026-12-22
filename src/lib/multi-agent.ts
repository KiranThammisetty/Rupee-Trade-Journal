import { IBT_PATTERN_MAP, IBTPatternId } from "./ibt-patterns";
import { OHLC, PairNewsRisk, PairSpec } from "./market-scanner";

export type AgentVote = "UP" | "DOWN" | "WAIT" | "VETO";

export interface AgentResult {
  agentId: "ibt-pattern" | "htf-structure" | "momentum" | "news-killzone" | "personal-history";
  agentName: string;
  vote: AgentVote;
  confidence: number; // 0-100
  reason: string;
}

export interface DetectedIBTSetup {
  patternId: IBTPatternId;
  patternName: string;
  direction: "UP" | "DOWN";
  strength: number; // 0-100
  reason: string;
  idealExpiry: "1m" | "2m" | "3m";
  refImages: [string, string];
}

export interface PairAgentSignal {
  pair: string;
  base: string;
  quote: string;
  tvSymbol: string;
  price: number;
  decimals: number;
  finalCall: "UP" | "DOWN" | "WAIT";
  confidence: number; // 0-98
  recommendedExpiry: "1m" | "2m" | "3m";
  newsRisk: PairNewsRisk;
  newsNote?: string;
  detectedPattern: DetectedIBTSetup | null;
  allPatternsDetected: DetectedIBTSetup[];
  agents: AgentResult[]; // Server returns Agents 1-4; Client appends Agent 5 (personal trade history)
  summary: string;
  updatedAt: string;
}

export interface AgentSignalsResponse {
  source: "live" | "partial" | "fallback";
  marketOpen: boolean;
  killzoneLabel: string;
  updatedAt: string;
  message?: string;
  signals: PairAgentSignal[];
}

function calcEMA(values: number[], period: number): number {
  if (!values.length) return 0;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i++) ema = values[i] * k + ema * (1 - k);
  return ema;
}

function candleBody(c: OHLC) {
  return Math.abs(c.close - c.open);
}
function candleRange(c: OHLC) {
  return Math.max(0.0000001, c.high - c.low);
}
function isBull(c: OHLC) {
  return c.close > c.open;
}
function isBear(c: OHLC) {
  return c.close < c.open;
}

/**
 * Agent 1: Detects ALL 7 real IBT Course Strategies from live 1m OHLC candles:
 * TRAP, FVG SWEEP, GAP MITIGATED & GAP, BAG+CFVG, ST+BAG, IFVG, ST+C.FVG
 */
export function detectIBTPatternsOn1m(candles: OHLC[]): DetectedIBTSetup[] {
  const n = candles.length;
  if (n < 20) return [];
  const found: DetectedIBTSetup[] = [];

  const avgBody =
    candles.slice(-15).reduce((a, c) => a + candleBody(c), 0) / 15 || 0.0001;

  const last = candles[n - 1];
  const prev = candles[n - 2];
  const prev2 = candles[n - 3];

  const make = (
    id: IBTPatternId,
    direction: "UP" | "DOWN",
    strength: number,
    reason: string
  ): DetectedIBTSetup => {
    const def = IBT_PATTERN_MAP[id];
    return {
      patternId: id,
      patternName: def.name,
      direction,
      strength: Math.min(96, Math.max(55, Math.round(strength))),
      reason,
      idealExpiry: def.idealExpiry,
      refImages: def.refImages,
    };
  };

  // 1) TRAP: brief break of prior 6-bar high/low immediately engulfed by strong opposing candle
  const swing6High = Math.max(...candles.slice(n - 9, n - 3).map((c) => c.high));
  const swing6Low = Math.min(...candles.slice(n - 9, n - 3).map((c) => c.low));
  if (
    prev.high > swing6High &&
    isBear(last) &&
    candleBody(last) >= avgBody * 1.1 &&
    last.close < prev.open
  ) {
    found.push(
      make("trap", "DOWN", 86, "Bull Trap: wick broke minor high, strong red candle slammed back below")
    );
  } else if (
    prev.low < swing6Low &&
    isBull(last) &&
    candleBody(last) >= avgBody * 1.1 &&
    last.close > prev.open
  ) {
    found.push(
      make("trap", "UP", 86, "Bear Trap: wick broke minor low, strong green candle slammed back above")
    );
  }

  // 2) IFVG: an older FVG (lookback 5..18) invalidated cleanly by a recent displacement candle
  for (let i = n - 18; i <= n - 5; i++) {
    if (i < 2) continue;
    const c0 = candles[i - 2];
    const c2 = candles[i];
    // Old bullish FVG invalidated downward => bearish IFVG
    if (c2.low > c0.high) {
      if (isBear(prev) && prev.close < c0.high && prev.open > c0.high) {
        if (last.high >= c0.high && last.close < c2.low) {
          found.push(make("ifvg", "DOWN", 84, "Bearish IFVG: old bullish FVG broken down & rejecting as resistance"));
          break;
        }
      }
    }
    // Old bearish FVG invalidated upward => bullish IFVG
    if (c2.high < c0.low) {
      if (isBull(prev) && prev.close > c0.low && prev.open < c0.low) {
        if (last.low <= c0.low && last.close > c2.high) {
          found.push(make("ifvg", "UP", 84, "Bullish IFVG: old bearish FVG broken up & rejecting as support"));
          break;
        }
      }
    }
  }

  // 3) FVG SWEEP: recent candle sweeps inside an active FVG boundary and rejects with wick
  for (let i = n - 12; i <= n - 3; i++) {
    if (i < 2) continue;
    const c0 = candles[i - 2];
    const c2 = candles[i];
    if (c2.low > c0.high) {
      if (last.low <= c2.low && last.close > c2.low && last.close >= last.open) {
        found.push(make("fvg-sweep", "UP", 80, "Bullish FVG Sweep: lower wick grabbed liquidity inside FVG & closed above"));
        break;
      }
    }
    if (c2.high < c0.low) {
      if (last.high >= c2.high && last.close < c2.high && last.close <= last.open) {
        found.push(make("fvg-sweep", "DOWN", 80, "Bearish FVG Sweep: upper wick grabbed liquidity inside FVG & closed below"));
        break;
      }
    }
  }

  // 4) GAP MITIGATED & GAP: prior FVG mitigated (50%+) followed by fresh FVG in same direction
  const freshBullFVG = last.low > prev2.high && candleBody(prev) >= avgBody * 0.9;
  const freshBearFVG = last.high < prev2.low && candleBody(prev) >= avgBody * 0.9;
  if (freshBullFVG) {
    const hadPriorMit = candles.slice(n - 12, n - 3).some((c) => isBull(c) && candleBody(c) >= avgBody * 0.9);
    if (hadPriorMit) {
      found.push(make("gap-mitigated", "UP", 79, "Bullish Gap Mitigated + fresh upward displacement FVG"));
    }
  } else if (freshBearFVG) {
    const hadPriorMit = candles.slice(n - 12, n - 3).some((c) => isBear(c) && candleBody(c) >= avgBody * 0.9);
    if (hadPriorMit) {
      found.push(make("gap-mitigated", "DOWN", 79, "Bearish Gap Mitigated + fresh downward displacement FVG"));
    }
  }

  // 5) BAG + CFVG: strong break of opposing gap leaving overlapping continuation FVG
  if (isBull(prev) && candleBody(prev) >= avgBody * 1.25 && last.low >= prev2.high) {
    found.push(make("bag-cfvg", "UP", 77, "Bullish BAG+CFVG: strong displacement leaves continuation gap"));
  } else if (isBear(prev) && candleBody(prev) >= avgBody * 1.25 && last.high <= prev2.low) {
    found.push(make("bag-cfvg", "DOWN", 77, "Bearish BAG+CFVG: strong displacement leaves continuation gap"));
  }

  // 6) ST + C.FVG: major 16-bar swing sweep + fresh CFVG
  const swing16High = Math.max(...candles.slice(n - 20, n - 4).map((c) => c.high));
  const swing16Low = Math.min(...candles.slice(n - 20, n - 4).map((c) => c.low));
  const sweptHighRecently = candles.slice(n - 4, n).some((c) => c.high > swing16High);
  const sweptLowRecently = candles.slice(n - 4, n).some((c) => c.low < swing16Low);
  if (sweptHighRecently && isBear(last) && candleBody(last) >= avgBody * 1.0) {
    found.push(make("st-cfvg", "DOWN", 82, "Bearish ST+C.FVG: swept major 16-bar high with strong red displacement"));
  } else if (sweptLowRecently && isBull(last) && candleBody(last) >= avgBody * 1.0) {
    found.push(make("st-cfvg", "UP", 82, "Bullish ST+C.FVG: swept major 16-bar low with strong green displacement"));
  }

  // 7) ST + BAG: structure sweep + tight rejection candle holding at zone
  const upperWick = last.high - Math.max(last.open, last.close);
  const lowerWick = Math.min(last.open, last.close) - last.low;
  if (sweptLowRecently && lowerWick > candleRange(last) * 0.45 && last.close > swing16Low) {
    found.push(make("st-bag", "UP", 75, "Bullish ST+BAG: liquidity sweep below low + sharp lower rejection wick"));
  } else if (sweptHighRecently && upperWick > candleRange(last) * 0.45 && last.close < swing16High) {
    found.push(make("st-bag", "DOWN", 75, "Bearish ST+BAG: liquidity sweep above high + sharp upper rejection wick"));
  }

  return found.sort((a, b) => b.strength - a.strength);
}

/**
 * Runs Agents 1–4 server-side using real live 1m + 5m OHLC candles & Forex Factory news.
 */
export function runMultiAgentAnalysis(params: {
  spec: PairSpec;
  candles1m: OHLC[];
  candles5m: OHLC[];
  newsRisk: PairNewsRisk;
  newsNote?: string;
  preferredCurrencies: string[];
  killzoneLabel: string;
  marketOpen: boolean;
}): PairAgentSignal {
  const { spec, candles1m, candles5m, newsRisk, newsNote, preferredCurrencies, killzoneLabel, marketOpen } = params;
  const latest = candles1m.at(-1) ?? candles5m.at(-1) ?? { open: 0, high: 0, low: 0, close: 0 };

  // === Agent 1: IBT Pattern Agent (1m candles) ===
  const patterns = detectIBTPatternsOn1m(candles1m);
  const topPattern = patterns[0] ?? null;
  const agent1: AgentResult = topPattern
    ? {
        agentId: "ibt-pattern",
        agentName: "IBT Pattern Agent",
        vote: topPattern.direction,
        confidence: topPattern.strength,
        reason: `${topPattern.patternName}: ${topPattern.reason}`,
      }
    : {
        agentId: "ibt-pattern",
        agentName: "IBT Pattern Agent",
        vote: "WAIT",
        confidence: 45,
        reason: "No clean IBT setup (TRAP / IFVG / FVG Sweep / BAG) on current 1m candle",
      };

  // === Agent 2: HTF Trend & Structure Agent (5m candles) ===
  const closes5 = candles5m.map((c) => c.close);
  let agent2: AgentResult = {
    agentId: "htf-structure",
    agentName: "HTF Structure Agent",
    vote: "WAIT",
    confidence: 45,
    reason: "Insufficient 5m candles for trend alignment",
  };
  if (closes5.length >= 25) {
    const ema9 = calcEMA(closes5.slice(-30), 9);
    const ema21 = calcEMA(closes5.slice(-45), 21);
    const ema50 = calcEMA(closes5.slice(-65), 50);
    const r10 = candles5m.slice(-10);
    const p10 = candles5m.slice(-20, -10);
    const bullAlign = ema9 > ema21 && ema21 > ema50;
    const bearAlign = ema9 < ema21 && ema21 < ema50;
    const bullBOS = r10.at(-1)!.close > Math.max(...p10.map((c) => c.high));
    const bearBOS = r10.at(-1)!.close < Math.min(...p10.map((c) => c.low));

    if (bullAlign || (ema9 > ema21 && bullBOS)) {
      agent2 = {
        agentId: "htf-structure",
        agentName: "HTF Structure Agent",
        vote: "UP",
        confidence: bullAlign && bullBOS ? 88 : bullAlign ? 78 : 68,
        reason: bullBOS ? "5m EMA Bullish + fresh BOS upward" : "5m EMA 9 > 21 > 50 aligned Bullish",
      };
    } else if (bearAlign || (ema9 < ema21 && bearBOS)) {
      agent2 = {
        agentId: "htf-structure",
        agentName: "HTF Structure Agent",
        vote: "DOWN",
        confidence: bearAlign && bearBOS ? 88 : bearAlign ? 78 : 68,
        reason: bearBOS ? "5m EMA Bearish + fresh BOS downward" : "5m EMA 9 < 21 < 50 aligned Bearish",
      };
    } else {
      agent2 = {
        agentId: "htf-structure",
        agentName: "HTF Structure Agent",
        vote: "WAIT",
        confidence: 40,
        reason: "5m structure tangled / ranging — lower edge for 1m entries",
      };
    }
  }

  // === Agent 3: Candle Quality & Binary Momentum Agent ===
  const sample = (candles1m.length >= 10 ? candles1m : candles5m).slice(-8);
  let bodySum = 0;
  let bullBody = 0;
  let bearBody = 0;
  for (const c of sample) {
    const ratio = candleBody(c) / candleRange(c);
    bodySum += ratio;
    if (isBull(c)) bullBody += candleBody(c);
    else bearBody += candleBody(c);
  }
  const avgRatio = sample.length ? bodySum / sample.length : 0.4;
  const domBull = bullBody > bearBody * 1.25;
  const domBear = bearBody > bullBody * 1.25;

  let agent3: AgentResult;
  if (avgRatio < 0.36) {
    agent3 = {
      agentId: "momentum",
      agentName: "Candle Quality Agent",
      vote: "WAIT",
      confidence: 30,
      reason: `Heavy wick chop (body ratio ${Math.round(avgRatio * 100)}%) — skip 1m Binary`,
    };
  } else if (domBull && avgRatio >= 0.48) {
    agent3 = {
      agentId: "momentum",
      agentName: "Candle Quality Agent",
      vote: "UP",
      confidence: Math.min(86, Math.round(58 + avgRatio * 34)),
      reason: `Clean bullish impulse (${Math.round(avgRatio * 100)}% body quality)`,
    };
  } else if (domBear && avgRatio >= 0.48) {
    agent3 = {
      agentId: "momentum",
      agentName: "Candle Quality Agent",
      vote: "DOWN",
      confidence: Math.min(86, Math.round(58 + avgRatio * 34)),
      reason: `Clean bearish impulse (${Math.round(avgRatio * 100)}% body quality)`,
    };
  } else {
    agent3 = {
      agentId: "momentum",
      agentName: "Candle Quality Agent",
      vote: "WAIT",
      confidence: 50,
      reason: `Mixed pressure (${Math.round(avgRatio * 100)}% body) — wait for displacement`,
    };
  }

  // === Agent 4: Forex Factory News & Killzone Safety Agent ===
  const kzGood =
    preferredCurrencies.includes(spec.base) || preferredCurrencies.includes(spec.quote);
  let agent4: AgentResult;
  if (!marketOpen) {
    agent4 = {
      agentId: "news-killzone",
      agentName: "News & Killzone Agent",
      vote: "VETO",
      confidence: 99,
      reason: "Live Forex closed (weekend) — use Quotex OTC cautiously",
    };
  } else if (newsRisk === "HIGH") {
    agent4 = {
      agentId: "news-killzone",
      agentName: "News & Killzone Agent",
      vote: "VETO",
      confidence: 98,
      reason: `BLACKOUT: High-impact ${newsNote ?? spec.base + "/" + spec.quote + " news"}`,
    };
  } else if (newsRisk === "MEDIUM") {
    agent4 = {
      agentId: "news-killzone",
      agentName: "News & Killzone Agent",
      vote: "WAIT",
      confidence: 70,
      reason: `Caution: Medium-impact ${newsNote ?? "news"} nearby`,
    };
  } else {
    agent4 = {
      agentId: "news-killzone",
      agentName: "News & Killzone Agent",
      vote: "UP", // Acts as CLEAR / GREEN check in consensus below (neutral directional vote)
      confidence: kzGood ? 90 : 72,
      reason: kzGood ? `News CLEAR · Active ${killzoneLabel}` : "News CLEAR · Off-peak session",
    };
  }

  // === Consensus Engine ===
  const votingAgents = [agent1, agent2, agent3];
  const upVotes = votingAgents.filter((a) => a.vote === "UP");
  const downVotes = votingAgents.filter((a) => a.vote === "DOWN");
  const vetoed = agent4.vote === "VETO";

  let finalCall: "UP" | "DOWN" | "WAIT" = "WAIT";
  let confidence = 45;
  let summary = "Agents waiting for cleaner IBT confluence";

  if (vetoed) {
    finalCall = "WAIT";
    confidence = 20;
    summary = agent4.reason;
  } else if (upVotes.length >= 2 && downVotes.length === 0) {
    finalCall = "UP";
    const avg = upVotes.reduce((a, b) => a + b.confidence, 0) / upVotes.length;
    confidence = Math.min(
      95,
      Math.round(avg + (upVotes.length === 3 ? 6 : -4) + (agent4.confidence >= 85 ? 4 : 0) - (newsRisk === "MEDIUM" ? 12 : 0))
    );
    summary = topPattern
      ? `${upVotes.length}/3 agents agree UP · ${topPattern.patternName} confirmed`
      : `${upVotes.length}/3 agents agree UP (Trend + Momentum)`;
  } else if (downVotes.length >= 2 && upVotes.length === 0) {
    finalCall = "DOWN";
    const avg = downVotes.reduce((a, b) => a + b.confidence, 0) / downVotes.length;
    confidence = Math.min(
      95,
      Math.round(avg + (downVotes.length === 3 ? 6 : -4) + (agent4.confidence >= 85 ? 4 : 0) - (newsRisk === "MEDIUM" ? 12 : 0))
    );
    summary = topPattern
      ? `${downVotes.length}/3 agents agree DOWN · ${topPattern.patternName} confirmed`
      : `${downVotes.length}/3 agents agree DOWN (Trend + Momentum)`;
  } else if (upVotes.length > 0 && downVotes.length > 0) {
    finalCall = "WAIT";
    confidence = 42;
    summary = "Conflict: IBT/1m disagrees with 5m HTF structure — skip to avoid counter-trend loss";
  }

  return {
    pair: spec.pair,
    base: spec.base,
    quote: spec.quote,
    tvSymbol: spec.tvSymbol,
    price: latest.close,
    decimals: spec.decimals,
    finalCall,
    confidence,
    recommendedExpiry: topPattern?.idealExpiry ?? "2m",
    newsRisk,
    newsNote,
    detectedPattern: topPattern,
    allPatternsDetected: patterns,
    agents: [
      agent1,
      agent2,
      agent3,
      {
        ...agent4,
        // Display news clear explicitly as neutral clear badge rather than directional UP
        vote: vetoed ? "VETO" : newsRisk === "MEDIUM" ? "WAIT" : "WAIT",
      },
    ],
    summary,
    updatedAt: new Date().toISOString(),
  };
}

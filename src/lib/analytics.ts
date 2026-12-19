import {
  DashboardMetrics,
  EmotionTag,
  GuardrailAlert,
  KillzoneSession,
  MarketType,
  MartingaleStep,
  MistakeTag,
  SMCConcept,
  Trade,
} from "./types";
import { calculateBreakEvenWinRate } from "./charges";
import { getIndianFY, getTodayIST } from "./format";

export function computeMetrics(
  trades: Trade[],
  startingCapital: number
): DashboardMetrics {
  const sorted = [...trades].sort((a, b) =>
    `${a.entryDate} ${a.entryTime}`.localeCompare(`${b.entryDate} ${b.entryTime}`)
  );

  const totalTrades = sorted.length;
  if (totalTrades === 0) {
    return {
      totalTrades: 0,
      binaryTrades: 0,
      forexTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      refundTrades: 0,
      grossPnl: 0,
      totalCommission: 0,
      netPnl: 0,
      totalVolumeStaked: 0,
      avgPayoutPct: 85,
      breakEvenWinRate: calculateBreakEvenWinRate(85),
      winRate: 0,
      profitFactor: 0,
      expectancy: 0,
      avgWin: 0,
      avgLoss: 0,
      avgRR: 0,
      largestWin: 0,
      largestLoss: 0,
      maxDrawdown: 0,
      maxDrawdownPct: 0,
      currentStreak: { type: "NONE", count: 0 },
      bestStreak: 0,
      worstStreak: 0,
      avgRuleScore: 0,
    };
  }

  let binaryTrades = 0;
  let forexTrades = 0;
  let grossPnl = 0;
  let totalCommission = 0;
  let netPnl = 0;
  let totalVolumeStaked = 0;
  let payoutSum = 0;
  let payoutCount = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let refundTrades = 0;
  let sumWins = 0;
  let sumLossesAbs = 0;
  let largestWin = 0;
  let largestLoss = 0;
  let rrSum = 0;
  let rrCount = 0;
  let ruleSum = 0;

  let peakEquity = startingCapital;
  let equity = startingCapital;
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;

  let curType: "WIN" | "LOSS" | "NONE" = "NONE";
  let curCount = 0;
  let bestStreak = 0;
  let worstStreak = 0;

  for (const t of sorted) {
    if (t.mode === "BINARY") {
      binaryTrades += 1;
      totalVolumeStaked += t.stake ?? 0;
      if (t.payoutPct && t.payoutPct > 0) {
        payoutSum += t.payoutPct;
        payoutCount += 1;
      }
    } else {
      forexTrades += 1;
    }

    grossPnl += t.grossPnl;
    totalCommission += t.commission ?? 0;
    netPnl += t.netPnl;
    ruleSum += t.ruleScore ?? 0;

    if (t.rMultiple !== undefined && Number.isFinite(t.rMultiple)) {
      rrSum += t.rMultiple;
      rrCount += 1;
    }

    if (t.outcome === "WIN" || t.netPnl > 0.5) {
      winningTrades += 1;
      sumWins += t.netPnl;
      if (t.netPnl > largestWin) largestWin = t.netPnl;
      if (curType === "WIN") curCount += 1;
      else {
        curType = "WIN";
        curCount = 1;
      }
      if (curCount > bestStreak) bestStreak = curCount;
    } else if (t.outcome === "LOSS" || t.netPnl < -0.5) {
      losingTrades += 1;
      sumLossesAbs += Math.abs(t.netPnl);
      if (t.netPnl < largestLoss) largestLoss = t.netPnl;
      if (curType === "LOSS") curCount += 1;
      else {
        curType = "LOSS";
        curCount = 1;
      }
      if (curCount > worstStreak) worstStreak = curCount;
    } else {
      refundTrades += 1;
    }

    equity += t.netPnl;
    if (equity > peakEquity) peakEquity = equity;
    const dd = peakEquity - equity;
    const ddPct = peakEquity > 0 ? (dd / peakEquity) * 100 : 0;
    if (dd > maxDrawdown) maxDrawdown = dd;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;
  }

  const decided = winningTrades + losingTrades;
  const winRate = decided > 0 ? (winningTrades / decided) * 100 : 0;
  const avgPayoutPct = payoutCount > 0 ? payoutSum / payoutCount : 85;
  const breakEvenWinRate = calculateBreakEvenWinRate(avgPayoutPct);
  const avgWin = winningTrades > 0 ? sumWins / winningTrades : 0;
  const avgLoss = losingTrades > 0 ? sumLossesAbs / losingTrades : 0;
  const profitFactor =
    sumLossesAbs > 0 ? sumWins / sumLossesAbs : sumWins > 0 ? 9.99 : 0;
  const expectancy = netPnl / totalTrades;
  const avgRR = rrCount > 0 ? rrSum / rrCount : avgLoss > 0 ? avgWin / avgLoss : 0;

  return {
    totalTrades,
    binaryTrades,
    forexTrades,
    winningTrades,
    losingTrades,
    refundTrades,
    grossPnl,
    totalCommission,
    netPnl,
    totalVolumeStaked,
    avgPayoutPct,
    breakEvenWinRate,
    winRate,
    profitFactor,
    expectancy,
    avgWin,
    avgLoss,
    avgRR,
    largestWin,
    largestLoss,
    maxDrawdown,
    maxDrawdownPct,
    currentStreak: { type: curType, count: curCount },
    bestStreak,
    worstStreak,
    avgRuleScore: ruleSum / totalTrades,
  };
}

export interface EquityPoint {
  date: string;
  label: string;
  equity: number;
  dailyPnl: number;
  cumPnl: number;
  drawdown: number;
  drawdownPct: number;
}

export function buildEquityCurve(
  trades: Trade[],
  startingCapital: number
): EquityPoint[] {
  const byDate = new Map<string, number>();
  for (const t of trades) {
    byDate.set(t.entryDate, (byDate.get(t.entryDate) ?? 0) + t.netPnl);
  }
  const dates = Array.from(byDate.keys()).sort();
  if (dates.length === 0) return [];

  let equity = startingCapital;
  let peak = startingCapital;
  let cumPnl = 0;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return dates.map((date) => {
    const dailyPnl = byDate.get(date) ?? 0;
    equity += dailyPnl;
    cumPnl += dailyPnl;
    if (equity > peak) peak = equity;
    const drawdown = -(peak - equity);
    const drawdownPct = peak > 0 ? -((peak - equity) / peak) * 100 : 0;
    const [, m, d] = date.split("-");
    return {
      date,
      label: `${d} ${months[Number(m) - 1] ?? m}`,
      equity: Math.round(equity),
      dailyPnl: Math.round(dailyPnl),
      cumPnl: Math.round(cumPnl),
      drawdown: Math.round(drawdown),
      drawdownPct: Number(drawdownPct.toFixed(2)),
    };
  });
}

export interface DaySummary {
  date: string;
  netPnl: number;
  tradeCount: number;
  wins: number;
  losses: number;
  refunds: number;
  trades: Trade[];
}

export function buildCalendarMap(trades: Trade[]): Map<string, DaySummary> {
  const map = new Map<string, DaySummary>();
  for (const t of trades) {
    const existing = map.get(t.entryDate) ?? {
      date: t.entryDate,
      netPnl: 0,
      tradeCount: 0,
      wins: 0,
      losses: 0,
      refunds: 0,
      trades: [],
    };
    existing.netPnl += t.netPnl;
    existing.tradeCount += 1;
    if (t.outcome === "WIN" || t.netPnl > 0.5) existing.wins += 1;
    else if (t.outcome === "LOSS" || t.netPnl < -0.5) existing.losses += 1;
    else existing.refunds += 1;
    existing.trades.push(t);
    map.set(t.entryDate, existing);
  }
  return map;
}

export function buildMarketTypeBreakdown(trades: Trade[]) {
  const map = new Map<
    MarketType,
    { market: MarketType; label: string; count: number; wins: number; netPnl: number; winRate: number }
  >();
  const labels: Record<MarketType, string> = {
    BINARY_LIVE: "Binary Live",
    BINARY_OTC: "Binary OTC",
    FOREX: "Forex (SMC)",
    METALS: "Gold / Metals",
    CRYPTO: "Crypto OTC",
  };
  for (const t of trades) {
    const cur = map.get(t.marketType) ?? {
      market: t.marketType,
      label: labels[t.marketType] ?? t.marketType,
      count: 0,
      wins: 0,
      netPnl: 0,
      winRate: 0,
    };
    cur.count += 1;
    if (t.outcome === "WIN") cur.wins += 1;
    cur.netPnl += t.netPnl;
    cur.winRate = (cur.wins / cur.count) * 100;
    map.set(t.marketType, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.netPnl - a.netPnl);
}

export function buildPairBreakdown(trades: Trade[]) {
  const map = new Map<
    string,
    { pair: string; count: number; wins: number; losses: number; netPnl: number; winRate: number }
  >();
  for (const t of trades) {
    const cur = map.get(t.pair) ?? {
      pair: t.pair,
      count: 0,
      wins: 0,
      losses: 0,
      netPnl: 0,
      winRate: 0,
    };
    cur.count += 1;
    if (t.outcome === "WIN") cur.wins += 1;
    else if (t.outcome === "LOSS") cur.losses += 1;
    cur.netPnl += t.netPnl;
    const dec = cur.wins + cur.losses;
    cur.winRate = dec > 0 ? (cur.wins / dec) * 100 : 0;
    map.set(t.pair, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.netPnl - a.netPnl);
}

export function buildSMCConceptBreakdown(trades: Trade[]) {
  const map = new Map<
    SMCConcept,
    { concept: SMCConcept; count: number; wins: number; netPnl: number; winRate: number }
  >();
  for (const t of trades) {
    for (const c of t.smcConcepts ?? []) {
      const cur = map.get(c) ?? { concept: c, count: 0, wins: 0, netPnl: 0, winRate: 0 };
      cur.count += 1;
      if (t.outcome === "WIN") cur.wins += 1;
      cur.netPnl += t.netPnl;
      cur.winRate = (cur.wins / cur.count) * 100;
      map.set(c, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.netPnl - a.netPnl);
}

export function buildMartingaleBreakdown(trades: Trade[]) {
  const order: MartingaleStep[] = ["BASE", "G1", "G2", "G3+"];
  const map = new Map<
    MartingaleStep,
    { step: MartingaleStep; count: number; wins: number; netPnl: number; winRate: number }
  >();
  for (const s of order) {
    map.set(s, { step: s, count: 0, wins: 0, netPnl: 0, winRate: 0 });
  }
  for (const t of trades) {
    const s = t.martingaleStep ?? "BASE";
    const cur = map.get(s)!;
    cur.count += 1;
    if (t.outcome === "WIN") cur.wins += 1;
    cur.netPnl += t.netPnl;
    cur.winRate = (cur.wins / cur.count) * 100;
  }
  return order.map((s) => map.get(s)!).filter((x) => x.count > 0);
}

export function buildMistakeLeaderboard(trades: Trade[]) {
  const map = new Map<
    MistakeTag,
    { mistake: MistakeTag; count: number; netPnl: number; avgPnl: number }
  >();
  for (const t of trades) {
    for (const tag of t.mistakes ?? []) {
      if (tag === "None") continue;
      const cur = map.get(tag) ?? { mistake: tag, count: 0, netPnl: 0, avgPnl: 0 };
      cur.count += 1;
      cur.netPnl += t.netPnl;
      cur.avgPnl = cur.netPnl / cur.count;
      map.set(tag, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.netPnl - b.netPnl);
}

export function buildEmotionBreakdown(trades: Trade[]) {
  const map = new Map<
    EmotionTag,
    { emotion: EmotionTag; count: number; wins: number; netPnl: number; winRate: number }
  >();
  for (const t of trades) {
    for (const em of t.emotions ?? []) {
      const cur = map.get(em) ?? { emotion: em, count: 0, wins: 0, netPnl: 0, winRate: 0 };
      cur.count += 1;
      if (t.outcome === "WIN") cur.wins += 1;
      cur.netPnl += t.netPnl;
      cur.winRate = (cur.wins / cur.count) * 100;
      map.set(em, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.netPnl - a.netPnl);
}

export function buildKillzoneBreakdown(trades: Trade[]) {
  const order: KillzoneSession[] = [
    "Asian (5:30–10:30 AM)",
    "London (12:30–4:30 PM)",
    "London/NY Overlap (5:30–9:30 PM)",
    "New York (6:30–10:30 PM)",
    "OTC / Off-Session",
  ];
  const map = new Map<
    KillzoneSession,
    { killzone: KillzoneSession; shortLabel: string; count: number; wins: number; netPnl: number; winRate: number }
  >();
  const short: Record<KillzoneSession, string> = {
    "Asian (5:30–10:30 AM)": "Asian",
    "London (12:30–4:30 PM)": "London",
    "London/NY Overlap (5:30–9:30 PM)": "LDN/NY",
    "New York (6:30–10:30 PM)": "New York",
    "OTC / Off-Session": "OTC",
  };
  for (const k of order) {
    map.set(k, { killzone: k, shortLabel: short[k], count: 0, wins: 0, netPnl: 0, winRate: 0 });
  }
  for (const t of trades) {
    const k = t.killzone ?? "OTC / Off-Session";
    const cur = map.get(k) ?? { killzone: k, shortLabel: k, count: 0, wins: 0, netPnl: 0, winRate: 0 };
    cur.count += 1;
    if (t.outcome === "WIN") cur.wins += 1;
    cur.netPnl += t.netPnl;
    cur.winRate = (cur.wins / cur.count) * 100;
    map.set(k, cur);
  }
  return order.map((k) => map.get(k)!).filter((x) => x.count > 0);
}

export function buildDisciplineBuckets(trades: Trade[]) {
  const buckets = [
    { label: "0–49% (Low)", min: 0, max: 49, count: 0, wins: 0, netPnl: 0, winRate: 0 },
    { label: "50–79% (Mixed)", min: 50, max: 79, count: 0, wins: 0, netPnl: 0, winRate: 0 },
    { label: "80–100% (SMC Disciplined)", min: 80, max: 100, count: 0, wins: 0, netPnl: 0, winRate: 0 },
  ];
  for (const t of trades) {
    const score = t.ruleScore ?? 0;
    const b = buckets.find((x) => score >= x.min && score <= x.max) ?? buckets[1];
    b.count += 1;
    if (t.outcome === "WIN") b.wins += 1;
    b.netPnl += t.netPnl;
    b.winRate = (b.wins / b.count) * 100;
  }
  return buckets;
}

/**
 * Guardrail detector tuned for Quotex Binary + Forex SMC:
 * - Daily stop-loss lock (₹)
 * - Overtrading / max trades per day
 * - Deep Martingale (G2 / G3+) warning
 * - Rapid revenge re-entry within 5 min of a loss
 */
export function detectGuardrailAlerts(
  trades: Trade[],
  maxDailyLoss: number,
  maxTradesPerDay: number
): GuardrailAlert[] {
  const alerts: GuardrailAlert[] = [];
  const byDate = new Map<string, Trade[]>();

  for (const t of trades) {
    const arr = byDate.get(t.entryDate) ?? [];
    arr.push(t);
    byDate.set(t.entryDate, arr);
  }

  const today = getTodayIST();
  const sortedDates = Array.from(byDate.keys()).sort().reverse();

  for (const date of sortedDates.slice(0, 14)) {
    const dayTrades = (byDate.get(date) ?? []).sort((a, b) =>
      a.entryTime.localeCompare(b.entryTime)
    );
    const dayNet = dayTrades.reduce((acc, t) => acc + t.netPnl, 0);

    if (maxDailyLoss > 0 && dayNet <= -maxDailyLoss) {
      alerts.push({
        id: `loss-limit-${date}`,
        severity: "danger",
        title:
          date === today
            ? "DAILY LOSS LOCK TRIGGERED"
            : `Daily stop-loss breached (${date})`,
        detail: `Session net hit ₹${Math.round(dayNet).toLocaleString("en-IN")} vs your daily lock of ₹${maxDailyLoss.toLocaleString("en-IN")}. Close Quotex and reset mentally.`,
        date,
      });
    }

    if (maxTradesPerDay > 0 && dayTrades.length > maxTradesPerDay) {
      alerts.push({
        id: `overtrade-${date}`,
        severity: "warning",
        title: `Overtrading detected on ${date}`,
        detail: `Placed ${dayTrades.length} entries vs your limit of ${maxTradesPerDay} trades/day.`,
        date,
      });
    }

    for (const t of dayTrades) {
      if (t.martingaleStep === "G2" || t.martingaleStep === "G3+") {
        alerts.push({
          id: `gale-${t.id}`,
          severity: t.outcome === "LOSS" ? "danger" : "warning",
          title: `Deep Martingale (${t.martingaleStep}) on ${t.pair}`,
          detail: `Took ${t.martingaleStep} recovery stake (${t.stake ? `₹${t.stake.toLocaleString("en-IN")}` : ""}) on ${date}. Cap recovery at G1 to protect capital.`,
          date,
          tradeId: t.id,
        });
      }
    }

    for (let i = 1; i < dayTrades.length; i++) {
      const prev = dayTrades[i - 1];
      const cur = dayTrades[i];
      if (prev.outcome === "LOSS") {
        const [ph, pm] = (prev.entryTime || "00:00").split(":").map(Number);
        const [ch, cm] = (cur.entryTime || "00:00").split(":").map(Number);
        const gapMins = ch * 60 + cm - (ph * 60 + pm);
        if (gapMins >= 0 && gapMins <= 4 && cur.martingaleStep === "BASE") {
          alerts.push({
            id: `revenge-${cur.id}`,
            severity: "warning",
            title: `Rapid re-entry after loss (${cur.pair})`,
            detail: `Re-entered just ${gapMins}m after losing ${prev.pair} on ${date}. Wait for a fresh liquidity sweep.`,
            date,
            tradeId: cur.id,
          });
        }
      }
    }
  }

  return alerts.slice(0, 6);
}

export interface FYPnlSummary {
  fy: string;
  binaryNet: number;
  binaryStaked: number;
  binaryCount: number;
  otcNet: number;
  forexNet: number;
  forexCount: number;
  totalNet: number;
}

export function computeFYPnlSummary(trades: Trade[], fyFilter: string): FYPnlSummary {
  const target = trades.filter((t) => getIndianFY(t.entryDate) === fyFilter);
  let binaryNet = 0;
  let binaryStaked = 0;
  let binaryCount = 0;
  let otcNet = 0;
  let forexNet = 0;
  let forexCount = 0;

  for (const t of target) {
    if (t.mode === "BINARY") {
      binaryCount += 1;
      binaryNet += t.netPnl;
      binaryStaked += t.stake ?? 0;
      if (t.marketType === "BINARY_OTC") otcNet += t.netPnl;
    } else {
      forexCount += 1;
      forexNet += t.netPnl;
    }
  }

  return {
    fy: fyFilter,
    binaryNet,
    binaryStaked,
    binaryCount,
    otcNet,
    forexNet,
    forexCount,
    totalNet: binaryNet + forexNet,
  };
}

export function getAvailableFYs(trades: Trade[]): string[] {
  const set = new Set<string>();
  for (const t of trades) set.add(getIndianFY(t.entryDate));
  return Array.from(set).sort().reverse();
}

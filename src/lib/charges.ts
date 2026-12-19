import { BinaryOutcome, PlatformId, PlatformProfile } from "./types";

export const PLATFORM_PRESETS: Record<PlatformId, PlatformProfile> = {
  quotex: {
    id: "quotex",
    name: "Quotex",
    defaultPayoutPct: 85,
    category: "BINARY",
  },
  pocketoption: {
    id: "pocketoption",
    name: "Pocket Option",
    defaultPayoutPct: 86,
    category: "BINARY",
  },
  iqoption: {
    id: "iqoption",
    name: "IQ Option",
    defaultPayoutPct: 82,
    category: "BINARY",
  },
  exness: {
    id: "exness",
    name: "Exness (FX/SMC)",
    defaultPayoutPct: 0,
    category: "FOREX",
  },
  icmarkets: {
    id: "icmarkets",
    name: "IC Markets (FX)",
    defaultPayoutPct: 0,
    category: "FOREX",
  },
  xm: {
    id: "xm",
    name: "XM Global (FX)",
    defaultPayoutPct: 0,
    category: "FOREX",
  },
  custom: {
    id: "custom",
    name: "Custom Platform",
    defaultPayoutPct: 85,
    category: "BOTH",
  },
};

export const PLATFORM_LIST = Object.values(PLATFORM_PRESETS);

export const POPULAR_PAIRS = [
  "EUR/USD",
  "GBP/USD",
  "USD/JPY",
  "XAU/USD",
  "GBP/JPY",
  "AUD/USD",
  "EUR/JPY",
  "USD/CAD",
  "EUR/USD OTC",
  "GBP/USD OTC",
  "GBP/JPY OTC",
  "USD/INR OTC",
  "AUD/CAD OTC",
  "USD/BRL OTC",
  "BTC/USD OTC",
  "ETH/USD OTC",
];

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Quotex / Binary Option INR P&L math:
 * - WIN:    +stake * (payoutPct / 100)
 * - LOSS:   -stake
 * - REFUND: ₹0 (draw at entry price)
 */
export function calculateBinaryPnl(
  stake: number,
  payoutPct: number,
  outcome: BinaryOutcome
): number {
  const s = Math.max(0, Number(stake) || 0);
  const p = Math.max(0, Number(payoutPct) || 0);
  if (outcome === "WIN") return round2(s * (p / 100));
  if (outcome === "LOSS") return round2(-s);
  return 0;
}

/**
 * Minimum win rate required to break even at a given Binary Options payout %.
 * e.g. at 85% payout → 100 / (1 + 0.85) = 54.05%
 */
export function calculateBreakEvenWinRate(payoutPct: number): number {
  const p = Math.max(1, Number(payoutPct) || 85);
  return round2(100 / (1 + p / 100));
}

export interface CompoundingStepRow {
  step: number;
  startStake: number;
  profit: number;
  endBalance: number;
  cumProfit: number;
}

/**
 * Quotex compounding plan: reinvest stake + profit for N consecutive wins.
 */
export function buildCompoundingPlan(
  initialStake: number,
  payoutPct: number,
  steps: number
): CompoundingStepRow[] {
  const rows: CompoundingStepRow[] = [];
  let stake = Math.max(0, initialStake);
  let cum = 0;
  for (let i = 1; i <= Math.min(12, Math.max(1, steps)); i++) {
    const profit = round2(stake * (payoutPct / 100));
    const end = round2(stake + profit);
    cum = round2(cum + profit);
    rows.push({
      step: i,
      startStake: round2(stake),
      profit,
      endBalance: end,
      cumProfit: cum,
    });
    stake = end;
  }
  return rows;
}

export interface MartingaleStepRow {
  label: string;
  stake: number;
  cumRisk: number;
  winReturn: number;
  netOnWin: number;
}

/**
 * Martingale recovery schedule (Base, G1, G2, G3, G4).
 */
export function buildMartingalePlan(
  baseStake: number,
  payoutPct: number,
  multiplier: number,
  maxGaleSteps: number
): MartingaleStepRow[] {
  const rows: MartingaleStepRow[] = [];
  let stake = Math.max(0, baseStake);
  let cumRisk = 0;
  for (let i = 0; i <= Math.min(5, Math.max(1, maxGaleSteps)); i++) {
    cumRisk = round2(cumRisk + stake);
    const winReturn = round2(stake * (payoutPct / 100));
    const priorLoss = round2(cumRisk - stake);
    rows.push({
      label: i === 0 ? "Base" : `G${i}`,
      stake: round2(stake),
      cumRisk,
      winReturn,
      netOnWin: round2(winReturn - priorLoss),
    });
    stake = stake * Math.max(1.5, multiplier);
  }
  return rows;
}

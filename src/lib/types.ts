export type TradeMode = "BINARY" | "FOREX";

export type MarketType = "BINARY_LIVE" | "BINARY_OTC" | "FOREX" | "METALS" | "CRYPTO";

export type TradeDirection = "UP" | "DOWN" | "BUY" | "SELL";

export type BinaryOutcome = "WIN" | "LOSS" | "REFUND" | "HEDGE";

export type MartingaleStep = "BASE" | "G1" | "G2" | "G3+";

export type ExpiryDuration =
  | "5s"
  | "15s"
  | "30s"
  | "1m"
  | "2m"
  | "3m"
  | "5m"
  | "15m"
  | "30m"
  | "1h";

export type Timeframe = "15s" | "1m" | "3m" | "5m" | "15m" | "H1" | "H4" | "D1";

export type KillzoneSession =
  | "Asian (5:30–10:30 AM)"
  | "London (12:30–4:30 PM)"
  | "London/NY Overlap (5:30–9:30 PM)"
  | "New York (6:30–10:30 PM)"
  | "OTC / Off-Session";

export type SMCConcept =
  | "BOS"
  | "CHoCH"
  | "Order Block"
  | "FVG"
  | "IFVG"
  | "CFVG"
  | "Trap"
  | "Gap Sweep"
  | "Bag"
  | "Liquidity Sweep"
  | "Mitigation"
  | "Inducement"
  | "Supply/Demand"
  | "Breaker Block"
  | "S/R Rejection";

export type EmotionTag =
  | "Calm"
  | "Focused"
  | "Confident"
  | "FOMO"
  | "Revenge"
  | "Greedy"
  | "Hesitant"
  | "Anxious";

export type MistakeTag =
  | "None"
  | "Over-Martingale"
  | "Entered OTC Chop"
  | "No Liquidity Sweep"
  | "Early Entry"
  | "Traded Against HTF"
  | "Overtraded"
  | "Revenge Entry"
  | "Ignored News";

export type PlatformId =
  | "quotex"
  | "pocketoption"
  | "iqoption"
  | "exness"
  | "icmarkets"
  | "xm"
  | "custom";

export interface PlatformProfile {
  id: PlatformId;
  name: string;
  defaultPayoutPct: number;
  category: "BINARY" | "FOREX" | "BOTH";
}

export interface Trade {
  id: string;
  userId: string;
  accountId: string;
  platformId: PlatformId;
  mode: TradeMode; // BINARY (Quotex-style) or FOREX (SMC spot/CFD)
  marketType: MarketType;
  pair: string; // e.g. EUR/USD, EUR/USD OTC, XAU/USD, GBP/JPY
  direction: TradeDirection; // UP/DOWN for Binary, BUY/SELL for Forex
  entryDate: string; // YYYY-MM-DD (IST)
  entryTime: string; // HH:MM (IST)
  timeframe: Timeframe;
  killzone: KillzoneSession;
  htfBias: "Bullish" | "Bearish" | "Ranging";

  // Binary Options (Quotex) fields
  stake?: number; // ₹ amount risked
  payoutPct?: number; // e.g. 85 = 85%
  expiry?: ExpiryDuration;
  outcome: BinaryOutcome;
  martingaleStep: MartingaleStep;

  // Forex / SMC fields (optional when mode === "FOREX")
  lotSize?: number;
  entryPrice?: number;
  exitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  rMultiple?: number;
  commission?: number; // ₹

  // Common P&L (strictly INR ₹)
  grossPnl: number;
  netPnl: number;

  // SMC & Journal metadata
  setupId?: string;
  setupName?: string;
  smcConcepts: SMCConcept[];
  emotions: EmotionTag[];
  mistakes: MistakeTag[];
  followedRuleIds: string[];
  ruleScore: number; // 0-100
  notes: string;
  beforeScreenshot?: string;
  afterScreenshot?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TradingRule {
  id: string;
  title: string;
  category: "SMC" | "Risk" | "Martingale" | "Psychology";
  active: boolean;
}

export interface PlaybookSetup {
  id: string;
  name: string;
  marketType: MarketType | "ALL";
  timeframe: string;
  description: string;
  entryCriteria: string[];
  exitCriteria: string[];
  invalidations: string;
  createdAt: string;
}

export interface DailyJournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  primaryKillzone: KillzoneSession;
  dxyBias: "Bullish" | "Bearish" | "Ranging";
  goldBias: "Bullish" | "Bearish" | "Ranging";
  keyLevels: string; // Key OB / FVG / Liquidity zones
  watchlist: string;
  preMarketPlan: string;
  otcAvoided: boolean;
  mentalState: number; // 1-5
  sleptWell: boolean;
  followedPlan: boolean;
  eodReflection: string;
  lessonsLearned: string;
  updatedAt: string;
}

export interface TradingAccount {
  id: string;
  name: string;
  platformId: PlatformId;
  type: "QUOTEX_LIVE" | "QUOTEX_DEMO" | "FOREX_SMC";
  initialCapital: number; // ₹
  baseStake: number; // ₹ (for Quotex)
  maxDailyLoss: number; // ₹
  maxTradesPerDay: number;
  riskPerTradePct: number;
  isDefault?: boolean;
}

export interface CapitalTransaction {
  id: string;
  accountId: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: number; // ₹
  date: string;
  note: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  authProvider: "google" | "email";
  defaultPlatformId: PlatformId;
  startingCapital: number;
  baseStake: number;
  maxDailyLoss: number;
  maxTradesPerDay: number;
  riskPerTradePct: number;
  createdAt: string;
}

export interface GuardrailAlert {
  id: string;
  severity: "danger" | "warning" | "info";
  title: string;
  detail: string;
  date: string;
  tradeId?: string;
}

export interface DashboardMetrics {
  totalTrades: number;
  binaryTrades: number;
  forexTrades: number;
  winningTrades: number;
  losingTrades: number;
  refundTrades: number;
  grossPnl: number;
  totalCommission: number;
  netPnl: number;
  totalVolumeStaked: number;
  avgPayoutPct: number;
  breakEvenWinRate: number; // 100 / (1 + payoutPct/100)
  winRate: number;
  profitFactor: number;
  expectancy: number;
  avgWin: number;
  avgLoss: number;
  avgRR: number;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  currentStreak: { type: "WIN" | "LOSS" | "NONE"; count: number };
  bestStreak: number;
  worstStreak: number;
  avgRuleScore: number;
}

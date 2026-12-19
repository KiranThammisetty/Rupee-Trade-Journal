// Auto-imported from DeltaTrade backup: deltatrade_backup_2026-12-19.json
// Source: 56 real trades (46W / 10L), Net P&L: ₹6,406, 53 chart screenshots saved in public/imported-screenshots/
import { DailyJournalEntry, PlaybookSetup, Trade } from "./types";

export const DELTATRADE_IMPORT_META = {
  sourceFile: "deltatrade_backup_2026-12-19.json",
  exportedAt: "2026-12-19T06:07:19.257Z",
  tradeCount: 56,
  wins: 46,
  losses: 10,
  netPnl: 6406,
  screenshotsCount: 53,
  avgWinPayoutPct: 82,
};

export const DELTATRADE_PLAYBOOKS: PlaybookSetup[] = [
  {
    "id": "pb-dt-ifvg",
    "name": "IFVG",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Inverse Fair Value Gap flip entry imported from DeltaTrade backup (your most frequent setup).",
    "entryCriteria": [
      "Wait for FVG invalidation (IFVG)",
      "Confirm displacement candle",
      "Enter on retest"
    ],
    "exitCriteria": [
      "1m–2m fixed expiry on Quotex"
    ],
    "invalidations": "Choppy range or opposing HTF liquidity pool.",
    "createdAt": "2026-10-03T16:48:00+05:30"
  },
  {
    "id": "pb-dt-gap-sweep",
    "name": "Gap Sweep",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Candle gap liquidity sweep reversal setup imported from DeltaTrade backup.",
    "entryCriteria": [
      "Identify opening/micro gap",
      "Wait for sweep + rejection wick",
      "Enter reversal direction"
    ],
    "exitCriteria": [
      "1m fixed expiry"
    ],
    "invalidations": "Runaway momentum breaking clean through gap.",
    "createdAt": "2026-10-05T16:00:00+05:30"
  },
  {
    "id": "pb-dt-trap-ifvg",
    "name": "Trap + IFVG",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Retail trap confirmation paired with Inverse FVG flip.",
    "entryCriteria": [
      "Spot trapped breakout traders",
      "IFVG forms in true direction",
      "Enter on mitigation"
    ],
    "exitCriteria": [
      "1m–2m expiry"
    ],
    "invalidations": "Do not chase if candle already extended.",
    "createdAt": "2026-10-10T16:00:00+05:30"
  },
  {
    "id": "pb-dt-trap-fvg-ifvg",
    "name": "Trap + FVG + IFVG",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Triple confluence setup combining Trap, FVG, and IFVG.",
    "entryCriteria": [
      "Trap candle clears weak high/low",
      "FVG + IFVG align cleanly",
      "Trade with HTF trend"
    ],
    "exitCriteria": [
      "1m–3m expiry"
    ],
    "invalidations": "Skip if opposing target liquidity already swept.",
    "createdAt": "2026-11-01T16:00:00+05:30"
  },
  {
    "id": "pb-dt-bag-cfvg",
    "name": "Bag / CFVG",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Bag & Continuation FVG setups imported from your December 2026 trades.",
    "entryCriteria": [
      "Wait for Bag / CFVG zone tap",
      "Confirm clean momentum candle"
    ],
    "exitCriteria": [
      "1m fixed expiry"
    ],
    "invalidations": "Avoid entering opposite to clear HTF trend.",
    "createdAt": "2026-12-01T16:00:00+05:30"
  },
  {
    "id": "pb-dt-liq-fvg-trap",
    "name": "Liquidity Sweep + FVG + Trap",
    "marketType": "BINARY_LIVE",
    "timeframe": "1m",
    "description": "Full A+ Smart Money confluence setup from your backup.",
    "entryCriteria": [
      "Liquidity sweep completed",
      "Trap + clean FVG formation",
      "Enter at FVG edge"
    ],
    "exitCriteria": [
      "1m–2m expiry"
    ],
    "invalidations": "Late entry after impulse move completes.",
    "createdAt": "2026-10-03T16:48:00+05:30"
  }
];

export const DELTATRADE_DAILY_TARGETS: Record<string, number> = {
  "2026-07-06": 0,
  "2026-10-26": 0,
  "2026-10-04": 0,
  "2026-11-16": 0,
  "2026-11-03": 0,
  "2026-11-19": 0,
  "2026-11-22": 0,
  "2026-12-01": 0,
  "2026-12-03": 0,
  "2026-12-04": 0,
  "2026-12-07": 0,
  "2026-12-08": 0,
  "2026-12-09": 300,
  "2026-12-10": 300,
  "2026-12-02": 0,
  "2026-12-11": 0,
  "2026-12-14": 300,
  "2026-12-15": 300,
  "2026-12-18": 400,
  "2026-12-17": 300,
  "2026-12-16": 300
};

const RAW_TRADES: Trade[] = [
  {
    "id": "dt-1",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/ARS",
    "direction": "UP",
    "entryDate": "2026-10-03",
    "entryTime": "16:48",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 1000,
    "payoutPct": 94,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 940,
    "netPnl": 940,
    "setupId": "pb-dt-liq-fvg-trap",
    "setupName": "Liquidity Sweep + FVG + Trap",
    "smcConcepts": [
      "FVG",
      "Trap",
      "Liquidity Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Liquidity sweep + FVG + TRAP",
    "beforeScreenshot": "/imported-screenshots/dt-1.jpg",
    "createdAt": "2026-10-03T16:48:00+05:30",
    "updatedAt": "2026-10-03T16:48:00+05:30"
  },
  {
    "id": "dt-2",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/ARS",
    "direction": "UP",
    "entryDate": "2026-10-03",
    "entryTime": "17:05",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 1000,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -1000,
    "netPnl": -1000,
    "smcConcepts": [],
    "emotions": [
      "FOMO"
    ],
    "mistakes": [
      "No Liquidity Sweep"
    ],
    "followedRuleIds": [],
    "ruleScore": 29,
    "notes": "Strategy: Random",
    "createdAt": "2026-10-03T17:05:00+05:30",
    "updatedAt": "2026-10-03T17:05:00+05:30"
  },
  {
    "id": "dt-3",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/PHP",
    "direction": "UP",
    "entryDate": "2026-10-04",
    "entryTime": "10:38",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 81,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 162,
    "netPnl": 162,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap+Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-3.jpg",
    "createdAt": "2026-10-04T10:38:00+05:30",
    "updatedAt": "2026-10-04T10:38:00+05:30"
  },
  {
    "id": "dt-4",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_OTC",
    "pair": "EUR/NZD OTC",
    "direction": "UP",
    "entryDate": "2026-10-26",
    "entryTime": "16:47",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 93,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 93,
    "netPnl": 93,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: IFVG",
    "beforeScreenshot": "/imported-screenshots/dt-4.jpg",
    "createdAt": "2026-10-26T16:47:00+05:30",
    "updatedAt": "2026-10-26T16:47:00+05:30"
  },
  {
    "id": "dt-5",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "CAD/JPY",
    "direction": "UP",
    "entryDate": "2026-10-27",
    "entryTime": "16:25",
    "timeframe": "1m",
    "killzone": "London (12:30–4:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 85,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 85,
    "netPnl": 85,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap sweep",
    "beforeScreenshot": "/imported-screenshots/dt-5.jpg",
    "createdAt": "2026-10-27T16:25:00+05:30",
    "updatedAt": "2026-10-27T16:25:00+05:30"
  },
  {
    "id": "dt-6",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-10-30",
    "entryTime": "20:13",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 83,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 83,
    "netPnl": 83,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "Trap",
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Bag",
    "beforeScreenshot": "/imported-screenshots/dt-6.jpg",
    "createdAt": "2026-10-30T20:13:00+05:30",
    "updatedAt": "2026-10-30T20:13:00+05:30"
  },
  {
    "id": "dt-7",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-10-30",
    "entryTime": "20:14",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 93,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 93,
    "netPnl": 93,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap sweep",
    "beforeScreenshot": "/imported-screenshots/dt-7.jpg",
    "createdAt": "2026-10-30T20:14:00+05:30",
    "updatedAt": "2026-10-30T20:14:00+05:30"
  },
  {
    "id": "dt-8",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-10-30",
    "entryTime": "20:16",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 93,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 93,
    "netPnl": 93,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: IFVG + Trap",
    "beforeScreenshot": "/imported-screenshots/dt-8.jpg",
    "createdAt": "2026-10-30T20:16:00+05:30",
    "updatedAt": "2026-10-30T20:16:00+05:30"
  },
  {
    "id": "dt-9",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/NZD",
    "direction": "UP",
    "entryDate": "2026-10-31",
    "entryTime": "19:24",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 91,
    "netPnl": 91,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "FVG",
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Fvg + Bag",
    "beforeScreenshot": "/imported-screenshots/dt-9.jpg",
    "createdAt": "2026-10-31T19:24:00+05:30",
    "updatedAt": "2026-10-31T19:24:00+05:30"
  },
  {
    "id": "dt-10",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "CHF/JPY",
    "direction": "UP",
    "entryDate": "2026-10-31",
    "entryTime": "19:26",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 92,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 92,
    "netPnl": 92,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-10.jpg",
    "createdAt": "2026-10-31T19:26:00+05:30",
    "updatedAt": "2026-10-31T19:26:00+05:30"
  },
  {
    "id": "dt-11",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/NZD",
    "direction": "UP",
    "entryDate": "2026-10-31",
    "entryTime": "19:27",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -200,
    "netPnl": -200,
    "smcConcepts": [],
    "emotions": [
      "FOMO"
    ],
    "mistakes": [
      "No Liquidity Sweep"
    ],
    "followedRuleIds": [],
    "ruleScore": 29,
    "notes": "Strategy: no",
    "createdAt": "2026-10-31T19:27:00+05:30",
    "updatedAt": "2026-10-31T19:27:00+05:30"
  },
  {
    "id": "dt-12",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/GBP",
    "direction": "UP",
    "entryDate": "2026-10-31",
    "entryTime": "19:28",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 300,
    "payoutPct": 89,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 267,
    "netPnl": 267,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-12.jpg",
    "createdAt": "2026-10-31T19:28:00+05:30",
    "updatedAt": "2026-10-31T19:28:00+05:30"
  },
  {
    "id": "dt-13",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "CHF/JPY",
    "direction": "UP",
    "entryDate": "2026-10-31",
    "entryTime": "19:30",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -100,
    "netPnl": -100,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Gap sweep",
    "beforeScreenshot": "/imported-screenshots/dt-13.jpg",
    "createdAt": "2026-10-31T19:30:00+05:30",
    "updatedAt": "2026-10-31T19:30:00+05:30"
  },
  {
    "id": "dt-14",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "AUD/JPY",
    "direction": "UP",
    "entryDate": "2026-11-03",
    "entryTime": "21:09",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 180,
    "netPnl": 180,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: IFVG",
    "beforeScreenshot": "/imported-screenshots/dt-14.jpg",
    "createdAt": "2026-11-03T21:09:00+05:30",
    "updatedAt": "2026-11-03T21:09:00+05:30"
  },
  {
    "id": "dt-15",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-11-03",
    "entryTime": "22:51",
    "timeframe": "1m",
    "killzone": "New York (6:30–10:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 89,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 89,
    "netPnl": 89,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-15.jpg",
    "createdAt": "2026-11-03T22:51:00+05:30",
    "updatedAt": "2026-11-03T22:51:00+05:30"
  },
  {
    "id": "dt-16",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-11-16",
    "entryTime": "19:20",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 1000,
    "payoutPct": 85,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 850,
    "netPnl": 850,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Fvg + Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-16.jpg",
    "createdAt": "2026-11-16T19:20:00+05:30",
    "updatedAt": "2026-11-16T19:20:00+05:30"
  },
  {
    "id": "dt-17",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-11-16",
    "entryTime": "19:23",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 1000,
    "payoutPct": 95,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 950,
    "netPnl": 950,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-17.jpg",
    "createdAt": "2026-11-16T19:23:00+05:30",
    "updatedAt": "2026-11-16T19:23:00+05:30"
  },
  {
    "id": "dt-18",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-11-16",
    "entryTime": "19:52",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 83,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 83,
    "netPnl": 83,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-18.jpg",
    "createdAt": "2026-11-16T19:52:00+05:30",
    "updatedAt": "2026-11-16T19:52:00+05:30"
  },
  {
    "id": "dt-19",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "CAD/JPY",
    "direction": "UP",
    "entryDate": "2026-11-19",
    "entryTime": "17:45",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 2000,
    "payoutPct": 89,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 1780,
    "netPnl": 1780,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg+ trap",
    "beforeScreenshot": "/imported-screenshots/dt-19.jpg",
    "createdAt": "2026-11-19T17:45:00+05:30",
    "updatedAt": "2026-11-19T17:45:00+05:30"
  },
  {
    "id": "dt-20",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/CHF",
    "direction": "UP",
    "entryDate": "2026-11-19",
    "entryTime": "17:47",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 75,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 75,
    "netPnl": 75,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: trap",
    "beforeScreenshot": "/imported-screenshots/dt-20.jpg",
    "createdAt": "2026-11-19T17:47:00+05:30",
    "updatedAt": "2026-11-19T17:47:00+05:30"
  },
  {
    "id": "dt-21",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "AUD/USD",
    "direction": "UP",
    "entryDate": "2026-11-19",
    "entryTime": "17:48",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 70,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 70,
    "netPnl": 70,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-21.jpg",
    "createdAt": "2026-11-19T17:48:00+05:30",
    "updatedAt": "2026-11-19T17:48:00+05:30"
  },
  {
    "id": "dt-22",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_OTC",
    "pair": "AUD/CHF OTC",
    "direction": "UP",
    "entryDate": "2026-11-22",
    "entryTime": "11:42",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -100,
    "netPnl": -100,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Gap Sweep",
    "createdAt": "2026-11-22T11:42:00+05:30",
    "updatedAt": "2026-11-22T11:42:00+05:30"
  },
  {
    "id": "dt-23",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_OTC",
    "pair": "CHF/JPY OTC",
    "direction": "UP",
    "entryDate": "2026-11-22",
    "entryTime": "11:43",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 300,
    "payoutPct": 80,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 240,
    "netPnl": 240,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-23.jpg",
    "createdAt": "2026-11-22T11:43:00+05:30",
    "updatedAt": "2026-11-22T11:43:00+05:30"
  },
  {
    "id": "dt-24",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-01",
    "entryTime": "20:52",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 90,
    "netPnl": 90,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap · Strong Up trend with Trap + IFVG",
    "beforeScreenshot": "/imported-screenshots/dt-24.jpg",
    "createdAt": "2026-12-01T20:52:00+05:30",
    "updatedAt": "2026-12-01T20:52:00+05:30"
  },
  {
    "id": "dt-25",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-02",
    "entryTime": "18:49",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 83,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 83,
    "netPnl": 83,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: BAG",
    "beforeScreenshot": "/imported-screenshots/dt-25.jpg",
    "createdAt": "2026-12-02T18:49:00+05:30",
    "updatedAt": "2026-12-02T18:49:00+05:30"
  },
  {
    "id": "dt-26",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-03",
    "entryTime": "18:20",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 91,
    "netPnl": 91,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: IFVG+ TRAP",
    "beforeScreenshot": "/imported-screenshots/dt-26.jpg",
    "createdAt": "2026-12-03T18:20:00+05:30",
    "updatedAt": "2026-12-03T18:20:00+05:30"
  },
  {
    "id": "dt-27",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "GBP/CAD",
    "direction": "UP",
    "entryDate": "2026-12-03",
    "entryTime": "18:43",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 70,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 70,
    "netPnl": 70,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Trap",
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap+ GapSweep",
    "beforeScreenshot": "/imported-screenshots/dt-27.jpg",
    "createdAt": "2026-12-03T18:43:00+05:30",
    "updatedAt": "2026-12-03T18:43:00+05:30"
  },
  {
    "id": "dt-28",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-03",
    "entryTime": "23:07",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 88,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 88,
    "netPnl": 88,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-28.jpg",
    "createdAt": "2026-12-03T23:07:00+05:30",
    "updatedAt": "2026-12-03T23:07:00+05:30"
  },
  {
    "id": "dt-29",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-04",
    "entryTime": "14:49",
    "timeframe": "1m",
    "killzone": "London (12:30–4:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 75,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 75,
    "netPnl": 75,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap + Gap",
    "beforeScreenshot": "/imported-screenshots/dt-29.jpg",
    "createdAt": "2026-12-04T14:49:00+05:30",
    "updatedAt": "2026-12-04T14:49:00+05:30"
  },
  {
    "id": "dt-30",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-04",
    "entryTime": "14:55",
    "timeframe": "1m",
    "killzone": "London (12:30–4:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -100,
    "netPnl": -100,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "Early Entry"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 57,
    "notes": "Strategy: Trap+Fvg+Ifvg · Already small target has sweep i didn't see that. And i too up trade when i loss that",
    "beforeScreenshot": "/imported-screenshots/dt-30.jpg",
    "createdAt": "2026-12-04T14:55:00+05:30",
    "updatedAt": "2026-12-04T14:55:00+05:30"
  },
  {
    "id": "dt-31",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-04",
    "entryTime": "14:58",
    "timeframe": "1m",
    "killzone": "London (12:30–4:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 90,
    "netPnl": 90,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap+Fvg+Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-31.jpg",
    "createdAt": "2026-12-04T14:58:00+05:30",
    "updatedAt": "2026-12-04T14:58:00+05:30"
  },
  {
    "id": "dt-32",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-07",
    "entryTime": "18:50",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -200,
    "netPnl": -200,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Trap + Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-32.jpg",
    "createdAt": "2026-12-07T18:50:00+05:30",
    "updatedAt": "2026-12-07T18:50:00+05:30"
  },
  {
    "id": "dt-33",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-07",
    "entryTime": "18:53",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 92,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 92,
    "netPnl": 92,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg · sell in the 30 the sec and i won",
    "beforeScreenshot": "/imported-screenshots/dt-33.jpg",
    "createdAt": "2026-12-07T18:53:00+05:30",
    "updatedAt": "2026-12-07T18:53:00+05:30"
  },
  {
    "id": "dt-34",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-07",
    "entryTime": "19:26",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 91,
    "netPnl": 91,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-34.jpg",
    "createdAt": "2026-12-07T19:26:00+05:30",
    "updatedAt": "2026-12-07T19:26:00+05:30"
  },
  {
    "id": "dt-35",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-08",
    "entryTime": "17:24",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 85,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 85,
    "netPnl": 85,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "CFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Cfvg",
    "beforeScreenshot": "/imported-screenshots/dt-35.jpg",
    "createdAt": "2026-12-08T17:24:00+05:30",
    "updatedAt": "2026-12-08T17:24:00+05:30"
  },
  {
    "id": "dt-36",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "GBP/AUD",
    "direction": "UP",
    "entryDate": "2026-12-08",
    "entryTime": "17:38",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 81,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 81,
    "netPnl": 81,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap + Gap",
    "beforeScreenshot": "/imported-screenshots/dt-36.jpg",
    "createdAt": "2026-12-08T17:38:00+05:30",
    "updatedAt": "2026-12-08T17:38:00+05:30"
  },
  {
    "id": "dt-37",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "GBP/AUD",
    "direction": "UP",
    "entryDate": "2026-12-08",
    "entryTime": "18:03",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 800,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -800,
    "netPnl": -800,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "Traded Against HTF"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 57,
    "notes": "Strategy: Ifvg + Fvg · i took market opposite . actually that is a up trend then i took down and i loss",
    "beforeScreenshot": "/imported-screenshots/dt-37.jpg",
    "createdAt": "2026-12-08T18:03:00+05:30",
    "updatedAt": "2026-12-08T18:03:00+05:30"
  },
  {
    "id": "dt-38",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "GBP/AUD",
    "direction": "UP",
    "entryDate": "2026-12-09",
    "entryTime": "17:24",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 500,
    "payoutPct": 68,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 340,
    "netPnl": 340,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-38.jpg",
    "createdAt": "2026-12-09T17:24:00+05:30",
    "updatedAt": "2026-12-09T17:24:00+05:30"
  },
  {
    "id": "dt-39",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-09",
    "entryTime": "17:41",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": -100,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": -100,
    "netPnl": -100,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-39.jpg",
    "createdAt": "2026-12-09T17:41:00+05:30",
    "updatedAt": "2026-12-09T17:41:00+05:30"
  },
  {
    "id": "dt-40",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-09",
    "entryTime": "18:01",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 300,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 270,
    "netPnl": 270,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-40.jpg",
    "createdAt": "2026-12-09T18:01:00+05:30",
    "updatedAt": "2026-12-09T18:01:00+05:30"
  },
  {
    "id": "dt-41",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-09",
    "entryTime": "18:26",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 87,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 174,
    "netPnl": 174,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg · That Green long candle",
    "beforeScreenshot": "/imported-screenshots/dt-41.jpg",
    "createdAt": "2026-12-09T18:26:00+05:30",
    "updatedAt": "2026-12-09T18:26:00+05:30"
  },
  {
    "id": "dt-42",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-10",
    "entryTime": "21:15",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 90,
    "netPnl": 90,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: St + Trap + Fvg + Ifvvg",
    "beforeScreenshot": "/imported-screenshots/dt-42.jpg",
    "createdAt": "2026-12-10T21:15:00+05:30",
    "updatedAt": "2026-12-10T21:15:00+05:30"
  },
  {
    "id": "dt-43",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-10",
    "entryTime": "21:25",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 90,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 90,
    "netPnl": 90,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-43.jpg",
    "createdAt": "2026-12-10T21:25:00+05:30",
    "updatedAt": "2026-12-10T21:25:00+05:30"
  },
  {
    "id": "dt-44",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "USD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-10",
    "entryTime": "21:48",
    "timeframe": "1m",
    "killzone": "New York (6:30–10:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 91,
    "netPnl": 91,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Fvg + Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-44.jpg",
    "createdAt": "2026-12-10T21:48:00+05:30",
    "updatedAt": "2026-12-10T21:48:00+05:30"
  },
  {
    "id": "dt-45",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "GBP/USD",
    "direction": "UP",
    "entryDate": "2026-12-11",
    "entryTime": "17:09",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 80,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 80,
    "netPnl": 80,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-45.jpg",
    "createdAt": "2026-12-11T17:09:00+05:30",
    "updatedAt": "2026-12-11T17:09:00+05:30"
  },
  {
    "id": "dt-46",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-11",
    "entryTime": "17:11",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 92,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 92,
    "netPnl": 92,
    "setupId": "pb-dt-gap-sweep",
    "setupName": "Gap Sweep",
    "smcConcepts": [
      "Gap Sweep"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Gap Sweep",
    "beforeScreenshot": "/imported-screenshots/dt-46.jpg",
    "createdAt": "2026-12-11T17:11:00+05:30",
    "updatedAt": "2026-12-11T17:11:00+05:30"
  },
  {
    "id": "dt-47",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/GBP",
    "direction": "UP",
    "entryDate": "2026-12-14",
    "entryTime": "17:51",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 86,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 86,
    "netPnl": 86,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-47.jpg",
    "createdAt": "2026-12-14T17:51:00+05:30",
    "updatedAt": "2026-12-14T17:51:00+05:30"
  },
  {
    "id": "dt-48",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "CAD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-14",
    "entryTime": "18:00",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 301,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -300,
    "netPnl": -300,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "CFVG",
      "Trap"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Trap + Cfvg",
    "beforeScreenshot": "/imported-screenshots/dt-48.jpg",
    "createdAt": "2026-12-14T18:00:00+05:30",
    "updatedAt": "2026-12-14T18:00:00+05:30"
  },
  {
    "id": "dt-49",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-14",
    "entryTime": "18:05",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 500,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 455,
    "netPnl": 455,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "CFVG",
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: St + Bag + Cfvg",
    "beforeScreenshot": "/imported-screenshots/dt-49.jpg",
    "createdAt": "2026-12-14T18:05:00+05:30",
    "updatedAt": "2026-12-14T18:05:00+05:30"
  },
  {
    "id": "dt-50",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-14",
    "entryTime": "18:16",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 91,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 91,
    "netPnl": 91,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-50.jpg",
    "createdAt": "2026-12-14T18:16:00+05:30",
    "updatedAt": "2026-12-14T18:16:00+05:30"
  },
  {
    "id": "dt-51",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-14",
    "entryTime": "18:31",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 89,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 178,
    "netPnl": 178,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "CFVG",
      "Trap",
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Bag + Cfvg",
    "beforeScreenshot": "/imported-screenshots/dt-51.jpg",
    "createdAt": "2026-12-14T18:31:00+05:30",
    "updatedAt": "2026-12-14T18:31:00+05:30"
  },
  {
    "id": "dt-52",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "AUD/JPY",
    "direction": "UP",
    "entryDate": "2026-12-15",
    "entryTime": "16:37",
    "timeframe": "1m",
    "killzone": "OTC / Off-Session",
    "htfBias": "Bullish",
    "stake": 301,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -300,
    "netPnl": -300,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Trap + Ifvg + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-52.jpg",
    "createdAt": "2026-12-15T16:37:00+05:30",
    "updatedAt": "2026-12-15T16:37:00+05:30"
  },
  {
    "id": "dt-53",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/JPY",
    "direction": "UP",
    "entryDate": "2026-12-16",
    "entryTime": "19:03",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 200,
    "payoutPct": 93,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 186,
    "netPnl": 186,
    "setupId": "pb-dt-ifvg",
    "setupName": "IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Ifvg + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-53.jpg",
    "createdAt": "2026-12-16T19:03:00+05:30",
    "updatedAt": "2026-12-16T19:03:00+05:30"
  },
  {
    "id": "dt-54",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "AUD/USD",
    "direction": "UP",
    "entryDate": "2026-12-17",
    "entryTime": "19:35",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 201,
    "payoutPct": 82,
    "expiry": "1m",
    "outcome": "LOSS",
    "martingaleStep": "BASE",
    "grossPnl": -200,
    "netPnl": -200,
    "setupId": "pb-dt-trap-ifvg",
    "setupName": "Trap + IFVG",
    "smcConcepts": [
      "IFVG",
      "Trap"
    ],
    "emotions": [
      "Calm"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 86,
    "notes": "Strategy: Trap + Ifvg",
    "beforeScreenshot": "/imported-screenshots/dt-54.jpg",
    "createdAt": "2026-12-17T19:35:00+05:30",
    "updatedAt": "2026-12-17T19:35:00+05:30"
  },
  {
    "id": "dt-55",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "EUR/USD",
    "direction": "UP",
    "entryDate": "2026-12-18",
    "entryTime": "19:06",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 300,
    "payoutPct": 85,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 255,
    "netPnl": 255,
    "setupId": "pb-dt-trap-fvg-ifvg",
    "setupName": "Trap + FVG + IFVG",
    "smcConcepts": [
      "IFVG",
      "FVG",
      "Trap"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Trap + Ifvg + Fvg",
    "beforeScreenshot": "/imported-screenshots/dt-55.jpg",
    "createdAt": "2026-12-18T19:06:00+05:30",
    "updatedAt": "2026-12-18T19:06:00+05:30"
  },
  {
    "id": "dt-56",
    "userId": "__USER__",
    "accountId": "acc-quotex",
    "platformId": "quotex",
    "mode": "BINARY",
    "marketType": "BINARY_LIVE",
    "pair": "AUD/CAD",
    "direction": "UP",
    "entryDate": "2026-12-18",
    "entryTime": "19:42",
    "timeframe": "1m",
    "killzone": "London/NY Overlap (5:30–9:30 PM)",
    "htfBias": "Bullish",
    "stake": 100,
    "payoutPct": 76,
    "expiry": "1m",
    "outcome": "WIN",
    "martingaleStep": "BASE",
    "grossPnl": 76,
    "netPnl": 76,
    "setupId": "pb-dt-bag-cfvg",
    "setupName": "Bag / CFVG",
    "smcConcepts": [
      "Bag"
    ],
    "emotions": [
      "Calm",
      "Focused"
    ],
    "mistakes": [
      "None"
    ],
    "followedRuleIds": [
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7"
    ],
    "ruleScore": 100,
    "notes": "Strategy: Bag",
    "beforeScreenshot": "/imported-screenshots/dt-56.jpg",
    "createdAt": "2026-12-18T19:42:00+05:30",
    "updatedAt": "2026-12-18T19:42:00+05:30"
  }
];

export function getImportedDeltaTradeTrades(userId: string): Trade[] {
  return RAW_TRADES.map((t) => ({ ...t, userId }));
}

export function getImportedDeltaTradeJournalEntries(): DailyJournalEntry[] {
  return [
  {
    "id": "j-dt-2026-12-18",
    "date": "2026-12-18",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹400. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  },
  {
    "id": "j-dt-2026-12-17",
    "date": "2026-12-17",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹300. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  },
  {
    "id": "j-dt-2026-12-16",
    "date": "2026-12-16",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹300. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  },
  {
    "id": "j-dt-2026-12-15",
    "date": "2026-12-15",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹300. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  },
  {
    "id": "j-dt-2026-12-14",
    "date": "2026-12-14",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹300. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  },
  {
    "id": "j-dt-2026-12-10",
    "date": "2026-12-10",
    "primaryKillzone": "London/NY Overlap (5:30–9:30 PM)",
    "dxyBias": "Ranging",
    "goldBias": "Ranging",
    "keyLevels": "Imported from DeltaTrade backup",
    "watchlist": "EUR/USD, GBP/USD, AUD/CAD, CHF/JPY, USD/JPY",
    "preMarketPlan": "Imported daily target: ₹300. Trade only clean IFVG, Gap Sweep, Trap & Bag setups.",
    "otcAvoided": true,
    "mentalState": 4,
    "sleptWell": true,
    "followedPlan": true,
    "eodReflection": "Imported from deltatrade_backup_2026-12-19.json",
    "lessonsLearned": "",
    "updatedAt": "2026-12-19T06:07:19.257Z"
  }
];
}

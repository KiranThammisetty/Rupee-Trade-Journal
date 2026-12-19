import {
  BinaryOutcome,
  MarketType,
  PlatformId,
  Trade,
  TradeDirection,
  TradeMode,
} from "./types";
import { calculateBinaryPnl } from "./charges";
import { detectKillzoneFromIST } from "./format";

export interface CSVColumnMap {
  pair: string;
  direction: string;
  stake: string;
  payoutPct?: string;
  outcome?: string;
  netPnl?: string;
  entryDate: string;
  entryTime?: string;
  expiry?: string;
  notes?: string;
}

export const PLATFORM_CSV_PRESETS: Record<
  string,
  { label: string; map: Partial<CSVColumnMap> }
> = {
  quotex: {
    label: "Quotex Trade Export / Generic",
    map: {
      pair: "pair",
      direction: "direction",
      stake: "stake",
      payoutPct: "payout_pct",
      outcome: "outcome",
      netPnl: "net_pnl",
      entryDate: "date",
      entryTime: "time",
      expiry: "expiry",
      notes: "notes",
    },
  },
  pocketoption: {
    label: "Pocket Option CSV",
    map: {
      pair: "Asset",
      direction: "Direction",
      stake: "Trade amount",
      payoutPct: "Payout",
      netPnl: "Profit",
      entryDate: "Open time",
    },
  },
  mt4_mt5: {
    label: "MT4 / MT5 Forex Export",
    map: {
      pair: "Symbol",
      direction: "Type",
      stake: "Volume",
      netPnl: "Profit",
      entryDate: "Time",
    },
  },
};

export function parseCSVText(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { headers: [], rows: [] };

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cols = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
  return { headers, rows };
}

function normalizeDate(raw: string): string {
  const trimmed = raw.trim().split(" ")[0].split("T")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parts = trimmed.split(/[\/\-]/);
  if (parts.length === 3 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function inferMarketType(pair: string, mode: TradeMode): MarketType {
  const u = pair.toUpperCase();
  if (u.includes("XAU") || u.includes("XAG") || u.includes("GOLD")) return "METALS";
  if (u.includes("BTC") || u.includes("ETH") || u.includes("CRYPTO")) return "CRYPTO";
  if (mode === "FOREX") return "FOREX";
  return u.includes("OTC") ? "BINARY_OTC" : "BINARY_LIVE";
}

export function buildTradesFromCSV(params: {
  rows: Record<string, string>[];
  map: CSVColumnMap;
  userId: string;
  accountId: string;
  platformId: PlatformId;
  mode: TradeMode;
  existingTrades: Trade[];
}): { trades: Trade[]; duplicateCount: number; skippedCount: number } {
  const { rows, map, userId, accountId, platformId, mode, existingTrades } = params;
  const existingKeys = new Set(
    existingTrades.map((t) => `${t.pair}|${t.entryDate}|${t.entryTime}|${t.netPnl}`)
  );

  const trades: Trade[] = [];
  let duplicateCount = 0;
  let skippedCount = 0;

  for (const row of rows) {
    const pair = (row[map.pair] ?? "").trim().toUpperCase();
    if (!pair) {
      skippedCount += 1;
      continue;
    }
    const dirRaw = (row[map.direction] ?? "UP").toUpperCase();
    const direction: TradeDirection =
      mode === "BINARY"
        ? dirRaw.startsWith("D") || dirRaw.startsWith("P") || dirRaw.startsWith("S")
          ? "DOWN"
          : "UP"
        : dirRaw.startsWith("S")
          ? "SELL"
          : "BUY";

    const stake = Math.abs(Number((row[map.stake] ?? "").replace(/[,₹\s]/g, ""))) || 500;
    const payoutPct =
      map.payoutPct && row[map.payoutPct]
        ? Number((row[map.payoutPct] ?? "").replace(/[%\s]/g, "")) || 85
        : 85;
    const entryDate = normalizeDate(row[map.entryDate] ?? "");
    const rawTime = map.entryTime ? (row[map.entryTime] ?? "").trim() : "";
    const entryTime = /^\d{2}:\d{2}/.test(rawTime) ? rawTime.slice(0, 5) : "18:30";

    const rawNet =
      map.netPnl && row[map.netPnl]
        ? Number(row[map.netPnl].replace(/[,₹\s]/g, ""))
        : NaN;
    const rawOutcome = (map.outcome ? row[map.outcome] ?? "" : "").toUpperCase();

    let outcome: BinaryOutcome = "WIN";
    if (rawOutcome.includes("LOSS") || rawOutcome === "L") outcome = "LOSS";
    else if (rawOutcome.includes("REFUND") || rawOutcome.includes("DRAW") || rawOutcome === "R")
      outcome = "REFUND";
    else if (Number.isFinite(rawNet)) {
      outcome = rawNet > 0 ? "WIN" : rawNet < 0 ? "LOSS" : "REFUND";
    }

    const netPnl = Number.isFinite(rawNet)
      ? rawNet
      : calculateBinaryPnl(stake, payoutPct, outcome);

    const dupKey = `${pair}|${entryDate}|${entryTime}|${netPnl}`;
    if (existingKeys.has(dupKey)) {
      duplicateCount += 1;
      continue;
    }
    existingKeys.add(dupKey);

    const marketType = inferMarketType(pair, mode);
    const now = new Date().toISOString();

    trades.push({
      id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      accountId,
      platformId,
      mode,
      marketType,
      pair,
      direction,
      entryDate,
      entryTime,
      timeframe: mode === "BINARY" ? "1m" : "15m",
      killzone: detectKillzoneFromIST(entryTime, marketType === "BINARY_OTC"),
      htfBias: direction === "UP" || direction === "BUY" ? "Bullish" : "Bearish",
      stake: mode === "BINARY" ? stake : undefined,
      payoutPct: mode === "BINARY" ? payoutPct : undefined,
      expiry: mode === "BINARY" ? "2m" : undefined,
      outcome,
      martingaleStep: "BASE",
      grossPnl: netPnl,
      netPnl,
      smcConcepts: [],
      emotions: ["Calm"],
      mistakes: ["None"],
      followedRuleIds: [],
      ruleScore: 100,
      notes: map.notes && row[map.notes] ? row[map.notes] : "Imported from CSV",
      createdAt: now,
      updatedAt: now,
    });
  }

  return { trades, duplicateCount, skippedCount };
}

export function exportTradesToCSV(trades: Trade[]): void {
  const headers = [
    "Date (IST)",
    "Time (IST)",
    "Mode",
    "Market",
    "Pair",
    "Direction",
    "Expiry / TF",
    "Stake / Lots",
    "Payout %",
    "Outcome",
    "Step",
    "Net PnL (INR)",
    "Killzone",
    "SMC Concepts",
    "Setup",
    "Emotions",
    "Mistakes",
    "Score",
    "Notes",
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? "");
    return str.includes(",") || str.includes('"') || str.includes("\n")
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const rows = trades.map((t) =>
    [
      t.entryDate,
      t.entryTime,
      t.mode,
      t.marketType,
      t.pair,
      t.direction,
      t.mode === "BINARY" ? t.expiry : t.timeframe,
      t.mode === "BINARY" ? t.stake : t.lotSize,
      t.mode === "BINARY" ? t.payoutPct : "",
      t.outcome,
      t.martingaleStep,
      t.netPnl,
      t.killzone,
      (t.smcConcepts ?? []).join("; "),
      t.setupName ?? "",
      (t.emotions ?? []).join("; "),
      (t.mistakes ?? []).join("; "),
      t.ruleScore,
      t.notes,
    ]
      .map(escape)
      .join(",")
  );

  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rupeetrade-smc-quotex-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

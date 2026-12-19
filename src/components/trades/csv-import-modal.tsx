"use client";

import React, { useMemo, useState } from "react";
import { Upload, CheckCircle2, FileSpreadsheet, AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useTrading } from "@/context/trading-context";
import { useAuth } from "@/context/auth-context";
import {
  buildTradesFromCSV,
  CSVColumnMap,
  parseCSVText,
  PLATFORM_CSV_PRESETS,
} from "@/lib/csv-import";
import { formatINR } from "@/lib/format";
import { PlatformId, TradeMode } from "@/lib/types";

export function CSVImportModal() {
  const { user } = useAuth();
  const { isImportOpen, setImportOpen, trades, accounts, importTrades } = useTrading();

  const [preset, setPreset] = useState("quotex");
  const [mode, setMode] = useState<TradeMode>("BINARY");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "acc-quotex");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState<CSVColumnMap>({
    pair: "",
    direction: "",
    stake: "",
    payoutPct: "",
    outcome: "",
    netPnl: "",
    entryDate: "",
    entryTime: "",
    expiry: "",
    notes: "",
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCSVText(String(reader.result ?? ""));
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      const pm = PLATFORM_CSV_PRESETS[preset]?.map ?? {};
      const match = (key: keyof CSVColumnMap) => {
        const target = (pm[key] ?? key).toLowerCase();
        return (
          parsed.headers.find((h) => h.toLowerCase() === target) ||
          parsed.headers.find((h) => h.toLowerCase().includes(key.toLowerCase())) ||
          ""
        );
      };
      setColMap({
        pair: match("pair"),
        direction: match("direction"),
        stake: match("stake"),
        payoutPct: match("payoutPct"),
        outcome: match("outcome"),
        netPnl: match("netPnl"),
        entryDate: match("entryDate"),
        entryTime: match("entryTime"),
        expiry: match("expiry"),
        notes: match("notes"),
      });
    };
    reader.readAsText(file);
  };

  const preview = useMemo(() => {
    if (!rows.length || !colMap.pair) return null;
    const acc = accounts.find((a) => a.id === accountId);
    const platformId: PlatformId = acc?.platformId ?? user?.defaultPlatformId ?? "quotex";
    return buildTradesFromCSV({
      rows,
      map: colMap,
      userId: user?.id ?? "local",
      accountId,
      platformId,
      mode,
      existingTrades: trades,
    });
  }, [rows, colMap, accounts, accountId, user, trades, mode]);

  const downloadSample = () => {
    const sample = [
      "pair,direction,stake,payout_pct,outcome,date,time,expiry,notes",
      "EUR/USD,UP,1000,87,WIN,2026-12-19,18:20,3m,London NY FVG sweep",
      "EUR/USD OTC,DOWN,500,90,LOSS,2026-12-19,22:10,1m,OTC chop avoid",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rupeetrade-quotex-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    if (!preview || !preview.trades.length) return;
    importTrades(preview.trades);
    setRows([]);
    setHeaders([]);
    setImportOpen(false);
  };

  return (
    <Modal
      open={isImportOpen}
      onClose={() => setImportOpen(false)}
      title="Import Quotex / Forex CSV"
      subtitle="Upload trade exports from Quotex, Pocket Option, or MT4/MT5 with duplicate protection"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="label-text">Preset</label>
            <select
              className="input-field"
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value);
                if (e.target.value === "mt4_mt5") setMode("FOREX");
                else setMode("BINARY");
              }}
            >
              {Object.entries(PLATFORM_CSV_PRESETS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Trade Mode</label>
            <select
              className="input-field"
              value={mode}
              onChange={(e) => setMode(e.target.value as TradeMode)}
            >
              <option value="BINARY">Binary Options (Quotex)</option>
              <option value="FOREX">Forex / SMC Spot</option>
            </select>
          </div>
          <div>
            <label className="label-text">Target Account</label>
            <select
              className="input-field"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border-strong bg-elevated/50 px-6 py-8 text-center hover:border-accent hover:bg-accent/5">
          <Upload className="mb-2 h-6 w-6 text-accent" />
          <p className="text-sm font-semibold text-ink">
            {rows.length ? `${rows.length} rows loaded — click to replace` : "Upload CSV File"}
          </p>
          <p className="mt-1 text-xs text-ink-muted">All stakes &amp; profits imported in INR (₹)</p>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
        </label>

        <button
          type="button"
          onClick={downloadSample}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Download Quotex CSV template
        </button>

        {headers.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-elevated/40 p-3 sm:grid-cols-3">
            {(
              [
                ["pair", "Pair / Asset *"],
                ["direction", "Direction (UP/DOWN)"],
                ["stake", "Stake / Volume"],
                ["payoutPct", "Payout %"],
                ["outcome", "Outcome"],
                ["netPnl", "Net P&L (₹)"],
                ["entryDate", "Date"],
                ["entryTime", "Time (IST)"],
                ["notes", "Notes"],
              ] as [keyof CSVColumnMap, string][]
            ).map(([field, label]) => (
              <div key={field}>
                <label className="text-[10px] font-medium text-ink-muted">{label}</label>
                <select
                  className="input-field !py-1.5 text-xs"
                  value={colMap[field] ?? ""}
                  onChange={(e) => setColMap((m) => ({ ...m, [field]: e.target.value }))}
                >
                  <option value="">— Skip —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {preview && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-elevated p-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-profit">
                <CheckCircle2 className="h-4 w-4" />
                {preview.trades.length} ready
              </span>
              {preview.duplicateCount > 0 && (
                <span className="inline-flex items-center gap-1 text-warn">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {preview.duplicateCount} duplicate(s) skipped
                </span>
              )}
            </div>
            {preview.trades.length > 0 && (
              <div className="max-h-40 overflow-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-elevated text-[10px] uppercase text-ink-muted">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Pair</th>
                      <th className="px-3 py-2">Dir</th>
                      <th className="px-3 py-2 text-right">Net P&amp;L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono">
                    {preview.trades.slice(0, 6).map((t) => (
                      <tr key={t.id}>
                        <td className="px-3 py-1.5 text-ink-secondary">{t.entryDate}</td>
                        <td className="px-3 py-1.5 font-sans font-semibold text-ink">{t.pair}</td>
                        <td className="px-3 py-1.5">{t.direction}</td>
                        <td
                          className={`px-3 py-1.5 text-right font-bold ${
                            t.netPnl >= 0 ? "text-profit" : "text-loss"
                          }`}
                        >
                          {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={() => setImportOpen(false)} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            disabled={!preview || preview.trades.length === 0}
            onClick={handleConfirm}
            className="btn-primary"
          >
            Import {preview?.trades.length ?? 0} Trades
          </button>
        </div>
      </div>
    </Modal>
  );
}

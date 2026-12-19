"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Camera, Download, Edit3, Plus, Search, Trash2, Upload } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useTrading } from "@/context/trading-context";
import { exportTradesToCSV } from "@/lib/csv-import";
import { formatINR, formatISTShortDate } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { MarketType, TradeMode } from "@/lib/types";

type SortKey = "date" | "pair" | "netPnl" | "ruleScore";

export default function TradesPage() {
  const {
    filteredTrades,
    openNewTradeModal,
    openEditTradeModal,
    deleteTrade,
    deleteTradesBulk,
    setImportOpen,
  } = useTrading();

  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<TradeMode | "ALL">("ALL");
  const [marketFilter, setMarketFilter] = useState<MarketType | "ALL">("ALL");
  const [outcomeFilter, setOutcomeFilter] = useState<"ALL" | "WIN" | "LOSS" | "REFUND" | "HEDGE">("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [shotPreview, setShotPreview] = useState<{ pair: string; date: string; src: string; notes: string } | null>(null);

  const visibleTrades = useMemo(() => {
    return filteredTrades
      .filter((t) => {
        if (modeFilter !== "ALL" && t.mode !== modeFilter) return false;
        if (marketFilter !== "ALL" && t.marketType !== marketFilter) return false;
        if (outcomeFilter !== "ALL" && t.outcome !== outcomeFilter) return false;
        if (search.trim()) {
          const hay = `${t.pair} ${t.setupName ?? ""} ${t.notes} ${(t.smcConcepts ?? []).join(" ")} ${(t.mistakes ?? []).join(" ")}`.toLowerCase();
          if (!hay.includes(search.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortKey === "date") {
          return `${a.entryDate} ${a.entryTime}`.localeCompare(`${b.entryDate} ${b.entryTime}`) * dir;
        }
        if (sortKey === "pair") return a.pair.localeCompare(b.pair) * dir;
        if (sortKey === "netPnl") return (a.netPnl - b.netPnl) * dir;
        return (a.ruleScore - b.ruleScore) * dir;
      });
  }, [filteredTrades, modeFilter, marketFilter, outcomeFilter, search, sortKey, sortAsc]);

  const totalNet = visibleTrades.reduce((a, t) => a + t.netPnl, 0);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Tradebook</h1>
          <p className="text-xs text-ink-muted">
            {visibleTrades.length} entries · Net:{" "}
            <span className={`font-mono font-semibold ${totalNet >= 0 ? "text-profit" : "text-loss"}`}>
              {formatINR(totalNet, { signed: true, decimals: 0 })}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                deleteTradesBulk(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-xs font-semibold text-loss"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete ({selectedIds.length})
            </button>
          )}
          <button type="button" onClick={() => setImportOpen(true)} className="btn-secondary !py-2 !text-xs">
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </button>
          <button
            type="button"
            onClick={() => exportTradesToCSV(visibleTrades)}
            className="btn-secondary !py-2 !text-xs"
            disabled={visibleTrades.length === 0}
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => openNewTradeModal()} className="btn-primary !py-2 !text-xs">
            <Plus className="h-4 w-4" /> Log Trade
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            className="input-field !py-2 pl-9 text-xs"
            placeholder="Search pair, FVG, OB, mistake, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input-field !py-2 text-xs" value={modeFilter} onChange={(e) => setModeFilter(e.target.value as TradeMode | "ALL")}>
          <option value="ALL">All Modes</option>
          <option value="BINARY">Binary (Quotex)</option>
          <option value="FOREX">Forex / SMC</option>
        </select>
        <select className="input-field !py-2 text-xs" value={marketFilter} onChange={(e) => setMarketFilter(e.target.value as MarketType | "ALL")}>
          <option value="ALL">All Markets</option>
          <option value="BINARY_LIVE">Binary Live</option>
          <option value="BINARY_OTC">Binary OTC</option>
          <option value="FOREX">Forex Spot</option>
          <option value="METALS">Gold / Metals</option>
          <option value="CRYPTO">Crypto OTC</option>
        </select>
        <select className="input-field !py-2 text-xs" value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value as "ALL" | "WIN" | "LOSS" | "REFUND" | "HEDGE")}>
          <option value="ALL">All Outcomes</option>
          <option value="WIN">WIN</option>
          <option value="LOSS">LOSS</option>
          <option value="REFUND">BREAK EVEN</option>
          <option value="HEDGE">HEDGE</option>
        </select>
      </div>

      {visibleTrades.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching trades"
          description="Clear filters or log a Quotex Binary / Forex SMC trade."
          action={<button type="button" onClick={() => openNewTradeModal()} className="btn-primary"><Plus className="h-4 w-4" /> Log Trade</button>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-border bg-elevated/70 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === visibleTrades.length && visibleTrades.length > 0}
                      onChange={() =>
                        setSelectedIds(
                          selectedIds.length === visibleTrades.length ? [] : visibleTrades.map((t) => t.id)
                        )
                      }
                      className="h-3.5 w-3.5 accent-indigo-500"
                    />
                  </th>
                  <th className="px-3 py-3">
                    <button type="button" onClick={() => toggleSort("date")} className="inline-flex items-center gap-1 hover:text-ink">
                      Date / IST <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button type="button" onClick={() => toggleSort("pair")} className="inline-flex items-center gap-1 hover:text-ink">
                      Pair <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3">Dir / Step</th>
                  <th className="px-3 py-3 text-right">Stake / Lot</th>
                  <th className="px-3 py-3 text-center">Expiry / Payout</th>
                  <th className="px-3 py-3 text-right">
                    <button type="button" onClick={() => toggleSort("netPnl")} className="inline-flex items-center gap-1 hover:text-ink">
                      Net P&amp;L (₹) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center">
                    <button type="button" onClick={() => toggleSort("ruleScore")} className="inline-flex items-center gap-1 hover:text-ink">
                      SMC Score <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3">Confluences / Mistakes</th>
                  <th className="w-20 px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleTrades.map((t) => {
                  const checked = selectedIds.includes(t.id);
                  return (
                    <tr key={t.id} className={`transition-colors hover:bg-elevated/60 ${checked ? "bg-accent/5" : ""}`}>
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                          className="h-3.5 w-3.5 accent-indigo-500"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <p className="font-medium text-ink">{formatISTShortDate(t.entryDate)}</p>
                        <p className="text-[10px] text-ink-muted">{t.entryTime}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-ink">{t.pair}</p>
                        <p className="text-[10px] text-ink-muted">
                          {t.marketType === "BINARY_OTC" ? "OTC" : t.mode} · {t.timeframe}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            t.direction === "UP" || t.direction === "BUY" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss"
                          }`}>
                            {t.direction}
                          </span>
                          {t.mode === "BINARY" && (
                            <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                              t.martingaleStep === "BASE" ? "bg-elevated text-ink-muted" : "bg-warn/15 text-warn"
                            }`}>
                              {t.martingaleStep}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-ink">
                        {t.mode === "BINARY"
                          ? formatINR(t.stake ?? 0, { decimals: 0 })
                          : `${t.lotSize ?? 0} lot`}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-ink-secondary">
                        {t.mode === "BINARY" ? `${t.expiry} · ${t.payoutPct}%` : t.rMultiple ? `${t.rMultiple >= 0 ? "+" : ""}${t.rMultiple.toFixed(1)}R` : "—"}
                      </td>
                      <td className={`whitespace-nowrap px-3 py-3 text-right font-mono font-bold tabular-nums ${
                        t.netPnl > 0 ? "text-profit" : t.netPnl < 0 ? "text-loss" : "text-ink-muted"
                      }`}>
                        {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          t.ruleScore >= 80 ? "bg-profit/15 text-profit" : t.ruleScore >= 50 ? "bg-warn/15 text-warn" : "bg-loss/15 text-loss"
                        }`}>
                          {t.ruleScore}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex max-w-[180px] flex-wrap gap-1">
                          {(t.smcConcepts ?? []).slice(0, 2).map((c) => (
                            <span key={c} className="rounded bg-accent/12 px-1.5 py-0.5 text-[9px] font-medium text-accent">
                              {c}
                            </span>
                          ))}
                          {(t.mistakes ?? []).filter((m) => m !== "None").slice(0, 1).map((m) => (
                            <span key={m} className="rounded bg-loss/12 px-1.5 py-0.5 text-[9px] font-medium text-loss">
                              {m}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {t.beforeScreenshot && (
                            <button
                              type="button"
                              onClick={() =>
                                setShotPreview({
                                  pair: t.pair,
                                  date: t.entryDate,
                                  src: t.beforeScreenshot!,
                                  notes: t.notes,
                                })
                              }
                              className="rounded-lg p-1.5 text-accent hover:bg-accent/15"
                              title="View chart screenshot"
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button type="button" onClick={() => openEditTradeModal(t)} className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteTrade(t.id)} className="rounded-lg p-1.5 text-ink-muted hover:bg-loss/10 hover:text-loss">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(shotPreview)}
        onClose={() => setShotPreview(null)}
        title={shotPreview ? `${shotPreview.pair} — ${shotPreview.date}` : "Chart Screenshot"}
        subtitle={shotPreview?.notes || undefined}
        maxWidthClass="max-w-4xl"
      >
        {shotPreview && (
          <div className="overflow-hidden rounded-xl border border-border bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shotPreview.src}
              alt={`${shotPreview.pair} chart`}
              className="max-h-[75vh] w-full object-contain"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

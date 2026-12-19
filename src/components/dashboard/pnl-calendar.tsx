"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { Trade } from "@/lib/types";
import { buildCalendarMap, DaySummary } from "@/lib/analytics";
import { formatINR, formatINRCompact, formatISTDate, formatISTTime } from "@/lib/format";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PnLCalendar({
  trades,
  compact = false,
  onSelectTrade,
  onAddTradeForDate,
}: {
  trades: Trade[];
  compact?: boolean;
  onSelectTrade?: (t: Trade) => void;
  onAddTradeForDate?: (date: string) => void;
}) {
  const initialDate = useMemo(() => {
    const latest = trades.map((t) => t.entryDate).sort().at(-1);
    if (latest) {
      const [y, m] = latest.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [trades]);

  const [cursor, setCursor] = useState(initialDate);
  const [activeDay, setActiveDay] = useState<DaySummary | null>(null);
  const calMap = useMemo(() => buildCalendarMap(trades), [trades]);

  const { cells, monthNet, monthTrades, greenDays, redDays, maxAbsDay } = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
    const totalDays = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const out: ({ day: number; date: string; summary?: DaySummary } | null)[] = [];
    for (let i = 0; i < firstDay; i++) out.push(null);

    let net = 0, count = 0, greens = 0, reds = 0, maxAbs = 0;
    for (let d = 1; d <= totalDays; d++) {
      const date = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const summary = calMap.get(date);
      if (summary) {
        net += summary.netPnl;
        count += summary.tradeCount;
        if (summary.netPnl > 0) greens += 1;
        else if (summary.netPnl < 0) reds += 1;
        if (Math.abs(summary.netPnl) > maxAbs) maxAbs = Math.abs(summary.netPnl);
      }
      out.push({ day: d, date, summary });
    }
    return { cells: out, monthNet: net, monthTrades: count, greenDays: greens, redDays: reds, maxAbsDay: maxAbs || 1 };
  }, [cursor, calMap]);

  const prevMonth = () =>
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }));
  const nextMonth = () =>
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }));

  const getCellStyle = (summary?: DaySummary) => {
    if (!summary) return "bg-elevated/45 border-border/60 text-ink-muted";
    const ratio = Math.min(1, Math.abs(summary.netPnl) / maxAbsDay);
    if (summary.netPnl > 0) {
      if (ratio > 0.65) return "bg-emerald-500/30 border-emerald-500/50 text-emerald-700 dark:text-emerald-200";
      if (ratio > 0.3) return "bg-emerald-500/20 border-emerald-500/35 text-emerald-700 dark:text-emerald-300";
      return "bg-emerald-500/12 border-emerald-500/25 text-profit";
    }
    if (summary.netPnl < 0) {
      if (ratio > 0.65) return "bg-rose-500/30 border-rose-500/50 text-rose-700 dark:text-rose-200";
      if (ratio > 0.3) return "bg-rose-500/20 border-rose-500/35 text-rose-700 dark:text-rose-300";
      return "bg-rose-500/12 border-rose-500/25 text-loss";
    }
    return "bg-elevated border-border-strong text-ink";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={prevMonth} className="rounded-lg border border-border bg-elevated p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-ink">
            {MONTHS[cursor.month]} {cursor.year}
          </span>
          <button type="button" onClick={nextMonth} className="rounded-lg border border-border bg-elevated p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-mono font-bold tabular-nums">
            <span className="mr-1 font-sans font-normal text-ink-muted">Month:</span>
            <span className={monthNet >= 0 ? "text-profit" : "text-loss"}>
              {formatINR(monthNet, { signed: true, decimals: 0 })}
            </span>
          </span>
          <span className="rounded-md bg-profit/15 px-2 py-0.5 text-[11px] font-semibold text-profit">{greenDays}G</span>
          <span className="rounded-md bg-loss/15 px-2 py-0.5 text-[11px] font-semibold text-loss">{redDays}R</span>
          <span className="text-ink-muted">{monthTrades} trades</span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
        {DAYS.map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const s = cell.summary;
          return (
            <button
              key={cell.date}
              type="button"
              onClick={() => {
                if (s) setActiveDay(s);
                else if (onAddTradeForDate) onAddTradeForDate(cell.date);
              }}
              className={`group relative flex flex-col justify-between rounded-xl border p-1.5 text-left transition-all hover:scale-[1.02] hover:border-accent ${
                compact ? "h-14 sm:h-16" : "h-20 sm:h-24 p-2"
              } ${getCellStyle(s)}`}
            >
              <span className="text-[10px] font-semibold opacity-80">{cell.day}</span>
              {s ? (
                <div className="leading-tight">
                  <p className={`font-mono font-bold tabular-nums ${compact ? "text-[10px]" : "text-[11px] sm:text-xs"}`}>
                    {formatINRCompact(s.netPnl, { signed: true })}
                  </p>
                  {!compact && (
                    <p className="mt-0.5 text-[10px] opacity-75">
                      {s.wins}W · {s.losses}L
                    </p>
                  )}
                </div>
              ) : (
                <span className="hidden self-end opacity-0 transition-opacity group-hover:opacity-60 sm:block">
                  <Plus className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeDay && (
        <div className="rounded-2xl border border-accent/35 bg-elevated/80 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-ink">{formatISTDate(activeDay.date)}</h4>
              <p className="text-xs text-ink-secondary">
                {activeDay.tradeCount} trade{activeDay.tradeCount === 1 ? "" : "s"} ·{" "}
                <span className="font-mono font-semibold text-profit">{activeDay.wins}W</span> /{" "}
                <span className="font-mono font-semibold text-loss">{activeDay.losses}L</span>
                {activeDay.refunds > 0 ? ` / ${activeDay.refunds}D` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-mono text-base font-bold tabular-nums ${activeDay.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                {formatINR(activeDay.netPnl, { signed: true })}
              </span>
              {onAddTradeForDate && (
                <button type="button" onClick={() => onAddTradeForDate(activeDay.date)} className="btn-secondary !px-2.5 !py-1 !text-xs">
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              )}
              <button type="button" onClick={() => setActiveDay(null)} className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {activeDay.trades.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTrade?.(t)}
                className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-elevated"
              >
                <div>
                  <span className="font-semibold text-ink">{t.pair}</span>
                  <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    t.direction === "UP" || t.direction === "BUY" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss"
                  }`}>
                    {t.direction}
                  </span>
                  {t.mode === "BINARY" && (
                    <span className="ml-1.5 text-[10px] text-ink-muted">
                      {t.expiry} · {t.payoutPct}% · {t.martingaleStep}
                    </span>
                  )}
                  <span className="ml-2 text-ink-muted">{formatISTTime(t.entryTime)}</span>
                </div>
                <span className={`font-mono font-bold tabular-nums ${t.netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                  {formatINR(t.netPnl, { signed: true, decimals: 0 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

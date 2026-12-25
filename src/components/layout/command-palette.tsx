"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  ListOrdered,
  CalendarDays,
  BarChart3,
  BookOpen,
  NotebookPen,
  Wallet,
  Settings,
  Newspaper,
  Radio,
  Scissors,
  Plus,
  Calculator,
  Upload,
  Share2,
  Sun,
  Moon,
} from "lucide-react";
import { useTrading } from "@/context/trading-context";

export function CommandPalette() {
  const router = useRouter();
  const {
    isCommandOpen,
    setCommandOpen,
    openNewTradeModal,
    setCalcOpen,
    setImportOpen,
    setShareOpen,
    toggleTheme,
    theme,
    trades,
    openEditTradeModal,
  } = useTrading();
  const [query, setQuery] = useState("");

  const actions = useMemo(
    () => [
      { id: "new", label: "Log Binary / Forex SMC Trade (₹)", group: "Actions", icon: Plus, run: () => openNewTradeModal() },
      { id: "calc", label: "Compounding & Martingale Calculator", group: "Actions", icon: Calculator, run: () => setCalcOpen(true) },
      { id: "imp", label: "Import Quotex / MT5 CSV", group: "Actions", icon: Upload, run: () => setImportOpen(true) },
      { id: "share", label: "Shareable P&L Card (PNG)", group: "Actions", icon: Share2, run: () => setShareOpen(true) },
      { id: "theme", label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`, group: "Actions", icon: theme === "dark" ? Sun : Moon, run: toggleTheme },
      { id: "p-dash", label: "Dashboard Overview", group: "Pages", icon: LayoutDashboard, run: () => router.push("/dashboard") },
      { id: "p-live", label: "Live Trading Desk (Charts + 1-Tap Log)", group: "Pages", icon: Radio, run: () => router.push("/live") },
      { id: "p-trades", label: "Tradebook & History", group: "Pages", icon: ListOrdered, run: () => router.push("/trades") },
      { id: "p-rev", label: "Loss Autopsy & Kill Your Leaks", group: "Pages", icon: Scissors, run: () => router.push("/review") },
      { id: "p-cal", label: "P&L Calendar Heatmap", group: "Pages", icon: CalendarDays, run: () => router.push("/calendar") },
      { id: "p-news", label: "Forex Factory News (IST)", group: "Pages", icon: Newspaper, run: () => router.push("/news") },
      { id: "p-ana", label: "Analytics, SMC & Killzones", group: "Pages", icon: BarChart3, run: () => router.push("/analytics") },
      { id: "p-pb", label: "SMC Strategy Playbook", group: "Pages", icon: BookOpen, run: () => router.push("/playbook") },
      { id: "p-j", label: "Killzone Session Journal", group: "Pages", icon: NotebookPen, run: () => router.push("/journal") },
      { id: "p-acc", label: "Accounts & INR Ledger", group: "Pages", icon: Wallet, run: () => router.push("/accounts") },
      { id: "p-set", label: "Settings & SMC Rules", group: "Pages", icon: Settings, run: () => router.push("/settings") },
    ],
    [openNewTradeModal, setCalcOpen, setImportOpen, setShareOpen, toggleTheme, theme, router]
  );

  const matchedActions = actions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  const matchedTrades = query.trim().length >= 2
    ? trades
        .filter((t) =>
          `${t.pair} ${t.entryDate} ${t.setupName ?? ""}`
            .toLowerCase()
            .includes(query.toLowerCase())
        )
        .slice(0, 5)
    : [];

  if (!isCommandOpen) return null;

  const exec = (fn: () => void) => {
    setCommandOpen(false);
    setQuery("");
    fn();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-20">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setCommandOpen(false)}
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted" />
          <input
            autoFocus
            type="text"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted outline-none"
            placeholder="Jump to page, action, or pair (e.g. EUR/USD, martingale)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setCommandOpen(false);
            }}
          />
          <kbd className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {matchedActions.length > 0 && (
            <div className="space-y-0.5">
              {matchedActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => exec(item.run)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                  >
                    <Icon className="h-4 w-4 text-accent" />
                    <span className="flex-1">{item.label}</span>
                    <span className="text-[10px] text-ink-muted">{item.group}</span>
                  </button>
                );
              })}
            </div>
          )}

          {matchedTrades.length > 0 && (
            <div className="mt-2 border-t border-border pt-2">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Matching Trades
              </p>
              {matchedTrades.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => exec(() => openEditTradeModal(t))}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-subtle"
                >
                  <div>
                    <span className="font-semibold text-ink">{t.pair}</span>
                    <span className="ml-2 text-ink-muted">{t.entryDate}</span>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      t.netPnl >= 0 ? "text-profit" : "text-loss"
                    }`}
                  >
                    {t.netPnl >= 0 ? "+" : "-"}₹{Math.abs(Math.round(t.netPnl)).toLocaleString("en-IN")}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedActions.length === 0 && matchedTrades.length === 0 && (
            <p className="py-8 text-center text-xs text-ink-muted">
              No matching commands or trades.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

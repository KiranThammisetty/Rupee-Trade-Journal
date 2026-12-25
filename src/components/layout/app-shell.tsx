"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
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
  Search,
  Calculator,
  Upload,
  Share2,
  Sun,
  Moon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/logo";
import { useAuth } from "@/context/auth-context";
import { useTrading } from "@/context/trading-context";
import { getAvailableFYs } from "@/lib/analytics";
import { formatINRCompact } from "@/lib/format";
import { TradeModal } from "@/components/trades/trade-modal";
import { CSVImportModal } from "@/components/trades/csv-import-modal";
import { PositionCalculatorModal } from "@/components/tools/position-calculator-modal";
import { ShareCardModal } from "@/components/tools/share-card-modal";
import { CommandPalette } from "./command-palette";
import {
  NewsAlertBellButton,
  NewsGuardianBanner,
  NewsGuardianProvider,
} from "./news-guardian";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/live", label: "Live Desk", icon: Radio },
  { href: "/trades", label: "Tradebook", icon: ListOrdered },
  { href: "/review", label: "Loss Review", icon: Scissors },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/news", label: "News (FF)", icon: Newspaper },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/playbook", label: "Playbook", icon: BookOpen },
  { href: "/journal", label: "Daily Journal", icon: NotebookPen },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, mode } = useAuth();
  const {
    trades,
    accounts,
    selectedAccountId,
    setSelectedAccountId,
    selectedFY,
    setSelectedFY,
    activeCapital,
    theme,
    toggleTheme,
    openNewTradeModal,
    setCalcOpen,
    setImportOpen,
    setShareOpen,
    setCommandOpen,
  } = useTrading();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fys = useMemo(() => getAvailableFYs(trades), [trades]);

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <NewsGuardianProvider>
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-all duration-200 md:flex ${
          collapsed ? "w-[74px]" : "w-60"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href="/dashboard" className="overflow-hidden">
            <BrandLogo compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="px-3 pt-4">
          <button
            type="button"
            onClick={() => openNewTradeModal()}
            className={`btn-primary w-full ${collapsed ? "!px-0" : ""}`}
            title="Log New Trade (₹)"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Log Trade (₹)</span>}
          </button>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-accent/15 text-accent shadow-sm"
                    : "text-ink-secondary hover:bg-subtle hover:text-ink"
                } ${collapsed ? "justify-center !px-0" : ""}`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Quick Tools */}
        <div className="border-t border-border p-3 space-y-1">
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink ${
              collapsed ? "justify-center !px-0" : ""
            }`}
            title="Compounding & Martingale Calculator"
          >
            <Calculator className="h-4 w-4 shrink-0 text-accent" />
            {!collapsed && <span>Compounding Calc</span>}
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink ${
              collapsed ? "justify-center !px-0" : ""
            }`}
            title="Import Broker CSV"
          >
            <Upload className="h-4 w-4 shrink-0 text-profit" />
            {!collapsed && <span>Import CSV</span>}
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink ${
              collapsed ? "justify-center !px-0" : ""
            }`}
            title="Share P&L Card"
          >
            <Share2 className="h-4 w-4 shrink-0 text-warn" />
            {!collapsed && <span>Share P&amp;L Card</span>}
          </button>
        </div>

        {/* User Footer */}
        <div className="border-t border-border p-3">
          {!collapsed && user && (
            <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-elevated px-2.5 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-accent">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[10px] text-ink-muted">{user.email}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-loss/10 hover:text-loss ${
              collapsed ? "justify-center !px-0" : ""
            }`}
            title="Sign out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-ink-secondary hover:bg-subtle md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="md:hidden">
              <BrandLogo compact />
            </div>

            {/* Command Search Button */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-border bg-elevated px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-border-strong hover:text-ink sm:flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search or jump...</span>
              <kbd className="ml-2 rounded bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Account Selector */}
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="hidden rounded-xl border border-border bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink outline-none focus:border-accent sm:block"
              aria-label="Select trading account"
            >
              <option value="ALL">All Accounts ({formatINRCompact(activeCapital)})</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            {/* Indian FY Selector */}
            <select
              value={selectedFY}
              onChange={(e) => setSelectedFY(e.target.value)}
              className="rounded-xl border border-border bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink outline-none focus:border-accent"
              aria-label="Select Indian Financial Year"
            >
              <option value="ALL">All FYs</option>
              {fys.map((fy) => (
                <option key={fy} value={fy}>
                  {fy}
                </option>
              ))}
            </select>

            <span className="hidden rounded-full border border-border bg-elevated px-2.5 py-1 text-[10px] font-semibold text-ink-muted xl:inline-flex">
              {mode === "supabase" ? "● Cloud Sync" : "● Local Mode"}
            </span>

            <NewsAlertBellButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-border bg-elevated p-2 text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => openNewTradeModal()}
              className="btn-primary !px-3 !py-1.5 !text-xs md:hidden"
            >
              <Plus className="h-4 w-4" />
              Log
            </button>
          </div>
        </header>

        {/* Global 10-Minute Pre-News STOP TRADING Banner */}
        <NewsGuardianBanner />

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-24 md:pb-8 lg:px-6">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col bg-surface p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active ? "bg-accent/15 text-accent" : "text-ink-secondary"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-border pt-3 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCalcOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-ink-secondary"
              >
                <Calculator className="h-4 w-4 text-accent" /> Compounding Calc
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setImportOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-ink-secondary"
              >
                <Upload className="h-4 w-4 text-profit" /> Import Broker CSV
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-loss"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 px-2 py-2 backdrop-blur md:hidden">
        {[
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/trades", label: "Trades", icon: ListOrdered },
          { href: "/calendar", label: "Calendar", icon: CalendarDays },
          { href: "/analytics", label: "Analytics", icon: BarChart3 },
          { href: "/settings", label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
                active ? "text-accent" : "text-ink-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Global Interactive Modals */}
      <TradeModal />
      <CSVImportModal />
      <PositionCalculatorModal />
      <ShareCardModal />
      <CommandPalette />
    </div>
    </NewsGuardianProvider>
  );
}

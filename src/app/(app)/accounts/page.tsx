"use client";

import React, { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { PLATFORM_LIST, PLATFORM_PRESETS } from "@/lib/charges";
import { formatINR, formatISTDate, formatPercent, getTodayIST } from "@/lib/format";
import { PlatformId, TradingAccount } from "@/lib/types";
import { Modal } from "@/components/ui/modal";

export default function AccountsPage() {
  const { accounts, trades, capitalLedger, saveAccount, deleteAccount, addCapitalTx, deleteCapitalTx } = useTrading();

  const [accOpen, setAccOpen] = useState(false);
  const [name, setName] = useState("");
  const [platformId, setPlatformId] = useState<PlatformId>("quotex");
  const [type, setType] = useState<TradingAccount["type"]>("QUOTEX_LIVE");
  const [initialCapital, setInitialCapital] = useState("50000");
  const [baseStake, setBaseStake] = useState("500");
  const [maxDailyLoss, setMaxDailyLoss] = useState("2500");

  const [txAccountId, setTxAccountId] = useState(accounts[0]?.id ?? "");
  const [txType, setTxType] = useState<"DEPOSIT" | "WITHDRAWAL">("DEPOSIT");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState(getTodayIST());
  const [txNote, setTxNote] = useState("");

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveAccount({
      id: `acc-${Date.now()}`,
      name: name.trim(),
      platformId,
      type,
      initialCapital: Math.max(0, Number(initialCapital) || 0),
      baseStake: Math.max(10, Number(baseStake) || 500),
      maxDailyLoss: Math.max(0, Number(maxDailyLoss) || 0),
      maxTradesPerDay: 6,
      riskPerTradePct: 2,
    });
    setName("");
    setAccOpen(false);
  };

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!amt || amt <= 0 || !txAccountId) return;
    addCapitalTx({
      id: `cap-${Date.now()}`,
      accountId: txAccountId,
      type: txType,
      amount: amt,
      date: txDate,
      note: txNote.trim() || txType,
    });
    setTxAmount("");
    setTxNote("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Accounts &amp; INR Ledger (₹)
          </h1>
          <p className="text-xs text-ink-muted">
            Track Quotex Live, OTC Practice, and Forex SMC accounts with UPI deposits &amp; withdrawals.
          </p>
        </div>
        <button type="button" onClick={() => setAccOpen(true)} className="btn-primary !py-2 !text-xs">
          <Plus className="h-4 w-4" /> Add Account
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {accounts.map((acc) => {
          const netPnl = trades.filter((t) => t.accountId === acc.id).reduce((a, t) => a + t.netPnl, 0);
          const withdrawals = capitalLedger
            .filter((c) => c.accountId === acc.id && c.type === "WITHDRAWAL")
            .reduce((a, c) => a + c.amount, 0);
          const currentEquity = acc.initialCapital + netPnl - withdrawals;
          const roi = acc.initialCapital > 0 ? (netPnl / acc.initialCapital) * 100 : 0;

          return (
            <div key={acc.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{acc.name}</h3>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                      {PLATFORM_PRESETS[acc.platformId]?.name} · {acc.type.replace("_", " ")}
                    </p>
                  </div>
                </div>
                {accounts.length > 1 && (
                  <button type="button" onClick={() => deleteAccount(acc.id)} className="rounded-lg p-1 text-ink-muted hover:text-loss">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-4">
                <p className="text-[10px] uppercase tracking-wider text-ink-muted">Current Balance</p>
                <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-ink">
                  {formatINR(currentEquity, { decimals: 0 })}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                <div>
                  <p className="text-[10px] text-ink-muted">Net P&amp;L</p>
                  <p className={`font-mono font-bold ${netPnl >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(netPnl, { signed: true, decimals: 0 })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">ROI %</p>
                  <p className={`font-mono font-bold ${roi >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatPercent(roi, true)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">Base Stake</p>
                  <p className="font-mono text-ink-secondary">{formatINR(acc.baseStake, { decimals: 0 })}</p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">Daily Loss Lock</p>
                  <p className="font-mono text-warn">{formatINR(acc.maxDailyLoss, { decimals: 0 })}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form onSubmit={handleAddTx} className="card space-y-3.5 p-5">
          <h3 className="text-sm font-semibold text-ink">Record Deposit / Withdrawal</h3>
          <div>
            <label className="label-text">Account</label>
            <select className="input-field" value={txAccountId} onChange={(e) => setTxAccountId(e.target.value)}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["DEPOSIT", "WITHDRAWAL"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTxType(t)}
                className={`rounded-xl border py-2 text-xs font-semibold ${
                  txType === t
                    ? t === "DEPOSIT" ? "border-profit bg-profit/15 text-profit" : "border-loss bg-loss/15 text-loss"
                    : "border-border bg-elevated text-ink-secondary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="label-text">Amount (₹)</label>
            <input type="number" min={1} required className="input-field font-mono" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Date</label>
            <input type="date" className="input-field" value={txDate} onChange={(e) => setTxDate(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Note</label>
            <input type="text" className="input-field" placeholder="UPI deposit / Profit payout" value={txNote} onChange={(e) => setTxNote(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary w-full !py-2 !text-xs">Add Transaction</button>
        </form>

        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-ink">Capital Ledger</h3>
          <div className="divide-y divide-border rounded-xl border border-border">
            {capitalLedger.slice().sort((a, b) => b.date.localeCompare(a.date)).map((tx) => {
              const acc = accounts.find((a) => a.id === tx.accountId);
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tx.type === "DEPOSIT" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss"}`}>
                      {tx.type === "DEPOSIT" ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{tx.note}</p>
                      <p className="text-[11px] text-ink-muted">{formatISTDate(tx.date)} · {acc?.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-sm font-bold ${tx.type === "DEPOSIT" ? "text-profit" : "text-loss"}`}>
                      {tx.type === "DEPOSIT" ? "+" : "-"}{formatINR(tx.amount, { decimals: 0 })}
                    </span>
                    <button type="button" onClick={() => deleteCapitalTx(tx.id)} className="rounded-lg p-1 text-ink-muted hover:text-loss">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Modal open={accOpen} onClose={() => setAccOpen(false)} title="Create Trading Account" maxWidthClass="max-w-md">
        <form onSubmit={handleAddAccount} className="space-y-3.5">
          <div>
            <label className="label-text">Account Name *</label>
            <input type="text" required className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Quotex Live #2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Platform</label>
              <select className="input-field" value={platformId} onChange={(e) => setPlatformId(e.target.value as PlatformId)}>
                {PLATFORM_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Type</label>
              <select className="input-field" value={type} onChange={(e) => setType(e.target.value as TradingAccount["type"])}>
                <option value="QUOTEX_LIVE">Quotex Live</option>
                <option value="QUOTEX_DEMO">Quotex Demo / OTC</option>
                <option value="FOREX_SMC">Forex SMC</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label-text">Balance (₹)</label>
              <input type="number" className="input-field font-mono" value={initialCapital} onChange={(e) => setInitialCapital(e.target.value)} />
            </div>
            <div>
              <label className="label-text">Base Stake (₹)</label>
              <input type="number" className="input-field font-mono" value={baseStake} onChange={(e) => setBaseStake(e.target.value)} />
            </div>
            <div>
              <label className="label-text">Daily Lock (₹)</label>
              <input type="number" className="input-field font-mono" value={maxDailyLoss} onChange={(e) => setMaxDailyLoss(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAccOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Account</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

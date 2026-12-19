"use client";

import React, { useState } from "react";
import { Database, Download, Plus, Save, ShieldCheck, Trash2, UserCircle2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useTrading } from "@/context/trading-context";
import { PLATFORM_LIST } from "@/lib/charges";
import { PlatformId, TradingRule } from "@/lib/types";

export default function SettingsPage() {
  const { user, mode, updateProfile } = useAuth();
  const { rules, saveRule, deleteRule, loadDemoData, clearAllData, exportBackupJSON, pushToast } = useTrading();

  const [name, setName] = useState(user?.name ?? "");
  const [defaultPlatformId, setDefaultPlatformId] = useState<PlatformId>(user?.defaultPlatformId ?? "quotex");
  const [startingCapital, setStartingCapital] = useState(String(user?.startingCapital ?? 50000));
  const [baseStake, setBaseStake] = useState(String(user?.baseStake ?? 500));
  const [maxDailyLoss, setMaxDailyLoss] = useState(String(user?.maxDailyLoss ?? 2500));
  const [maxTradesPerDay, setMaxTradesPerDay] = useState(String(user?.maxTradesPerDay ?? 6));

  const [newRuleTitle, setNewRuleTitle] = useState("");
  const [newRuleCat, setNewRuleCat] = useState<TradingRule["category"]>("SMC");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      name: name.trim() || "Trader",
      defaultPlatformId,
      startingCapital: Math.max(1000, Number(startingCapital) || 50000),
      baseStake: Math.max(10, Number(baseStake) || 500),
      maxDailyLoss: Math.max(0, Number(maxDailyLoss) || 2500),
      maxTradesPerDay: Math.max(1, Number(maxTradesPerDay) || 6),
    });
    pushToast("success", "Preferences saved");
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleTitle.trim()) return;
    saveRule({ id: `r-${Date.now()}`, title: newRuleTitle.trim(), category: newRuleCat, active: true });
    setNewRuleTitle("");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Settings &amp; Rules</h1>
        <p className="text-xs text-ink-muted">Configure Quotex / Forex defaults, INR stake guardrails, and SMC discipline rules.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="card space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <UserCircle2 className="h-4 w-4 text-accent" /> Profile &amp; INR Risk Guardrails
          </h2>
          <div>
            <label className="label-text">Display Name</label>
            <input type="text" className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Email / Gmail</label>
              <input type="text" disabled className="input-field opacity-70" value={user?.email ?? ""} />
            </div>
            <div>
              <label className="label-text">Default Platform</label>
              <select className="input-field" value={defaultPlatformId} onChange={(e) => setDefaultPlatformId(e.target.value as PlatformId)}>
                {PLATFORM_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="label-text">Balance (₹)</label>
              <input type="number" className="input-field font-mono" value={startingCapital} onChange={(e) => setStartingCapital(e.target.value)} />
            </div>
            <div>
              <label className="label-text">Base Stake (₹)</label>
              <input type="number" className="input-field font-mono" value={baseStake} onChange={(e) => setBaseStake(e.target.value)} />
            </div>
            <div>
              <label className="label-text">Daily Lock (₹)</label>
              <input type="number" className="input-field font-mono" value={maxDailyLoss} onChange={(e) => setMaxDailyLoss(e.target.value)} />
            </div>
            <div>
              <label className="label-text">Max Trades</label>
              <input type="number" min={1} className="input-field font-mono" value={maxTradesPerDay} onChange={(e) => setMaxTradesPerDay(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn-primary !py-2 !text-xs">
            <Save className="h-3.5 w-3.5" /> Save Preferences
          </button>
        </form>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Database className="h-4 w-4 text-profit" /> Authentication &amp; Sync
            </h2>
            <p className="mt-2 text-xs text-ink-secondary">
              Mode:{" "}
              <span className="font-semibold text-ink">
                {mode === "supabase" ? "Supabase Cloud (Live Google OAuth)" : "Local Preview Mode (Browser Storage)"}
              </span>
            </p>
            {mode !== "supabase" && (
              <p className="mt-2 rounded-xl border border-accent/30 bg-accent/10 p-3 text-[11px] text-ink-secondary">
                Add your Supabase URL &amp; Anon Key in <code className="font-mono text-ink">.env.local</code> to enable real Gmail OAuth and cloud sync.
              </p>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold text-ink">Data Controls</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={exportBackupJSON} className="btn-secondary !py-2 !text-xs">
                <Download className="h-3.5 w-3.5" /> Backup JSON
              </button>
              <button type="button" onClick={loadDemoData} className="btn-secondary !py-2 !text-xs">
                Restore DeltaTrade Backup (56 Trades)
              </button>
              <button type="button" onClick={clearAllData} className="inline-flex items-center gap-1.5 rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-xs font-semibold text-loss">
                <Trash2 className="h-3.5 w-3.5" /> Clear Data
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
          <ShieldCheck className="h-4 w-4 text-accent" /> SMC &amp; Quotex Discipline Rules
        </h2>
        <form onSubmit={handleAddRule} className="mt-4 flex flex-wrap gap-2">
          <input type="text" className="input-field min-w-[220px] flex-1" placeholder="e.g. Never trade OTC during high-volatility news" value={newRuleTitle} onChange={(e) => setNewRuleTitle(e.target.value)} />
          <select className="input-field !w-36" value={newRuleCat} onChange={(e) => setNewRuleCat(e.target.value as TradingRule["category"])}>
            <option value="SMC">SMC</option>
            <option value="Martingale">Martingale</option>
            <option value="Risk">Risk</option>
            <option value="Psychology">Psychology</option>
          </select>
          <button type="submit" className="btn-primary !py-2 !text-xs"><Plus className="h-4 w-4" /> Add Rule</button>
        </form>
        <div className="mt-4 divide-y divide-border rounded-xl border border-border">
          {rules.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
              <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                <input type="checkbox" checked={r.active} onChange={() => saveRule({ ...r, active: !r.active })} className="h-4 w-4 accent-emerald-500" />
                <span className={r.active ? "font-medium text-ink" : "line-through text-ink-muted"}>{r.title}</span>
              </label>
              <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] text-ink-muted">{r.category}</span>
              <button type="button" onClick={() => deleteRule(r.id)} className="rounded-lg p-1 text-ink-muted hover:text-loss">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

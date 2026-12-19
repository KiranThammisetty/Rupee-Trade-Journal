"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, Edit3, Plus, Trash2 } from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { Modal } from "@/components/ui/modal";
import { MarketType, PlaybookSetup } from "@/lib/types";
import { formatINR } from "@/lib/format";

export default function PlaybookPage() {
  const { playbooks, filteredTrades, savePlaybook, deletePlaybook } = useTrading();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PlaybookSetup | null>(null);

  const [name, setName] = useState("");
  const [marketType, setMarketType] = useState<MarketType | "ALL">("BINARY_LIVE");
  const [timeframe, setTimeframe] = useState("1m / 5m");
  const [description, setDescription] = useState("");
  const [entryText, setEntryText] = useState("");
  const [exitText, setExitText] = useState("");
  const [invalidations, setInvalidations] = useState("");

  const statsMap = useMemo(() => {
    const map = new Map<string, { count: number; wins: number; sumWin: number; sumLossAbs: number; net: number }>();
    for (const t of filteredTrades) {
      if (!t.setupId) continue;
      const cur = map.get(t.setupId) ?? { count: 0, wins: 0, sumWin: 0, sumLossAbs: 0, net: 0 };
      cur.count += 1;
      cur.net += t.netPnl;
      if (t.outcome === "WIN") {
        cur.wins += 1;
        cur.sumWin += t.netPnl;
      } else if (t.outcome === "LOSS") {
        cur.sumLossAbs += Math.abs(t.netPnl);
      }
      map.set(t.setupId, cur);
    }
    return map;
  }, [filteredTrades]);

  const openNew = () => {
    setEditing(null);
    setName("");
    setMarketType("BINARY_LIVE");
    setTimeframe("1m / 5m");
    setDescription("");
    setEntryText("");
    setExitText("");
    setInvalidations("");
    setOpen(true);
  };

  const openEdit = (pb: PlaybookSetup) => {
    setEditing(pb);
    setName(pb.name);
    setMarketType(pb.marketType);
    setTimeframe(pb.timeframe);
    setDescription(pb.description);
    setEntryText(pb.entryCriteria.join("\n"));
    setExitText(pb.exitCriteria.join("\n"));
    setInvalidations(pb.invalidations);
    setOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    savePlaybook({
      id: editing?.id ?? `pb-${Date.now()}`,
      name: name.trim(),
      marketType,
      timeframe: timeframe.trim() || "1m",
      description: description.trim(),
      entryCriteria: entryText.split("\n").map((s) => s.trim()).filter(Boolean),
      exitCriteria: exitText.split("\n").map((s) => s.trim()).filter(Boolean),
      invalidations: invalidations.trim(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    });
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            SMC &amp; Binary Playbook
          </h1>
          <p className="text-xs text-ink-muted">
            Document your Smart Money setups and track auto-aggregated win rate &amp; ₹ P&amp;L.
          </p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary !py-2 !text-xs">
          <Plus className="h-4 w-4" /> New Setup
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {playbooks.map((pb) => {
          const st = statsMap.get(pb.id) ?? { count: 0, wins: 0, sumWin: 0, sumLossAbs: 0, net: 0 };
          const wr = st.count > 0 ? (st.wins / st.count) * 100 : 0;
          const pf = st.sumLossAbs > 0 ? st.sumWin / st.sumLossAbs : st.sumWin > 0 ? 9.99 : 0;
          return (
            <div key={pb.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-accent" />
                    <h3 className="text-base font-bold text-ink">{pb.name}</h3>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {pb.marketType} · TF: {pb.timeframe}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit(pb)} className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => deletePlaybook(pb.id)} className="rounded-lg p-1.5 text-ink-muted hover:bg-loss/10 hover:text-loss">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-secondary">{pb.description}</p>

              <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-border bg-elevated/60 p-3 text-center">
                <div>
                  <p className="text-[10px] text-ink-muted">Trades</p>
                  <p className="font-mono text-sm font-bold text-ink">{st.count}</p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">Win Rate</p>
                  <p className="font-mono text-sm font-bold text-ink">{wr.toFixed(0)}%</p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">PF</p>
                  <p className="font-mono text-sm font-bold text-accent">{pf.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">Net P&amp;L</p>
                  <p className={`font-mono text-xs font-bold tabular-nums sm:text-sm ${st.net >= 0 ? "text-profit" : "text-loss"}`}>
                    {formatINR(st.net, { signed: true, decimals: 0 })}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-profit">Entry Criteria</p>
                  <ul className="list-disc space-y-1 pl-4 text-ink-secondary">
                    {pb.entryCriteria.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-accent">Expiry / Exit</p>
                  <ul className="list-disc space-y-1 pl-4 text-ink-secondary">
                    {pb.exitCriteria.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              </div>

              {pb.invalidations && (
                <p className="mt-3 rounded-lg bg-loss/10 px-3 py-2 text-[11px] text-loss">
                  <strong>Avoid when:</strong> {pb.invalidations}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit — ${editing.name}` : "New SMC / Binary Playbook"} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="label-text">Setup Name *</label>
            <input type="text" required className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. M1 Breaker Block + Sweep" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Market Type</label>
              <select className="input-field" value={marketType} onChange={(e) => setMarketType(e.target.value as MarketType | "ALL")}>
                <option value="ALL">All Markets</option>
                <option value="BINARY_LIVE">Binary Live</option>
                <option value="BINARY_OTC">Binary OTC</option>
                <option value="FOREX">Forex (SMC)</option>
                <option value="METALS">Gold / Metals</option>
                <option value="CRYPTO">Crypto OTC</option>
              </select>
            </div>
            <div>
              <label className="label-text">Timeframe</label>
              <input type="text" className="input-field" value={timeframe} onChange={(e) => setTimeframe(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea rows={2} className="input-field resize-none" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Entry Criteria (one per line)</label>
            <textarea rows={3} className="input-field resize-none" value={entryText} onChange={(e) => setEntryText(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Expiry / Exit Rules (one per line)</label>
            <textarea rows={2} className="input-field resize-none" value={exitText} onChange={(e) => setExitText(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Invalidations / Avoid When</label>
            <input type="text" className="input-field" value={invalidations} onChange={(e) => setInvalidations(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Playbook</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

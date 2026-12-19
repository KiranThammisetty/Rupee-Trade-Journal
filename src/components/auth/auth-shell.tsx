"use client";

import React from "react";
import { ShieldCheck, TrendingUp, Calculator, Brain } from "lucide-react";
import { BrandLogo } from "@/components/ui/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-canvas">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:flex">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative z-10">
          <BrandLogo />
        </div>

        <div className="relative z-10 my-auto max-w-lg py-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-profit">
            <span className="h-1.5 w-1.5 rounded-full bg-profit" />
            Built for Quotex Binary Options · Forex · SMC
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink xl:text-4xl">
            Journal every <span className="text-accent">UP / DOWN</span> &amp; SMC
            setup in <span className="text-profit">₹ Rupees</span>.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            Track Quotex fixed-time binary payouts (Live &amp; OTC), Forex/Gold SMC
            entries, Order Blocks, FVG, Liquidity Sweeps, Martingale steps, and
            Killzone sessions — strictly in INR (₹).
          </p>

          <div className="mt-8 rounded-2xl border border-border bg-canvas/80 p-5 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  Quotex + Forex SMC Net P&amp;L (INR)
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-profit">
                  +₹38,420.00
                </p>
              </div>
              <span className="rounded-lg bg-profit/15 px-2.5 py-1 font-mono text-xs font-semibold text-profit">
                68.2% Win Rate
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
              <div>
                <p className="text-[10px] text-ink-muted">Avg Payout</p>
                <p className="font-mono text-sm font-semibold text-ink">86.4%</p>
              </div>
              <div>
                <p className="text-[10px] text-ink-muted">Break-Even WR</p>
                <p className="font-mono text-sm font-semibold text-warn">53.6%</p>
              </div>
              <div>
                <p className="text-[10px] text-ink-muted">SMC Discipline</p>
                <p className="font-mono text-sm font-semibold text-accent">89 / 100</p>
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 text-xs text-ink-secondary">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 shrink-0 text-accent" />
              <span>Compounding &amp; Martingale planner</span>
            </div>
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 shrink-0 text-profit" />
              <span>Live vs OTC &amp; mistake cost (₹)</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 shrink-0 text-accent" />
              <span>OB, FVG, BOS &amp; Sweep analytics</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-profit" />
              <span>G2+ revenge &amp; daily loss alerts</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-ink-muted">
          Strict INR (₹) stakes &amp; payouts · IST Killzone session tracking
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandLogo />
        </div>
        <div className="w-full max-w-[420px]">{children}</div>
      </div>
    </div>
  );
}

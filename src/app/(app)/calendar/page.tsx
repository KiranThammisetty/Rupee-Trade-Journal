"use client";

import React from "react";
import { Plus } from "lucide-react";
import { useTrading } from "@/context/trading-context";
import { PnLCalendar } from "@/components/dashboard/pnl-calendar";

export default function CalendarPage() {
  const { filteredTrades, openEditTradeModal, openNewTradeModal } = useTrading();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            P&amp;L Calendar Heatmap
          </h1>
          <p className="text-xs text-ink-muted">
            Daily net P&amp;L in Indian Rupees (₹) after brokerage &amp; statutory taxes. Click any day to inspect trades.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewTradeModal()}
          className="btn-primary !py-2 !text-xs"
        >
          <Plus className="h-4 w-4" /> Log Trade (₹)
        </button>
      </div>

      <div className="card p-5">
        <PnLCalendar
          trades={filteredTrades}
          onSelectTrade={openEditTradeModal}
          onAddTradeForDate={(d) => openNewTradeModal(d)}
        />
      </div>
    </div>
  );
}

"use client";

import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useTrading } from "@/context/trading-context";

export function ToastContainer() {
  const { toasts, dismissToast } = useTrading();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 md:bottom-5">
      {toasts.map((t) => {
        const Icon =
          t.type === "success"
            ? CheckCircle2
            : t.type === "error"
              ? XCircle
              : Info;
        const accent =
          t.type === "success"
            ? "border-profit/40 text-profit"
            : t.type === "error"
              ? "border-loss/40 text-loss"
              : "border-accent/40 text-accent";
        return (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 rounded-xl border bg-surface/95 px-3.5 py-3 shadow-xl backdrop-blur ${accent}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1 text-xs font-medium text-ink">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

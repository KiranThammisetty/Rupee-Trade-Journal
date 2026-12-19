/**
 * Strict Indian Rupee (INR / ₹) formatting utilities + IST Forex/SMC Killzone helpers.
 */

import { KillzoneSession } from "./types";

const INR_FULL = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INR_WHOLE = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatINR(
  value: number,
  options?: { decimals?: 0 | 2; signed?: boolean }
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const decimals = options?.decimals ?? 2;
  const absFormatted =
    decimals === 0
      ? INR_WHOLE.format(Math.abs(safe))
      : INR_FULL.format(Math.abs(safe));

  if (safe < -0.004) return `-${absFormatted}`;
  if (options?.signed && safe > 0.004) return `+${absFormatted}`;
  return absFormatted;
}

export function formatINRCompact(
  value: number,
  options?: { signed?: boolean }
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  let body: string;

  if (abs >= 1_00_00_000) {
    body = `₹${(abs / 1_00_00_000).toFixed(2)}Cr`;
  } else if (abs >= 1_00_000) {
    body = `₹${(abs / 1_00_000).toFixed(2)}L`;
  } else if (abs >= 1_000) {
    body = `₹${(abs / 1_000).toFixed(1)}K`;
  } else {
    body = `₹${Math.round(abs)}`;
  }

  if (safe < -0.004) return `-${body}`;
  if (options?.signed && safe > 0.004) return `+${body}`;
  return body;
}

export function formatPercent(value: number, signed = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = signed && safe > 0 ? "+" : "";
  return `${sign}${safe.toFixed(1)}%`;
}

export function formatR(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}R`;
}

export function formatISTDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate.includes("T") ? isoOrDate : `${isoOrDate}T12:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatISTShortDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate.includes("T") ? isoOrDate : `${isoOrDate}T12:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
  }).format(d);
}

export function formatISTTime(timeOrIso: string): string {
  if (!timeOrIso) return "—";
  if (/^\d{2}:\d{2}$/.test(timeOrIso)) {
    const [hStr, mStr] = timeOrIso.split(":");
    const h = Number(hStr);
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${mStr} ${period}`;
  }
  const d = new Date(timeOrIso);
  if (Number.isNaN(d.getTime())) return timeOrIso;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

/**
 * Returns Indian Financial Year label (April 1 to March 31), e.g., "FY 2026-27"
 */
export function getIndianFY(dateStr: string): string {
  const d = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return getCurrentIndianFY();
  const year = d.getFullYear();
  const month = d.getMonth();
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `FY ${startYear}-${endShort}`;
}

export function getCurrentIndianFY(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `FY ${startYear}-${endShort}`;
}

export function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Maps an IST HH:MM timestamp to a Forex / SMC Killzone session.
 */
export function detectKillzoneFromIST(timeHHMM: string, isOTC = false): KillzoneSession {
  if (isOTC) return "OTC / Off-Session";
  if (!timeHHMM || !/^\d{2}:\d{2}/.test(timeHHMM)) return "London/NY Overlap (5:30–9:30 PM)";
  const [h, m] = timeHHMM.split(":").map(Number);
  const mins = h * 60 + m;
  if (mins >= 5 * 60 + 30 && mins < 10 * 60 + 30) return "Asian (5:30–10:30 AM)";
  if (mins >= 12 * 60 + 30 && mins < 16 * 60 + 30) return "London (12:30–4:30 PM)";
  if (mins >= 17 * 60 + 30 && mins < 21 * 60 + 30) return "London/NY Overlap (5:30–9:30 PM)";
  if (mins >= 18 * 60 + 30 && mins < 23 * 60) return "New York (6:30–10:30 PM)";
  return "OTC / Off-Session";
}

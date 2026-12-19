export type NewsImpact = "High" | "Medium" | "Low" | "Holiday";

export interface EconomicEvent {
  id: string;
  title: string;
  country: string; // USD, EUR, GBP, JPY, AUD, CAD, CHF, NZD, CNY
  dateISO: string;
  istDate: string; // YYYY-MM-DD
  istDateLabel: string; // e.g. "Fri, 19 Dec"
  istTime: string; // e.g. "07:00 PM"
  timestampMs: number;
  impact: NewsImpact;
  forecast: string;
  previous: string;
}

export interface NewsFeedResponse {
  source: "live" | "fallback";
  updatedAt: string;
  message?: string;
  events: EconomicEvent[];
}

export const CURRENCY_META: Record<string, { flag: string; name: string }> = {
  USD: { flag: "US", name: "US Dollar" },
  EUR: { flag: "EU", name: "Euro" },
  GBP: { flag: "GB", name: "British Pound" },
  JPY: { flag: "JP", name: "Japanese Yen" },
  AUD: { flag: "AU", name: "Australian Dollar" },
  CAD: { flag: "CA", name: "Canadian Dollar" },
  CHF: { flag: "CH", name: "Swiss Franc" },
  NZD: { flag: "NZ", name: "New Zealand Dollar" },
  CNY: { flag: "CN", name: "Chinese Yuan" },
};

export function toISTParts(isoStr: string) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) {
    return {
      timestampMs: 0,
      istDate: "",
      istDateLabel: isoStr,
      istTime: "—",
    };
  }
  const istDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);

  const istDateLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(d);

  const istTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .toUpperCase();

  return {
    timestampMs: d.getTime(),
    istDate,
    istDateLabel,
    istTime,
  };
}

export function formatTimeRemaining(diffMs: number): string {
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  if (absMins < 1) return "right now";
  const suffix = diffMs >= 0 ? "from now" : "ago";
  if (absMins < 60) return `${absMins}m ${suffix}`;
  const h = Math.floor(absMins / 60);
  const m = absMins % 60;
  if (h < 24) return m > 0 ? `${h}h ${m}m ${suffix}` : `${h}h ${suffix}`;
  const days = Math.floor(h / 24);
  return `${days}d ${h % 24}h ${suffix}`;
}

export function normalizeImpact(raw: string): NewsImpact {
  const s = String(raw || "").toLowerCase();
  if (s.includes("high")) return "High";
  if (s.includes("med")) return "Medium";
  if (s.includes("hol")) return "Holiday";
  return "Low";
}

/**
 * Built-in realistic recurring major economic events used ONLY when the live
 * Forex Factory feed is unreachable (offline / rate-limited).
 */
export function buildFallbackEvents(): EconomicEvent[] {
  const now = new Date();
  const makeIso = (offsetHours: number) =>
    new Date(now.getTime() + offsetHours * 3600_000).toISOString();

  const seeds: {
    title: string;
    country: string;
    offsetHours: number;
    impact: NewsImpact;
    forecast: string;
    previous: string;
  }[] = [
    {
      title: "Core PCE Price Index m/m",
      country: "USD",
      offsetHours: 2.5,
      impact: "High",
      forecast: "0.2%",
      previous: "0.3%",
    },
    {
      title: "Revised UoM Consumer Sentiment",
      country: "USD",
      offsetHours: 4.0,
      impact: "Medium",
      forecast: "74.0",
      previous: "74.0",
    },
    {
      title: "EUR Consumer Confidence",
      country: "EUR",
      offsetHours: 6.5,
      impact: "Low",
      forecast: "-14",
      previous: "-14",
    },
    {
      title: "BOJ Policy Rate & Press Conference",
      country: "JPY",
      offsetHours: -5.0,
      impact: "High",
      forecast: "0.25%",
      previous: "0.25%",
    },
    {
      title: "GBP Retail Sales m/m",
      country: "GBP",
      offsetHours: -2.0,
      impact: "Medium",
      forecast: "0.5%",
      previous: "-0.7%",
    },
    {
      title: "US Unemployment Claims",
      country: "USD",
      offsetHours: 26,
      impact: "High",
      forecast: "225K",
      previous: "220K",
    },
    {
      title: "CAD Core Retail Sales m/m",
      country: "CAD",
      offsetHours: 27,
      impact: "Medium",
      forecast: "0.4%",
      previous: "0.9%",
    },
    {
      title: "ECB Economic Bulletin",
      country: "EUR",
      offsetHours: 48,
      impact: "Low",
      forecast: "",
      previous: "",
    },
  ];

  return seeds
    .map((s, i) => {
      const iso = makeIso(s.offsetHours);
      const parts = toISTParts(iso);
      return {
        id: `fb-${i}`,
        title: s.title,
        country: s.country,
        dateISO: iso,
        ...parts,
        impact: s.impact,
        forecast: s.forecast,
        previous: s.previous,
      };
    })
    .sort((a, b) => a.timestampMs - b.timestampMs);
}

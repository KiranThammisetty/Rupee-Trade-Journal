import { NextResponse } from "next/server";
import {
  buildFallbackEvents,
  EconomicEvent,
  NewsFeedResponse,
  normalizeImpact,
  toISTParts,
} from "@/lib/news";

export const dynamic = "force-dynamic";

interface RawFFItem {
  title?: string;
  country?: string;
  date?: string;
  impact?: string;
  forecast?: string;
  previous?: string;
}

// Lightweight in-memory cache (15 min) to avoid hitting Forex Factory rate limits
let cachedPayload: { expiresAt: number; data: NewsFeedResponse } | null = null;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("refresh") === "1";

  if (!force && cachedPayload && Date.now() < cachedPayload.expiresAt) {
    return NextResponse.json(cachedPayload.data);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const res = await fetch("https://nfs.faireconomy.media/ff_calendar_thisweek.json", {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "RupeeTrade-Journal/1.0",
      },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Feed returned HTTP ${res.status}`);
    }

    const raw = (await res.json()) as RawFFItem[];
    if (!Array.isArray(raw)) {
      throw new Error("Unexpected feed format");
    }

    const events: EconomicEvent[] = raw
      .filter((item) => item && item.title && item.date)
      .map((item, idx) => {
        const iso = String(item.date);
        const parts = toISTParts(iso);
        return {
          id: `ff-${idx}-${parts.timestampMs}`,
          title: String(item.title),
          country: String(item.country || "USD").toUpperCase(),
          dateISO: iso,
          ...parts,
          impact: normalizeImpact(String(item.impact || "Low")),
          forecast: String(item.forecast || ""),
          previous: String(item.previous || ""),
        };
      })
      .sort((a, b) => a.timestampMs - b.timestampMs);

    const payload: NewsFeedResponse = {
      source: "live",
      updatedAt: new Date().toISOString(),
      events,
    };

    cachedPayload = {
      expiresAt: Date.now() + 5 * 60 * 1000, // 5-minute refresh for live daily news
      data: payload,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const fallback: NewsFeedResponse = {
      source: "fallback",
      updatedAt: new Date().toISOString(),
      message:
        err instanceof Error
          ? `Live Forex Factory feed temporarily unavailable (${err.message}). Showing sample major events.`
          : "Live feed unavailable. Showing sample major events.",
      events: buildFallbackEvents(),
    };
    return NextResponse.json(fallback);
  }
}

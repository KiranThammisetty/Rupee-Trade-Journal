"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { PlatformId, UserProfile } from "@/lib/types";

const LOCAL_USERS_KEY = "rtj_local_users_v2";
const LOCAL_SESSION_KEY = "rtj_local_session_v2";

interface LocalUserRecord {
  profile: UserProfile;
  passwordHash?: string;
}

interface AuthResult {
  error?: string;
  needsEmailConfirmation?: boolean;
  message?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  mode: "supabase" | "local";
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    startingCapital: number;
    defaultPlatformId: PlatformId;
  }) => Promise<AuthResult>;
  signInWithGoogle: (previewInfo?: { email: string; name: string }) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return btoa(`${salt}:${password}`);
  }
  const data = new TextEncoder().encode(`${salt}::${password}`);
  const buf = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readLocalUsers(): LocalUserRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUserRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function getLocalSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(LOCAL_SESSION_KEY);
}

function setLocalSessionId(id: string | null) {
  if (typeof window === "undefined") return;
  if (id) window.localStorage.setItem(LOCAL_SESSION_KEY, id);
  else window.localStorage.removeItem(LOCAL_SESSION_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const mode: "supabase" | "local" = isSupabaseConfigured ? "supabase" : "local";

  const loadSupabaseProfile = useCallback(
    async (
      authUserId: string,
      fallbackEmail: string,
      meta: Record<string, unknown>,
      appMeta: Record<string, unknown>
    ) => {
      const supabase = getSupabaseClient();
      if (!supabase) return null;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUserId)
        .maybeSingle();

      if (data) {
        return {
          id: data.id,
          email: data.email || fallbackEmail,
          name: data.name || "Trader",
          avatarUrl: data.avatar_url || undefined,
          authProvider: (data.auth_provider === "google" ? "google" : "email") as "google" | "email",
          defaultPlatformId: (data.default_broker_id || "quotex") as PlatformId,
          startingCapital: Number(data.starting_capital) || 50000,
          baseStake: Math.round((Number(data.starting_capital) || 50000) * 0.02),
          maxDailyLoss: Number(data.max_daily_loss) || 2500,
          maxTradesPerDay: Number(data.max_trades_per_day) || 6,
          riskPerTradePct: Number(data.risk_per_trade_pct) || 2,
          createdAt: data.created_at || new Date().toISOString(),
        } satisfies UserProfile;
      }

      const name =
        (meta?.full_name as string) ||
        (meta?.name as string) ||
        fallbackEmail.split("@")[0] ||
        "Trader";
      const provider = appMeta?.provider === "google" ? "google" : "email";
      const profile: UserProfile = {
        id: authUserId,
        email: fallbackEmail,
        name,
        avatarUrl: (meta?.avatar_url as string) || undefined,
        authProvider: provider,
        defaultPlatformId: "quotex",
        startingCapital: 50000,
        baseStake: 500,
        maxDailyLoss: 2500,
        maxTradesPerDay: 6,
        riskPerTradePct: 2,
        createdAt: new Date().toISOString(),
      };
      await supabase.from("profiles").upsert({
        id: profile.id,
        email: profile.email,
        name: profile.name,
        avatar_url: profile.avatarUrl ?? null,
        auth_provider: profile.authProvider,
        default_broker_id: profile.defaultPlatformId,
        starting_capital: profile.startingCapital,
        max_daily_loss: profile.maxDailyLoss,
        max_trades_per_day: profile.maxTradesPerDay,
        risk_per_trade_pct: profile.riskPerTradePct,
      });
      return profile;
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (!supabase) {
          if (active) setLoading(false);
          return;
        }
        const { data } = await supabase.auth.getSession();
        if (data.session?.user && active) {
          const u = data.session.user;
          const profile = await loadSupabaseProfile(
            u.id,
            u.email ?? "",
            u.user_metadata ?? {},
            u.app_metadata ?? {}
          );
          if (active) setUser(profile);
        }
        if (active) setLoading(false);

        const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (!active) return;
          if (session?.user) {
            const u = session.user;
            const profile = await loadSupabaseProfile(
              u.id,
              u.email ?? "",
              u.user_metadata ?? {},
              u.app_metadata ?? {}
            );
            if (active) setUser(profile);
          } else {
            setUser(null);
          }
        });
        return () => {
          sub.subscription.unsubscribe();
        };
      } else {
        const sessionId = getLocalSessionId();
        if (sessionId) {
          const users = readLocalUsers();
          const match = users.find((u) => u.profile.id === sessionId);
          if (match && active) setUser(match.profile);
          else setLocalSessionId(null);
        }
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [loadSupabaseProfile]);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return { error: "Please enter both email and password." };

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: "Supabase client unavailable." };
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) return { error: error.message };
      return {};
    }

    const users = readLocalUsers();
    const record = users.find((u) => u.profile.email.toLowerCase() === cleanEmail);
    if (!record) return { error: "No account found with this email. Please Sign Up first." };
    if (record.profile.authProvider === "google" && !record.passwordHash) {
      return { error: "This account uses Gmail Sign-In. Click 'Continue with Google'." };
    }
    const hash = await hashPassword(password, cleanEmail);
    if (hash !== record.passwordHash) return { error: "Incorrect password. Please try again." };
    setLocalSessionId(record.profile.id);
    setUser(record.profile);
    return {};
  }, []);

  const signUpWithEmail = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      startingCapital: number;
      defaultPlatformId: PlatformId;
    }): Promise<AuthResult> => {
      const cleanEmail = params.email.trim().toLowerCase();
      const cleanName = params.name.trim() || cleanEmail.split("@")[0];
      const cap = params.startingCapital || 50000;

      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (!supabase) return { error: "Supabase client unavailable." };
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: params.password,
          options: {
            data: { full_name: cleanName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) return { error: error.message };
        if (data.user && data.session) {
          await supabase.from("profiles").upsert({
            id: data.user.id,
            email: cleanEmail,
            name: cleanName,
            auth_provider: "email",
            default_broker_id: params.defaultPlatformId,
            starting_capital: cap,
          });
          return {};
        }
        return {
          needsEmailConfirmation: true,
          message: "Verification email sent! Check your inbox to activate your account.",
        };
      }

      const users = readLocalUsers();
      if (users.some((u) => u.profile.email.toLowerCase() === cleanEmail)) {
        return { error: "An account with this email already exists. Please Sign In." };
      }
      const passwordHash = await hashPassword(params.password, cleanEmail);
      const profile: UserProfile = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        email: cleanEmail,
        authProvider: "email",
        defaultPlatformId: params.defaultPlatformId,
        startingCapital: cap,
        baseStake: Math.max(100, Math.round(cap * 0.01)),
        maxDailyLoss: Math.round(cap * 0.05),
        maxTradesPerDay: 6,
        riskPerTradePct: 2,
        createdAt: new Date().toISOString(),
      };
      users.push({ profile, passwordHash });
      writeLocalUsers(users);
      setLocalSessionId(profile.id);
      setUser(profile);
      return {};
    },
    []
  );

  const signInWithGoogle = useCallback(
    async (previewInfo?: { email: string; name: string }): Promise<AuthResult> => {
      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (!supabase) return { error: "Supabase client unavailable." };
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            queryParams: { access_type: "offline", prompt: "select_account" },
          },
        });
        if (error) return { error: error.message };
        return {};
      }

      const gmail = (previewInfo?.email ?? "trader.india@gmail.com").trim().toLowerCase();
      if (!gmail.includes("@")) return { error: "Please enter a valid Gmail address." };
      const rawName = (previewInfo?.name ?? gmail.split("@")[0].replace(/[._]/g, " ")).trim();
      const prettyName = rawName
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(" ");

      const users = readLocalUsers();
      const existing = users.find((u) => u.profile.email.toLowerCase() === gmail);
      if (existing) {
        setLocalSessionId(existing.profile.id);
        setUser(existing.profile);
        return {};
      }

      const profile: UserProfile = {
        id: `gmail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: prettyName || "SMC Trader",
        email: gmail,
        authProvider: "google",
        defaultPlatformId: "quotex",
        startingCapital: 50000,
        baseStake: 500,
        maxDailyLoss: 2500,
        maxTradesPerDay: 6,
        riskPerTradePct: 2,
        createdAt: new Date().toISOString(),
      };
      users.push({ profile });
      writeLocalUsers(users);
      setLocalSessionId(profile.id);
      setUser(profile);
      return {};
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return { error: "Please enter your email address." };

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: "Supabase client unavailable." };
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (error) return { error: error.message };
      return { message: "Password reset link sent to your email." };
    }

    const users = readLocalUsers();
    if (!users.some((u) => u.profile.email.toLowerCase() === cleanEmail)) {
      return { error: "No local account found with that email." };
    }
    return {
      message: "Local preview mode: connect Supabase SMTP in .env.local for real reset emails.",
    };
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      setLocalSessionId(null);
    }
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      const updated = { ...user, ...patch };
      setUser(updated);

      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase
            .from("profiles")
            .update({
              name: updated.name,
              default_broker_id: updated.defaultPlatformId,
              starting_capital: updated.startingCapital,
              max_daily_loss: updated.maxDailyLoss,
              max_trades_per_day: updated.maxTradesPerDay,
              risk_per_trade_pct: updated.riskPerTradePct,
            })
            .eq("id", updated.id);
        }
      } else {
        const users = readLocalUsers();
        const idx = users.findIndex((u) => u.profile.id === updated.id);
        if (idx >= 0) {
          users[idx].profile = updated;
          writeLocalUsers(users);
        }
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        mode,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

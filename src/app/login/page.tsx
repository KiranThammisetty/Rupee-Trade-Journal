"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/ui/logo";
import { GooglePreviewModal } from "@/components/auth/google-preview-modal";
import { useAuth } from "@/context/auth-context";

export default function LoginPage() {
  const { user, loading, mode, signInWithEmail, signInWithGoogle } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (res.error) setError(res.error);
    else router.replace("/dashboard");
  };

  const handleGoogleClick = async () => {
    setError(null);
    if (mode === "supabase") {
      setSubmitting(true);
      const res = await signInWithGoogle();
      setSubmitting(false);
      if (res.error) setError(res.error);
    } else {
      setGoogleModalOpen(true);
    }
  };

  const handleGooglePreviewConfirm = async (gmail: string, name: string) => {
    const res = await signInWithGoogle({ email: gmail, name });
    setGoogleModalOpen(false);
    if (res.error) setError(res.error);
    else router.replace("/dashboard");
  };

  return (
    <AuthShell>
      <div className="card p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight text-ink">Sign in</h2>
            <span className="rounded-full border border-border bg-elevated px-2.5 py-0.5 text-[10px] font-medium text-ink-muted">
              {mode === "supabase" ? "Cloud OAuth Ready" : "Local Preview"}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">
            Welcome back to your Indian Rupee (₹) trading journal.
          </p>
        </div>

        {/* Google / Gmail OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-all hover:bg-subtle active:scale-[0.99] disabled:opacity-50"
        >
          <GoogleIcon className="h-4 w-4" />
          Continue with Google (Gmail)
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-muted">
          <div className="h-px flex-1 bg-border" />
          or sign in with email
          <div className="h-px flex-1 bg-border" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs font-medium text-loss">
            {error}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              className="input-field"
              placeholder="name@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-ink-secondary" htmlFor="login-password">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-medium text-accent hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                className="input-field pr-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-secondary">
          New to RupeeTrade?{" "}
          <Link href="/signup" className="font-semibold text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <GooglePreviewModal
        open={googleModalOpen}
        onClose={() => setGoogleModalOpen(false)}
        onConfirm={handleGooglePreviewConfirm}
      />
    </AuthShell>
  );
}

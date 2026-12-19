"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/ui/logo";
import { GooglePreviewModal } from "@/components/auth/google-preview-modal";
import { useAuth } from "@/context/auth-context";
import { PLATFORM_LIST } from "@/lib/charges";
import { PlatformId } from "@/lib/types";

export default function SignUpPage() {
  const { user, loading, mode, signUpWithEmail, signInWithGoogle } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [startingCapital, setStartingCapital] = useState("50000");
  const [defaultPlatformId, setDefaultPlatformId] = useState<PlatformId>("quotex");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    setSubmitting(true);
    const res = await signUpWithEmail({
      name,
      email,
      password,
      startingCapital: Math.max(1000, Number(startingCapital) || 50000),
      defaultPlatformId,
    });
    setSubmitting(false);
    if (res.error) setError(res.error);
    else if (res.needsEmailConfirmation) setSuccessMsg(res.message ?? "Check your inbox.");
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

  const handleGooglePreviewConfirm = async (gmail: string, displayName: string) => {
    const res = await signInWithGoogle({ email: gmail, name: displayName });
    setGoogleModalOpen(false);
    if (res.error) setError(res.error);
    else router.replace("/dashboard");
  };

  return (
    <AuthShell>
      <div className="card p-6 sm:p-8">
        <div className="mb-5">
          <h2 className="text-xl font-bold tracking-tight text-ink">Create account</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Start journaling Quotex Binary &amp; Forex SMC trades in INR (₹).
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-all hover:bg-subtle active:scale-[0.99] disabled:opacity-50"
        >
          <GoogleIcon className="h-4 w-4" />
          Sign up with Google (Gmail)
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-muted">
          <div className="h-px flex-1 bg-border" />
          or with email
          <div className="h-px flex-1 bg-border" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs font-medium text-loss">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-profit/40 bg-profit/10 px-3.5 py-2.5 text-xs font-medium text-profit">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="label-text" htmlFor="signup-name">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              className="input-field"
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="label-text" htmlFor="signup-email">
              Email address
            </label>
            <input
              id="signup-email"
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
            <label className="label-text" htmlFor="signup-password">
              Password (min 6 characters)
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="new-password"
                className="input-field pr-10"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text" htmlFor="signup-capital">
                Capital (₹)
              </label>
              <input
                id="signup-capital"
                type="number"
                min={1000}
                step={1000}
                className="input-field font-mono tabular-nums"
                value={startingCapital}
                onChange={(e) => setStartingCapital(e.target.value)}
              />
            </div>
            <div>
              <label className="label-text" htmlFor="signup-broker">
                Default platform
              </label>
              <select
                id="signup-broker"
                className="input-field"
                value={defaultPlatformId}
                onChange={(e) => setDefaultPlatformId(e.target.value as PlatformId)}
              >
                {PLATFORM_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-1 w-full">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-secondary">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Sign in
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

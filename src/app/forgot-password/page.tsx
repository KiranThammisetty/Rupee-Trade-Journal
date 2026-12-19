"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useAuth } from "@/context/auth-context";

export default function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setBusy(true);
    const res = await sendPasswordReset(email);
    setBusy(false);
    if (res.error) setError(res.error);
    else setMsg(res.message ?? "Reset email sent.");
  };

  return (
    <AuthShell>
      <div className="card p-6 sm:p-8">
        <Link
          href="/login"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <h2 className="text-xl font-bold tracking-tight text-ink">Reset password</h2>
        <p className="mt-1 text-xs text-ink-secondary">
          Enter your email address and we&apos;ll send you a reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs font-medium text-loss">
            {error}
          </div>
        )}
        {msg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-profit/40 bg-profit/10 px-3.5 py-2.5 text-xs font-medium text-profit">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label-text">Email address</label>
            <input
              type="email"
              required
              className="input-field"
              placeholder="name@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send Reset Link
          </button>
        </form>
      </div>
    </AuthShell>
  );
}

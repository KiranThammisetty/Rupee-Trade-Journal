"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { GoogleIcon } from "@/components/ui/logo";
import { Info } from "lucide-react";

export function GooglePreviewModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (email: string, name: string) => Promise<void>;
}) {
  const [email, setEmail] = useState("kiran.trader@gmail.com");
  const [name, setName] = useState("Kiran Trader");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await onConfirm(email, name);
    setBusy(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Continue with Gmail (Google)"
      subtitle="Local Workspace Preview — instant sign-in while Supabase OAuth is not configured"
      maxWidthClass="max-w-md"
    >
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent/10 p-3 text-xs text-ink-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>
          To activate live Google OAuth consent, add{" "}
          <code className="rounded bg-elevated px-1 py-0.5 font-mono text-[11px] text-ink">
            NEXT_PUBLIC_SUPABASE_URL
          </code>{" "}
          &amp;{" "}
          <code className="rounded bg-elevated px-1 py-0.5 font-mono text-[11px] text-ink">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          in <code className="font-mono text-[11px]">.env.local</code> (see{" "}
          <code className="font-mono text-[11px]">README.md</code>).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label-text">Gmail Address</label>
          <input
            type="email"
            required
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@gmail.com"
          />
        </div>
        <div>
          <label className="label-text">Display Name</label>
          <input
            type="text"
            required
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            <GoogleIcon className="h-4 w-4" />
            {busy ? "Signing in..." : "Continue with Gmail"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

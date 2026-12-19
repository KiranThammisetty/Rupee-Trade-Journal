"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { BrandLogo } from "@/components/ui/logo";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handle = async () => {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.getSession();
      }
      router.replace("/dashboard");
    };
    handle();
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas">
      <BrandLogo />
      <p className="text-xs text-ink-muted">Completing Google authentication...</p>
    </div>
  );
}

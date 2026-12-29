"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const next = searchParams.get("next") || "/portal/teacher";

    async function handleAuth() {
      // 1. Handle PKCE (?code=...) if present
      const code = searchParams.get("code");
      if (code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }
        router.replace(next);
        return;
      }

      // 2. Handle implicit invite/reset links (#access_token=...&refresh_token=...)
      const hash = window.location.hash.substring(1);
      if (hash) {
        const params = new URLSearchParams(hash);
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");

        if (access_token && refresh_token) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (sessionError) {
            setError(sessionError.message);
            return;
          }

          const type = params.get("type");
          if (type === "invite" || type === "recovery") {
            router.replace(`/auth/set-password?next=${encodeURIComponent(next)}`);
          } else {
            router.replace(next);
          }
          return;
        }

      }

      // 3. Fallback: check if session is already active
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.replace(next);
      } else {
        setError("Invite link is invalid or has expired.");
      }
    }

    handleAuth();
  }, [router, searchParams]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-red-600">Sign-in failed</h1>
          <p className="mt-2 text-sm text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <p className="text-sm text-gray-600">Signing you in...</p>
    </div>
  );
}

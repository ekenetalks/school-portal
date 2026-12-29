"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function getSafeNextPath(raw: string | null): string {
  if (!raw) return "/portal";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("://")) {
    return raw;
  }
  return "/portal";
}

function MfaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadFactor() {
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (!active) return;

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const { data: factorsData, error: factorsError } =
        await supabase.auth.mfa.listFactors();

      if (!active) return;

      if (factorsError) {
        setError("Could not load verification methods. Please sign in again.");
        setInitializing(false);
        return;
      }

      const verifiedTotp = factorsData.totp.find(
        (factor) => factor.status === "verified"
      );

      if (!verifiedTotp) {
        router.replace(nextPath);
        return;
      }

      setFactorId(verifiedTotp.id);
      setInitializing(false);
    }

    loadFactor();

    return () => {
      active = false;
    };
  }, [router, nextPath]);

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!factorId) return;

    const cleanCode = code.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();

      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId });

      if (challengeError || !challengeData) {
        setError("Unable to start verification. Please try again.");
        setLoading(false);
        return;
      }

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: cleanCode,
      });

      if (verifyError) {
        setError("Invalid or expired code. Please try again.");
        setCode("");
        setLoading(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[var(--brand-100)] via-[#f8fcfe] to-white px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[var(--brand-300)]/60 bg-white p-7 shadow-sm sm:p-8">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-950)] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--brand-950)] sm:text-2xl">
            Two-Factor Verification
          </h1>
          <p className="mt-1 text-sm text-[var(--brand-700)]">
            Enter the 6-digit code from your authenticator app
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {initializing ? (
          <div className="py-8 text-center text-sm text-[var(--brand-700)]">
            Checking verification status...
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label
                htmlFor="totp-code"
                className="mb-1.5 block text-sm font-medium text-[var(--brand-950)]"
              >
                Verification code
              </label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-700)]"
                  aria-hidden="true"
                />
                <input
                  id="totp-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  autoFocus
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="tabular-code w-full rounded-lg border border-[var(--brand-300)] bg-white py-2.5 pl-10 pr-3 text-center text-lg font-semibold tracking-[0.35em] text-[var(--brand-950)] placeholder:text-[var(--brand-700)]/40 transition focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="mt-2 w-full rounded-lg bg-[var(--brand-950)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full rounded-lg border border-[var(--brand-300)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--brand-700)] transition hover:bg-[var(--brand-100)]"
            >
              Cancel & Sign out
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

function MfaFallback() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[var(--brand-100)] via-[#f8fcfe] to-white px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[var(--brand-300)]/60 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-[var(--brand-700)]">
          Checking verification status...
        </p>
      </div>
    </main>
  );
}

export default function MfaPage() {
  return (
    <Suspense fallback={<MfaFallback />}>
      <MfaContent />
    </Suspense>
  );
}

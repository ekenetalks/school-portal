import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f8fcfe] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--brand-300)]/70 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-bold uppercase tracking-widest text-[var(--brand-700)]">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--brand-950)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--brand-700)]">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/portal"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-[var(--brand-950)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)]"
        >
          Back to Portal
        </Link>
      </div>
    </main>
  );
}

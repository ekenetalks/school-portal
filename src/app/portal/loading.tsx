export default function PortalLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading portal">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-[var(--brand-300)]/40" />
        <div className="h-4 w-72 rounded-md bg-[var(--brand-100)]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-[var(--brand-300)]/50 bg-white p-5"
          >
            <div className="h-10 w-10 rounded-xl bg-[var(--brand-100)]" />
            <div className="mt-4 h-3 w-24 rounded bg-[var(--brand-100)]" />
            <div className="mt-2 h-6 w-20 rounded bg-[var(--brand-300)]/40" />
          </div>
        ))}
      </div>

      <div className="h-64 rounded-2xl border border-[var(--brand-300)]/50 bg-white" />
    </div>
  );
}

import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export default async function StudentFeesPage() {
  const viewer = await requireRole(["student", "parent"]);
  const supabase = await createClient();

  const { data: targets } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .or(`id.eq.${viewer.userId},guardian_id.eq.${viewer.userId}`);

  const student =
    targets?.find((p) => p.role === "student") ?? targets?.[0] ?? null;
  const studentId = student?.id ?? viewer.userId;

  const { data: entries, error } = await supabase
    .from("payments_ledger")
    .select("id, entry_type, amount, currency, payment_method, receipt_code, term, academic_year, notes, created_at")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Fee History & Receipts
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Read-only ledger receipts for {student?.full_name ?? viewer.fullName}.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          Unable to load fee history right now.
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Receipt</th>
                <th className="px-4 py-3 font-semibold">Term</th>
                <th className="px-4 py-3 font-semibold">Method</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-300)]/40">
              {!entries || entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                  >
                    No payment entries recorded yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isReversal = entry.entry_type === "reversal";
                  return (
                    <tr key={entry.id} className="hover:bg-[var(--brand-100)]/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--brand-950)]">
                        {entry.receipt_code}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                        {entry.term} · {entry.academic_year}
                      </td>
                      <td className="px-4 py-3 text-xs uppercase text-[var(--brand-700)]">
                        {entry.payment_method.replace("_", " ")}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          isReversal ? "text-red-700" : "text-[var(--brand-950)]"
                        }`}
                      >
                        {isReversal ? "-" : ""}
                        {formatMoney(Number(entry.amount), entry.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                            isReversal
                              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                              : "bg-[var(--brand-100)] text-[var(--brand-950)] ring-1 ring-[var(--brand-300)]"
                          }`}
                        >
                          {entry.entry_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                        {entry.notes ?? "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

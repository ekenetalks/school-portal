import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { RecordPaymentForm } from "@/components/features/record-payment-form";

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export default async function AdminFeesPage() {
  await requireRole(["admin", "bursar"]);
  const supabase = await createClient();

  const [studentsRes, ledgerRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, student_code, class_name")
      .eq("role", "student")
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("payments_ledger")
      .select(
        "id, student_id, entry_type, amount, currency, payment_method, receipt_code, term, academic_year, notes, created_at, profiles!payments_ledger_student_id_fkey(full_name, student_code)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const students = studentsRes.data ?? [];
  const entries = ledgerRes.data ?? [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Manual Payment Ledger
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Append-only bookkeeping. All entries require a unique receipt code and are logged to the audit trail.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Entry Form */}
        <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white p-6 shadow-sm lg:col-span-1">
          <h2 className="text-base font-semibold text-[var(--brand-950)]">
            Record New Payment
          </h2>
          <p className="mt-1 text-xs text-[var(--brand-700)]">
            Use reversal entries for refunds—existing rows cannot be edited or deleted.
          </p>
          <div className="mt-4">
            <RecordPaymentForm students={students} />
          </div>
        </section>

        {/* Ledger Table */}
        <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm lg:col-span-2">
          <div className="border-b border-[var(--brand-300)]/50 px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--brand-950)]">
              Recent Ledger Entries ({entries.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Receipt</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Term</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-300)]/40">
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                    >
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const student = Array.isArray(entry.profiles)
                      ? entry.profiles[0]
                      : entry.profiles;
                    const isReversal = entry.entry_type === "reversal";

                    return (
                      <tr key={entry.id} className="hover:bg-[var(--brand-100)]/30">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--brand-950)]">
                          {entry.receipt_code}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--brand-950)]">
                            {student?.full_name ?? "Unknown"}
                          </p>
                          {student?.student_code && (
                            <p className="text-xs text-[var(--brand-700)]">
                              {student.student_code}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                          {entry.term}
                          <br />
                          {entry.academic_year}
                        </td>
                        <td className="px-4 py-3 text-xs uppercase text-[var(--brand-700)]">
                          {entry.payment_method.replace("_", " ")}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-semibold tabular-nums ${
                            isReversal
                              ? "text-red-700"
                              : "text-[var(--brand-950)]"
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
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

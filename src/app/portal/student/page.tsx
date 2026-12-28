import Link from "next/link";
import { ArrowRight, BookOpen, CreditCard, Download } from "lucide-react";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export default async function StudentDashboardPage() {
  const viewer = await requireRole(["student", "parent"]);
  const supabase = await createClient();

  const { data: targets } = await supabase
    .from("profiles")
    .select("id, full_name, student_code, class_name, role")
    .or(`id.eq.${viewer.userId},guardian_id.eq.${viewer.userId}`)
    .order("role", { ascending: false });

  const student =
    targets?.find((p) => p.role === "student") ?? targets?.[0] ?? null;

  const studentId = student?.id ?? viewer.userId;

  const [resultsRes, ledgerRes] = await Promise.all([
    supabase
      .from("results")
      .select("id, term, academic_year, total_score, ca_score, exam_score")
      .eq("student_id", studentId),
    supabase
      .from("payments_ledger")
      .select("entry_type, amount, currency")
      .eq("student_id", studentId),
  ]);

  const results = resultsRes.data ?? [];
  const avg =
    results.length > 0
      ? (
          results.reduce(
            (sum, r) =>
              sum + Number(r.total_score ?? Number(r.ca_score) + Number(r.exam_score)),
            0
          ) / results.length
        ).toFixed(1)
      : "—";

  let netNgn = 0;
  for (const row of ledgerRes.data ?? []) {
    if (row.currency !== "NGN") continue;
    const amt = Number(row.amount) || 0;
    netNgn += row.entry_type === "reversal" ? -amt : amt;
  }

  const latestTerm = results[0]?.term ?? "First Term";
  const latestYear = results[0]?.academic_year ?? "2026/2027";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
            {student?.full_name ?? viewer.fullName}
          </h1>
          <p className="mt-1 text-sm text-[var(--brand-700)]">
            {student?.class_name ?? "Class pending"}
            {student?.student_code ? ` · ID: ${student.student_code}` : ""}
          </p>
        </div>

        <a
          href={`/api/report-card?studentId=${encodeURIComponent(
            studentId
          )}&term=${encodeURIComponent(latestTerm)}&academicYear=${encodeURIComponent(
            latestYear
          )}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-950)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download Report PDF
        </a>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/portal/student/results"
          className="group rounded-2xl border border-[var(--brand-300)]/70 bg-white p-5 shadow-sm transition hover:border-[var(--brand-700)] hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-100)] text-[var(--brand-950)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[var(--brand-700)] transition group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--brand-700)]">
            Average Score
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--brand-950)] tabular-nums">
            {avg === "—" ? "—" : `${avg}%`}
          </p>
        </Link>

        <Link
          href="/portal/student/fees"
          className="group rounded-2xl border border-[var(--brand-300)]/70 bg-white p-5 shadow-sm transition hover:border-[var(--brand-700)] hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-100)] text-[var(--brand-950)]">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[var(--brand-700)] transition group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--brand-700)]">
            Net Paid (NGN)
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--brand-950)] tabular-nums">
            {new Intl.NumberFormat("en-NG", {
              style: "currency",
              currency: "NGN",
              maximumFractionDigits: 0,
            }).format(netNgn)}
          </p>
        </Link>
      </section>
    </div>
  );
}

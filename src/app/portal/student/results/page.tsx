import { Download } from "lucide-react";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

function computeGrade(total: number): string {
  if (total >= 75) return "A";
  if (total >= 65) return "B";
  if (total >= 50) return "C";
  if (total >= 45) return "D";
  if (total >= 40) return "E";
  return "F";
}

export default async function StudentResultsPage() {
  const viewer = await requireRole(["student", "parent"]);
  const supabase = await createClient();

  const { data: targets } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .or(`id.eq.${viewer.userId},guardian_id.eq.${viewer.userId}`);

  const student =
    targets?.find((p) => p.role === "student") ?? targets?.[0] ?? null;
  const studentId = student?.id ?? viewer.userId;

  const { data: results, error } = await supabase
    .from("results")
    .select("id, subject, term, academic_year, ca_score, exam_score, total_score, remark")
    .eq("student_id", studentId)
    .order("academic_year", { ascending: false })
    .order("subject", { ascending: true });

  const latestTerm = results?.[0]?.term ?? "First Term";
  const latestYear = results?.[0]?.academic_year ?? "2026/2027";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
            Results & Report Card
          </h1>
          <p className="mt-1 text-sm text-[var(--brand-700)]">
            Read-only academic records for {student?.full_name ?? viewer.fullName}.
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
          Download PDF
        </a>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          Unable to load results right now.
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Term</th>
                <th className="px-4 py-3 text-right font-semibold">CA (40)</th>
                <th className="px-4 py-3 text-right font-semibold">Exam (60)</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Grade</th>
                <th className="px-4 py-3 font-semibold">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-300)]/40">
              {!results || results.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                  >
                    No results published yet.
                  </td>
                </tr>
              ) : (
                results.map((row) => {
                  const total = Number(
                    row.total_score ?? Number(row.ca_score) + Number(row.exam_score)
                  );
                  return (
                    <tr key={row.id} className="hover:bg-[var(--brand-100)]/30">
                      <td className="px-4 py-3 font-medium text-[var(--brand-950)]">
                        {row.subject}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                        {row.term} · {row.academic_year}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--brand-700)]">
                        {row.ca_score}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--brand-700)]">
                        {row.exam_score}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--brand-950)]">
                        {total}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-[var(--brand-100)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-950)] ring-1 ring-[var(--brand-300)]">
                          {computeGrade(total)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                        {row.remark ?? "—"}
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

import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { UpsertResultForm } from "@/components/features/upsert-result-form";

function computeGrade(total: number): string {
  if (total >= 75) return "A";
  if (total >= 65) return "B";
  if (total >= 50) return "C";
  if (total >= 45) return "D";
  if (total >= 40) return "E";
  return "F";
}

export default async function AdminResultsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [studentsRes, resultsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, student_code, class_name")
      .eq("role", "student")
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("results")
      .select(
        "id, student_id, subject, term, academic_year, ca_score, exam_score, total_score, remark, updated_at, profiles!results_student_id_fkey(full_name, student_code)"
      )
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);

  const students = studentsRes.data ?? [];
  const results = resultsRes.data ?? [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Student Results
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Record or update subject scores (CA 40 / Exam 60). Totals are calculated by the database and logged to the audit trail.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white p-6 shadow-sm lg:col-span-1">
          <h2 className="text-base font-semibold text-[var(--brand-950)]">
            Enter / Update Result
          </h2>
          <p className="mt-1 text-xs text-[var(--brand-700)]">
            Re-entering an existing student, subject, term, and session updates that row safely.
          </p>
          <div className="mt-4">
            <UpsertResultForm students={students} />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm lg:col-span-2">
          <div className="border-b border-[var(--brand-300)]/50 px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--brand-950)]">
              Recent Results ({results.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Term</th>
                  <th className="px-4 py-3 text-right font-semibold">CA</th>
                  <th className="px-4 py-3 text-right font-semibold">Exam</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 text-right font-semibold">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-300)]/40">
                {results.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                    >
                      No results recorded yet.
                    </td>
                  </tr>
                ) : (
                  results.map((row) => {
                    const student = Array.isArray(row.profiles)
                      ? row.profiles[0]
                      : row.profiles;
                    const total = Number(row.total_score ?? Number(row.ca_score) + Number(row.exam_score));
                    const grade = computeGrade(total);

                    return (
                      <tr key={row.id} className="hover:bg-[var(--brand-100)]/30">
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
                        <td className="px-4 py-3 text-[var(--brand-950)]">
                          {row.subject}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--brand-700)]">
                          {row.term}
                          <br />
                          {row.academic_year}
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
                            {grade}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <a
                            href={`/api/report-card?studentId=${encodeURIComponent(
                              row.student_id
                            )}&term=${encodeURIComponent(
                              row.term
                            )}&academicYear=${encodeURIComponent(row.academic_year)}`}
                            className="text-xs font-semibold text-[var(--brand-700)] underline-offset-2 hover:text-[var(--brand-950)] hover:underline"
                          >
                            PDF
                          </a>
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

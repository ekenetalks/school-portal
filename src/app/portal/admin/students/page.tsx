import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export default async function AdminStudentsPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: students, error } = await supabase
    .from("profiles")
    .select("id, full_name, student_code, class_name, is_active, created_at")
    .eq("role", "student")
    .order("full_name", { ascending: true });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
            Students
          </h1>
          <p className="mt-1 text-sm text-[var(--brand-700)]">
            Directory of registered student profiles ({students?.length ?? 0} total).
          </p>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          Unable to load students list. Please try again.
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student Name</th>
                <th className="px-4 py-3 font-semibold">Student ID</th>
                <th className="px-4 py-3 font-semibold">Class</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Report Card</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-300)]/40">
              {!students || students.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                  >
                    No student profiles found yet.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-[var(--brand-100)]/30"
                  >
                    <td className="px-4 py-3 font-medium text-[var(--brand-950)]">
                      {student.full_name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--brand-700)]">
                      {student.student_code ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--brand-700)]">
                      {student.class_name ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          student.is_active
                            ? "bg-[var(--brand-100)] text-[var(--brand-950)] ring-1 ring-[var(--brand-300)]"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        }`}
                      >
                        {student.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`/api/report-card?studentId=${encodeURIComponent(
                          student.id
                        )}&term=${encodeURIComponent(
                          "First Term"
                        )}&academicYear=${encodeURIComponent("2026/2027")}`}
                        className="text-xs font-semibold text-[var(--brand-700)] underline-offset-2 hover:text-[var(--brand-950)] hover:underline"
                      >
                        Download PDF
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

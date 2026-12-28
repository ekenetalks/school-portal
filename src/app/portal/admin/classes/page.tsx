import Link from "next/link";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { createClassAction, enrollStudentAction } from "./actions";

export default async function AdminClassesPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: classes }, { data: teachers }, { data: students }, { data: enrollments }] =
    await Promise.all([
      supabase
        .from("classes")
        .select("id, name, level, academic_session, term, teacher_id, is_active")
        .order("academic_session", { ascending: false })
        .order("name"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "teacher")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "student")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("class_enrollments")
        .select("id, class_id, student_id, roll_number, status"),
    ]);

  const teacherMap = new Map((teachers ?? []).map((t) => [t.id, t.full_name]));
  const studentMap = new Map((students ?? []).map((s) => [s.id, s.full_name]));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-950)]">Classes &amp; Enrollments</h1>
        <p className="text-sm text-[var(--brand-700)]">
          Create classes, assign form teachers, and enroll students for the term.
        </p>
      </div>

      {/* Create Class */}
      <form
        action={createClassAction}
        className="grid gap-4 rounded-xl border border-[var(--brand-300)] bg-white p-5 md:grid-cols-5"
      >
        <input
          name="name"
          required
          placeholder="Class name (e.g. JSS 1A)"
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
        />
        <input
          name="level"
          placeholder="Level (e.g. JSS 1)"
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
        />
        <input
          name="academic_session"
          required
          defaultValue="2026/2027"
          placeholder="Session (2026/2027)"
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm tabular-code"
        />
        <select
          name="term"
          required
          defaultValue="First Term"
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
        >
          <option value="First Term">First Term</option>
          <option value="Second Term">Second Term</option>
          <option value="Third Term">Third Term</option>
        </select>
        <div className="flex gap-2">
          <select
            name="teacher_id"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
          >
            <option value="">No teacher</option>
            {(teachers ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[var(--brand-950)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-700)]"
          >
            Add
          </button>
        </div>
      </form>

      {/* Enroll Student */}
      <form
        action={enrollStudentAction}
        className="grid gap-4 rounded-xl border border-[var(--brand-300)] bg-white p-5 md:grid-cols-4"
      >
        <select
          name="class_id"
          required
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
        >
          <option value="">Select class...</option>
          {(classes ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.term} · {c.academic_session})
            </option>
          ))}
        </select>
        <select
          name="student_id"
          required
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm"
        >
          <option value="">Select student...</option>
          {(students ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </select>
        <input
          name="roll_number"
          placeholder="Roll no. (optional)"
          className="rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm tabular-code"
        />
        <button
          type="submit"
          className="rounded-lg bg-[var(--brand-700)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-950)]"
        >
          Enroll Student
        </button>
      </form>

      {/* Classes List */}
      <div className="space-y-4">
        {(classes ?? []).length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--brand-300)] p-6 text-sm text-[var(--brand-700)]">
            No classes created yet. Use the form above to add your first class.
          </p>
        ) : (
          (classes ?? []).map((c) => {
            const roster = (enrollments ?? []).filter((e) => e.class_id === c.id);
            return (
              <div
                key={c.id}
                className="rounded-xl border border-[var(--brand-300)] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--brand-100)] pb-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--brand-950)]">
                      {c.name}
                      {c.level ? (
                        <span className="ml-2 text-xs font-normal text-[var(--brand-700)]">
                          ({c.level})
                        </span>
                      ) : null}
                    </h2>
                    <p className="text-xs text-[var(--brand-700)]">
                      {c.academic_session} · {c.term} · Form Teacher:{" "}
                      {c.teacher_id ? teacherMap.get(c.teacher_id) ?? "Assigned" : "Unassigned"}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--brand-100)] px-3 py-1 text-xs font-medium text-[var(--brand-950)] tabular-code">
                    {roster.length} student{roster.length === 1 ? "" : "s"}
                  </span>
                </div>

                {roster.length > 0 ? (
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {roster.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--brand-100)] px-3 py-2 text-sm"
                      >
                        <Link
                          href={`/portal/admin/students/${entry.student_id}`}
                          className="font-medium text-[var(--brand-700)] hover:underline"
                        >
                          {studentMap.get(entry.student_id) ?? "Student"}
                        </Link>
                        {entry.roll_number ? (
                          <span className="text-xs text-[var(--brand-700)] tabular-code">
                            #{entry.roll_number}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-[var(--brand-700)]">No students enrolled yet.</p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

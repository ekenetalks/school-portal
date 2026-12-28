import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { saveAttendanceAction } from "./actions";

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  const profile = await requireRole(["teacher", "admin"]);
  const params = await searchParams;
  const supabase = await createClient();

  const today = new Date().toISOString().slice(0, 10);
  const selectedDate = params.date ?? today;

  // Teachers see their assigned classes; admins see all classes
  const classesQuery = supabase
    .from("classes")
    .select("id, name, academic_session, term")
    .order("name");

  const { data: classes } =
    profile.role === "admin"
      ? await classesQuery
      : await classesQuery.eq("teacher_id", profile.userId);

  const selectedClassId = params.classId ?? classes?.[0]?.id ?? "";

  const [{ data: enrollments }, { data: existing }] = selectedClassId
    ? await Promise.all([
        supabase
          .from("class_enrollments")
          .select("student_id, roll_number, profiles:student_id(full_name)")
          .eq("class_id", selectedClassId)
          .eq("status", "active"),
        supabase
          .from("attendance_records")
          .select("student_id, status, note")
          .eq("class_id", selectedClassId)
          .eq("attendance_date", selectedDate),
      ])
    : [{ data: [] }, { data: [] }];

  const existingMap = new Map(
    (existing ?? []).map((r) => [r.student_id, { status: r.status, note: r.note }])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-950)]">Daily Attendance</h1>
        <p className="text-sm text-[var(--brand-700)]">
          Select a class and date to mark or update attendance.
        </p>
      </div>

      {/* Filter Form */}
      <form
        method="GET"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--brand-300)] bg-white p-4"
      >
        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Class</span>
          <select
            name="classId"
            defaultValue={selectedClassId}
            className="block rounded-lg border border-[var(--brand-300)] px-3 py-2"
          >
            {(classes ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.term})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Date</span>
          <input
            type="date"
            name="date"
            defaultValue={selectedDate}
            className="block rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-[var(--brand-700)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-950)]"
        >
          Load Roster
        </button>
      </form>

      {/* Attendance Roster */}
      {!selectedClassId ? (
        <p className="rounded-xl border border-dashed border-[var(--brand-300)] p-6 text-sm text-[var(--brand-700)]">
          No classes are assigned to you yet. Ask an admin to assign a class on{" "}
          <code>/portal/admin/classes</code>.
        </p>
      ) : (enrollments ?? []).length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--brand-300)] p-6 text-sm text-[var(--brand-700)]">
          No students are enrolled in this class yet.
        </p>
      ) : (
        <form
          action={saveAttendanceAction}
          className="overflow-hidden rounded-xl border border-[var(--brand-300)] bg-white"
        >
          <input type="hidden" name="class_id" value={selectedClassId} />
          <input type="hidden" name="attendance_date" value={selectedDate} />

          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--brand-100)] text-[var(--brand-950)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-100)]">
              {(enrollments ?? []).map((row) => {
                const saved = existingMap.get(row.student_id);
                const studentProfile = Array.isArray(row.profiles)
                  ? row.profiles[0]
                  : row.profiles;
                return (
                  <tr key={row.student_id}>
                    <td className="px-4 py-3 font-medium text-[var(--brand-950)]">
                      {studentProfile?.full_name ?? "Student"}
                      {row.roll_number ? (
                        <span className="ml-2 text-xs font-normal text-[var(--brand-700)] tabular-code">
                          #{row.roll_number}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        name={`status_${row.student_id}`}
                        defaultValue={saved?.status ?? "present"}
                        className="rounded-lg border border-[var(--brand-300)] px-2.5 py-1.5 text-sm"
                      >
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                        <option value="late">Late</option>
                        <option value="excused">Excused</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        name={`note_${row.student_id}`}
                        defaultValue={saved?.note ?? ""}
                        placeholder="Optional note"
                        className="w-full rounded-lg border border-[var(--brand-300)] px-2.5 py-1.5 text-sm"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex justify-end border-t border-[var(--brand-100)] p-4">
            <button
              type="submit"
              className="rounded-lg bg-[var(--brand-950)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--brand-700)]"
            >
              Save Attendance
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

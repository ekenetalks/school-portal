import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { saveStudentDetailsAction } from "./actions";

export default async function AdminStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["admin", "bursar"]);
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: student }, { data: details }, { data: parents }, { data: attendance }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role, is_active")
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("student_details")
        .select("*")
        .eq("student_id", id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "parent")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("attendance_records")
        .select("id, attendance_date, status, note")
        .eq("student_id", id)
        .order("attendance_date", { ascending: false })
        .limit(15),
    ]);

  if (!student) {
    notFound();
  }

  const saveAction = saveStudentDetailsAction.bind(null, student.id);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/portal/admin/classes"
            className="text-xs font-medium text-[var(--brand-700)] hover:underline"
          >
            &larr; Back to Classes
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[var(--brand-950)]">
            {student.full_name}
          </h1>
          <p className="text-sm text-[var(--brand-700)]">
            Student profile &amp; bio-data record
          </p>
        </div>
      </div>

      <form
        action={saveAction}
        className="grid gap-4 rounded-xl border border-[var(--brand-300)] bg-white p-6 md:grid-cols-2"
      >
        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Admission Number *</span>
          <input
            name="admission_no"
            required
            defaultValue={details?.admission_no ?? ""}
            placeholder="e.g. SCH-2026-001"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Date of Birth</span>
          <input
            name="date_of_birth"
            type="date"
            defaultValue={details?.date_of_birth ?? ""}
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Gender</span>
          <select
            name="gender"
            defaultValue={details?.gender ?? ""}
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
          >
            <option value="">Select...</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Blood Group</span>
          <input
            name="blood_group"
            defaultValue={details?.blood_group ?? ""}
            placeholder="e.g. O+"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Linked Guardian (Parent)</span>
          <select
            name="guardian_id"
            defaultValue={details?.guardian_id ?? ""}
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
          >
            <option value="">Unlinked</option>
            {(parents ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-[var(--brand-950)]">Guardian Phone</span>
          <input
            name="guardian_phone"
            defaultValue={details?.guardian_phone ?? ""}
            placeholder="+234..."
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
          />
        </label>

        <label className="space-y-1 text-sm md:col-span-2">
          <span className="font-medium text-[var(--brand-950)]">Home Address</span>
          <input
            name="address"
            defaultValue={details?.address ?? ""}
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm md:col-span-2">
          <span className="font-medium text-[var(--brand-950)]">Medical Notes</span>
          <textarea
            name="medical_notes"
            rows={3}
            defaultValue={details?.medical_notes ?? ""}
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
          />
        </label>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[var(--brand-950)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--brand-700)]"
          >
            Save Student Details
          </button>
        </div>
      </form>

      {/* Recent Attendance */}
      <div className="rounded-xl border border-[var(--brand-300)] bg-white p-6">
        <h2 className="text-lg font-semibold text-[var(--brand-950)]">Recent Attendance</h2>
        {(attendance ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-[var(--brand-700)]">No attendance records yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--brand-100)] text-sm">
            {(attendance ?? []).map((rec) => (
              <li key={rec.id} className="flex items-center justify-between py-2">
                <span className="tabular-code text-[var(--brand-950)]">
                  {rec.attendance_date}
                </span>
                <span className="rounded-full bg-[var(--brand-100)] px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--brand-950)]">
                  {rec.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

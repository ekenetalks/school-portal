"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

type AttendanceStatus = "present" | "absent" | "late" | "excused";
const VALID_STATUSES = new Set<AttendanceStatus>([
  "present",
  "absent",
  "late",
  "excused",
]);

export async function saveAttendanceAction(formData: FormData) {
  const profile = await requireRole(["teacher", "admin"]);
  const supabase = await createClient();

  const classId = String(formData.get("class_id") ?? "").trim();
  const attendanceDate = String(formData.get("attendance_date") ?? "").trim();

  if (!classId || !attendanceDate) {
    throw new Error("Class and date are required.");
  }

  const rows: Array<{
    class_id: string;
    student_id: string;
    attendance_date: string;
    status: AttendanceStatus;
    note: string | null;
    recorded_by: string;
    updated_at: string;
  }> = [];

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("status_")) continue;
    const studentId = key.replace("status_", "");
    const status = String(value) as AttendanceStatus;
    if (!VALID_STATUSES.has(status)) continue;

    const note = String(formData.get(`note_${studentId}`) ?? "").trim() || null;

    rows.push({
      class_id: classId,
      student_id: studentId,
      attendance_date: attendanceDate,
      status,
      note,
      recorded_by: profile.userId,
      updated_at: new Date().toISOString(),
    });
  }

  if (rows.length > 0) {
    const { error } = await supabase
      .from("attendance_records")
      .upsert(rows, { onConflict: "class_id,student_id,attendance_date" });

    if (error) {
      throw new Error(error.message);
    }
  }

  revalidatePath("/portal/teacher/attendance");
}

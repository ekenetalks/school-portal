"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export async function createClassAction(formData: FormData) {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const level = String(formData.get("level") ?? "").trim() || null;
  const academicSession = String(formData.get("academic_session") ?? "").trim();
  const term = String(formData.get("term") ?? "").trim();
  const teacherId = String(formData.get("teacher_id") ?? "").trim() || null;

  if (!name || !academicSession || !term) {
    throw new Error("Class name, session, and term are required.");
  }

  const { error } = await supabase.from("classes").insert({
    name,
    level,
    academic_session: academicSession,
    term,
    teacher_id: teacherId,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/portal/admin/classes");
}

export async function enrollStudentAction(formData: FormData) {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const classId = String(formData.get("class_id") ?? "").trim();
  const studentId = String(formData.get("student_id") ?? "").trim();
  const rollNumber = String(formData.get("roll_number") ?? "").trim() || null;

  if (!classId || !studentId) {
    throw new Error("Class and student are required.");
  }

  const { error } = await supabase.from("class_enrollments").upsert(
    {
      class_id: classId,
      student_id: studentId,
      roll_number: rollNumber,
      status: "active",
    },
    { onConflict: "class_id,student_id" }
  );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/portal/admin/classes");
}

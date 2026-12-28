"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export async function saveStudentDetailsAction(studentId: string, formData: FormData) {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const admissionNo = String(formData.get("admission_no") ?? "").trim();
  const dateOfBirth = String(formData.get("date_of_birth") ?? "").trim() || null;
  const gender = String(formData.get("gender") ?? "").trim() || null;
  const guardianId = String(formData.get("guardian_id") ?? "").trim() || null;
  const guardianPhone = String(formData.get("guardian_phone") ?? "").trim() || null;
  const bloodGroup = String(formData.get("blood_group") ?? "").trim() || null;
  const medicalNotes = String(formData.get("medical_notes") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;

  if (!admissionNo) {
    throw new Error("Admission number is required.");
  }

  const { error } = await supabase.from("student_details").upsert(
    {
      student_id: studentId,
      admission_no: admissionNo,
      date_of_birth: dateOfBirth,
      gender,
      guardian_id: guardianId,
      guardian_phone: guardianPhone,
      blood_group: bloodGroup,
      medical_notes: medicalNotes,
      address,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "student_id" }
  );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/portal/admin/students/${studentId}`);
}

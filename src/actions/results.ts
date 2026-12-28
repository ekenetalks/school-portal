"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { upsertResultSchema } from "@/lib/validation/schemas";
import type { ActionResult } from "./payments";

export async function upsertResultAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  // 1. Only admin or teacher may enter/update grades
  const staff = await requireRole(["admin", "teacher"]);

  // 2. Validate scores (CA 0-40, Exam 0-60) and metadata
  const parsed = upsertResultSchema.safeParse({
    studentId: formData.get("studentId"),
    subject: formData.get("subject"),
    term: formData.get("term"),
    academicYear: formData.get("academicYear"),
    caScore: formData.get("caScore"),
    examScore: formData.get("examScore"),
    remark: formData.get("remark") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check the score fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  // 3. Upsert result; DB generates total_score and triggers audit_logs
  const { error } = await supabase.from("results").upsert(
    {
      student_id: input.studentId,
      subject: input.subject,
      term: input.term,
      academic_year: input.academicYear,
      ca_score: input.caScore,
      exam_score: input.examScore,
      remark: input.remark ?? null,
      recorded_by: staff.userId,
    },
    {
      onConflict: "student_id,subject,term,academic_year",
    }
  );

  if (error) {
    return {
      ok: false,
      message: "Could not save result. Please verify the student and try again.",
    };
  }

  revalidatePath("/portal/admin/results");
  revalidatePath("/portal/teacher/results");
  revalidatePath("/portal/student/results");

  return {
    ok: true,
    message: `Saved ${input.subject} result (${input.caScore + input.examScore}/100).`,
  };
}

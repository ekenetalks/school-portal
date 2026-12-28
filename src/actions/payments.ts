"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { recordPaymentSchema, uuidSchema } from "@/lib/validation/schemas";

export type ActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export async function recordPaymentAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  // 1. Strict server-side authorization (admin + active + MFA aal2)
  const admin = await requireRole(["admin", "bursar"]);

  // 2. Validate & sanitize input with Zod
  const parsed = recordPaymentSchema.safeParse({
    studentId: formData.get("studentId"),
    amount: formData.get("amount"),
    currency: formData.get("currency") || "NGN",
    paymentMethod: formData.get("paymentMethod"),
    receiptCode: formData.get("receiptCode"),
    term: formData.get("term"),
    academicYear: formData.get("academicYear"),
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  // 3. Insert into append-friendly ledger (recorded_by = authenticated admin)
  const { error } = await supabase.from("payments_ledger").insert({
    student_id: input.studentId,
    entry_type: "payment",
    amount: input.amount,
    currency: input.currency,
    payment_method: input.paymentMethod,
    receipt_code: input.receiptCode,
    term: input.term,
    academic_year: input.academicYear,
    notes: input.notes ?? null,
    recorded_by: admin.userId,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "That receipt code has already been recorded.",
        fieldErrors: { receiptCode: ["Receipt code must be unique."] },
      };
    }
    return {
      ok: false,
      message: "Could not record payment entry. Please verify the student and try again.",
    };
  }

  revalidatePath("/portal/admin/fees");
  revalidatePath("/portal/admin");
  revalidatePath("/portal/student/fees");

  return {
    ok: true,
    message: `Payment recorded (${input.receiptCode}).`,
  };
}

/**
 * Creates a reversal ledger entry referencing an existing payment.
 * Preserves bookkeeping history instead of deleting or editing rows.
 */
export async function reversePaymentAction(
  originalEntryId: string,
  reason: string
): Promise<ActionResult> {
  const admin = await requireRole(["admin", "bursar"]);

  const idCheck = uuidSchema.safeParse(originalEntryId);
  const cleanReason = reason.trim().slice(0, 240);

  if (!idCheck.success || cleanReason.length < 4) {
    return {
      ok: false,
      message: "Provide a valid entry ID and a brief reason (min 4 characters).",
    };
  }

  const supabase = await createClient();

  const { data: original, error: fetchError } = await supabase
    .from("payments_ledger")
    .select("id, student_id, amount, currency, payment_method, receipt_code, term, academic_year, entry_type")
    .eq("id", idCheck.data)
    .single();

  if (fetchError || !original) {
    return { ok: false, message: "Original ledger entry not found." };
  }

  if (original.entry_type === "reversal") {
    return { ok: false, message: "This entry is already a reversal." };
  }

  const reversalCode = `REV-${original.receipt_code}`.slice(0, 40);

  const { error: insertError } = await supabase.from("payments_ledger").insert({
    student_id: original.student_id,
    entry_type: "reversal",
    amount: original.amount,
    currency: original.currency,
    payment_method: original.payment_method,
    receipt_code: reversalCode,
    term: original.term,
    academic_year: original.academic_year,
    notes: `Reversal of ${original.receipt_code}: ${cleanReason}`,
    reference_entry_id: original.id,
    recorded_by: admin.userId,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return {
        ok: false,
        message: "A reversal has already been recorded for this receipt.",
      };
    }
    return { ok: false, message: "Could not record reversal." };
  }

  revalidatePath("/portal/admin/fees");
  revalidatePath("/portal/admin");
  revalidatePath("/portal/student/fees");

  return {
    ok: true,
    message: `Reversal recorded (${reversalCode}).`,
  };
}

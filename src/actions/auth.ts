"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/schemas";
import type { ActionResult } from "./payments";

export async function loginAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || "/portal",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please enter a valid email address and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { email, password, next } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Generic error message prevents user enumeration
    return {
      ok: false,
      message: "Invalid email or password.",
    };
  }

  // Check if the user has a verified MFA factor that requires step-up (aal1 -> aal2)
  const { data: aalData } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  const safeNext = next ?? "/portal";

  if (
    aalData &&
    aalData.nextLevel === "aal2" &&
    aalData.currentLevel !== "aal2"
  ) {
    redirect(`/mfa?next=${encodeURIComponent(safeNext)}`);
  }

  redirect(safeNext);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

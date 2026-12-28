import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "admin" | "bursar" | "teacher" | "student" | "parent";

export interface SessionProfile {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
  isActive: boolean;
}

const VALID_ROLES = new Set<UserRole>([
  "admin",
  "bursar",
  "teacher",
  "student",
  "parent",
]);

/**
 * Fetches and verifies the current user + role from the database.
 * Memoized per request via React cache().
 */
export const getCurrentProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  // Deny if account is deactivated or has an unrecognized role
  if (!profile.is_active || !VALID_ROLES.has(profile.role as UserRole)) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    role: profile.role as UserRole,
    fullName: profile.full_name ?? "User",
    isActive: profile.is_active,
  };
});

/**
 * Requires an authenticated, active user with a valid profile.
 * Use in Server Components and Server Actions.
 */
export async function requireUser(): Promise<SessionProfile> {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login?error=profile_missing");
  }

  return profile;
}

/**
 * Requires the authenticated user to hold one of the allowed roles.
 * Deny-by-default: unauthorized users are redirected to their own dashboard.
 */
export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<SessionProfile> {
  const profile = await requireUser();

  if (!allowedRoles.includes(profile.role)) {
    redirect(getHomePathForRole(profile.role));
  }

  return profile;
}

/**
 * Maps each role to its default portal route.
 */
export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/portal/admin";
    case "bursar":
      return "/portal/admin/fees";
    case "teacher":
      return "/portal/teacher";
    case "student":
    case "parent":
    default:
      return "/portal/student";
  }
}

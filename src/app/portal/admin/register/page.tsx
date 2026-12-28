import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { RegisterForm } from "./register-form";
import { registerStudentAction } from "./actions";


export default async function AdminRegisterStudentPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: classes }, { data: parents }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, name, term, academic_session")
      .order("name"),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "parent")
      .eq("is_active", true)
      .order("full_name"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-950)]">
          Register Student
        </h1>
        <p className="text-sm text-[var(--brand-700)]">
          Creates the student account, sends a password-setup invite email, saves
          bio-data, and enrolls them in a class.
        </p>
      </div>

      <RegisterForm
        classes={(classes ?? []).map((c) => ({
          id: c.id,
          label: `${c.name} (${c.term} · ${c.academic_session})`,
        }))}
        parents={(parents ?? []).map((p) => ({
          id: p.id,
          label: p.full_name,
        }))}
      />
    </div>
  );
}

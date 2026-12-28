import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { TeacherRegisterForm } from "./teacher-form";

export default async function AdminRegisterTeacherPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, term, academic_session")
    .order("name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-950)]">
          Register Teacher
        </h1>
        <p className="text-sm text-[var(--brand-700)]">
          Creates the teacher account, sends a password-setup invite email, and
          optionally assigns them to a class.
        </p>
      </div>

      <TeacherRegisterForm
        classes={(classes ?? []).map((c) => ({
          id: c.id,
          label: `${c.name} (${c.term} · ${c.academic_session})`,
        }))}
      />
    </div>
  );
}

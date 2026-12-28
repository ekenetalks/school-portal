import Link from "next/link";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export default async function TeacherDashboardPage() {
  const teacher = await requireRole(["admin", "teacher"]);
  const supabase = await createClient();

  const [studentsRes, resultsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student")
      .eq("is_active", true),
    supabase.from("results").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Teacher Portal
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Welcome, {teacher.fullName}. Enter subject scores and export student report cards.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--brand-300)]/70 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-100)] text-[var(--brand-950)]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--brand-700)]">
            Active Students
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--brand-950)] tabular-nums">
            {studentsRes.count ?? 0}
          </p>
        </div>

        <Link
          href="/portal/teacher/results"
          className="group rounded-2xl border border-[var(--brand-300)]/70 bg-white p-5 shadow-sm transition hover:border-[var(--brand-700)] hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-100)] text-[var(--brand-950)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[var(--brand-700)] transition group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--brand-700)]">
            Recorded Results
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--brand-950)] tabular-nums">
            {resultsRes.count ?? 0}
          </p>
        </Link>
      </section>

      <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--brand-950)]">
          Fee Ledger Access
        </h2>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Manual payment entries and reversals are restricted to administrators. Contact the bursar or school admin for fee adjustments.
        </p>
        <div className="mt-4">
          <Link
            href="/portal/teacher/results"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-950)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Open Results Entry
          </Link>
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CreditCard,
  ShieldCheck,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage() {
  const admin = await requireRole(["admin"]);
  const supabase = await createClient();

  const [studentsRes, resultsRes, ledgerRes, auditRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student")
      .eq("is_active", true),
    supabase.from("results").select("id", { count: "exact", head: true }),
    supabase.from("payments_ledger").select("entry_type, amount, currency"),
    supabase.from("audit_logs").select("id", { count: "exact", head: true }),
  ]);

  const studentCount = studentsRes.count ?? 0;
  const resultsCount = resultsRes.count ?? 0;
  const auditCount = auditRes.count ?? 0;

  // Compute net NGN collections (payments/adjustments minus reversals)
  let netNgn = 0;
  for (const row of ledgerRes.data ?? []) {
    if (row.currency !== "NGN") continue;
    const amt = Number(row.amount) || 0;
    netNgn += row.entry_type === "reversal" ? -amt : amt;
  }

  const formattedNetNgn = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(netNgn);

  const cards = [
    {
      label: "Active Students",
      value: String(studentCount),
      href: "/portal/admin/students",
      icon: Users,
    },
    {
      label: "Net Fees Collected (NGN)",
      value: formattedNetNgn,
      href: "/portal/admin/fees",
      icon: CreditCard,
    },
    {
      label: "Recorded Results",
      value: String(resultsCount),
      href: "/portal/admin/results",
      icon: BookOpen,
    },
    {
      label: "Audit Log Events",
      value: String(auditCount),
      href: "/portal/admin/audit",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Welcome back, {admin.fullName}. Here is the live snapshot for your school.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-[var(--brand-300)]/70 bg-white p-5 shadow-sm transition hover:border-[var(--brand-700)] hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-100)] text-[var(--brand-950)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-[var(--brand-700)] opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--brand-700)]">
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--brand-950)] tabular-nums">
                {card.value}
              </p>
            </Link>
          );
        })}
      </section>

      <section className="rounded-2xl border border-[var(--brand-300)]/70 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--brand-950)]">
          Quick Actions
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/portal/admin/fees"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-950)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)]"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Record Manual Payment
          </Link>
          <Link
            href="/portal/admin/students"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--brand-300)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-950)] transition hover:bg-[var(--brand-100)]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Manage Students
          </Link>
          <Link
            href="/portal/admin/audit"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--brand-300)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-950)] transition hover:bg-[var(--brand-100)]"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            View Audit Trail
          </Link>
        </div>
      </section>
    </div>
  );
}

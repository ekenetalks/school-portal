import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
  GraduationCap,
  CalendarCheck,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { requireUser, type UserRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  roles: readonly UserRole[];
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Admin Overview",
    href: "/portal/admin",
    icon: LayoutDashboard,
    roles: ["admin"],
  },

  { 
    href: "/portal/admin/teachers/register",
    label: "Register Teacher",
    icon: UserCheck,
    roles: ["admin"], },

  {
    href: "/portal/admin/register",
    label: "Register Student",
    icon: UserPlus,
    roles: ["admin"],
  },
  {
    label: "Classes",
    href: "/portal/admin/classes",
    icon: GraduationCap,
    roles: ["admin"],
  },
  {
    label: "Users & Roles",
    href: "/portal/admin/users",
    icon: Users,
    roles: ["admin"],
  },
  {
    label: "Teacher Portal",
    href: "/portal/teacher",
    icon: BookOpen,
    roles: ["admin", "teacher"],
  },
  {
    label: "Manual Ledger",
    href: "/portal/admin/fees",
    icon: CreditCard,
    roles: ["admin", "bursar"],
  },

  {
    label: "My Results & Fees",
    href: "/portal/student",
    icon: BookOpen,
    roles: ["student", "parent"],
  },

    {
    label: "Attendance",
    href: "/portal/teacher/attendance",
    icon: CalendarCheck,
    roles: ["admin", "teacher"],
  },
];



async function signOutAction() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server-side auth + active-account + MFA aal2 check
  const profile = await requireUser();

  const schoolName =
    process.env.NEXT_PUBLIC_SCHOOL_NAME?.trim() || "School Portal";

  const visibleNav = NAV_ITEMS.filter((item) =>
    item.roles.includes(profile.role)
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#f8fcfe] md:flex-row">
      {/* Sidebar (Desktop) / Top Header (Mobile) */}
      <aside className="w-full shrink-0 border-b border-[var(--brand-300)]/60 bg-[var(--brand-950)] text-white md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:border-b md:border-white/10">
          <Link href="/portal" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-700)] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden={true} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">
                {schoolName}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-[var(--brand-300)]">
                {profile.role}
              </p>
            </div>
          </Link>

          {/* Mobile sign-out */}
          <form action={signOutAction} className="md:hidden">
            <button
              type="submit"
              aria-label="Sign out"
              className="rounded-lg p-2 text-[var(--brand-300)] transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden={true} />
            </button>
          </form>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Portal navigation"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:gap-1.5 md:overflow-visible md:py-4"
        >
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--brand-100)] transition hover:bg-[var(--brand-700)] hover:text-white"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop User Footer & Sign Out */}
        <div className="hidden border-t border-white/10 p-4 md:block">
          <div className="mb-3 min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {profile.fullName}
            </p>
            <p className="truncate text-xs text-[var(--brand-300)]">
              {profile.email}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--brand-500)]/40 bg-white/5 px-3 py-2 text-sm font-medium text-[var(--brand-100)] transition hover:bg-[var(--brand-700)] hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden={true} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

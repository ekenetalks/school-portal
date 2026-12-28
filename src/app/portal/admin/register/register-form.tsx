"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

interface Option {
  id: string;
  label: string;
}

type RegisterState = {
  ok: boolean;
  message: string;
  studentId?: string;
};

export function RegisterForm({
  classes,
  parents,
}: {
  classes: Option[];
  parents: Option[];
}) {
  const [state, setState] = useState<RegisterState | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const res = await fetch("/api/admin/students/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as RegisterState;
      setState(data);

      if (data.ok) {
        form.reset();
      }
    } catch {
      setState({ ok: false, message: "Network error. Please try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-xl border border-[var(--brand-300)] bg-white p-6 md:grid-cols-2"
    >
      {state ? (
        <div
          className={`md:col-span-2 rounded-lg border px-4 py-3 text-sm ${
            state.ok
              ? "border-[var(--brand-500)] bg-[var(--brand-100)] text-[var(--brand-950)]"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <p>{state.message}</p>
          {state.ok && state.studentId ? (
            <Link
              href={`/portal/admin/students/${state.studentId}`}
              className="mt-1 inline-block font-medium underline"
            >
              Open student profile &rarr;
            </Link>
          ) : null}
        </div>
      ) : null}

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Full Name *</span>
        <input
          name="full_name"
          required
          placeholder="e.g. Chidi Okafor"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
        />
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Email (Invite Sent Here) *</span>
        <input
          name="email"
          type="email"
          required
          placeholder="student@example.com"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
        />
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Admission Number *</span>
        <input
          name="admission_no"
          required
          placeholder="e.g. SCH-2026-001"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
        />
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Class *</span>
        <select
          name="class_id"
          required
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
        >
          <option value="">Select class...</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Roll Number</span>
        <input
          name="roll_number"
          placeholder="Optional"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
        />
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Date of Birth</span>
        <input
          name="date_of_birth"
          type="date"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
        />
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Gender</span>
        <select
          name="gender"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
        >
          <option value="">Select...</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>
      </label>

      <label className="space-y-1 text-sm">
        <span className="font-medium text-[var(--brand-950)]">Linked Guardian (Parent)</span>
        <select
          name="guardian_id"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2"
        >
          <option value="">Unlinked</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <label className="space-y-1 text-sm md:col-span-2">
        <span className="font-medium text-[var(--brand-950)]">Guardian Phone</span>
        <input
          name="guardian_phone"
          placeholder="+234..."
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 tabular-code"
        />
      </label>

      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--brand-950)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--brand-700)] disabled:opacity-50"
        >
          {pending ? "Registering & sending invite..." : "Register Student & Send Invite"}
        </button>
      </div>
    </form>
  );
}

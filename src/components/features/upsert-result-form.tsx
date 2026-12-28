"use client";

import { useActionState } from "react";
import { upsertResultAction } from "@/actions/results";
import type { ActionResult } from "@/actions/payments";

interface StudentOption {
  id: string;
  full_name: string;
  student_code: string | null;
  class_name: string | null;
}

export function UpsertResultForm({ students }: { students: StudentOption[] }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    upsertResultAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {state && (
        <div
          role={state.ok ? "status" : "alert"}
          className={`rounded-lg border px-3 py-2 text-xs font-medium ${
            state.ok
              ? "border-[var(--brand-300)] bg-[var(--brand-100)] text-[var(--brand-950)]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label
          htmlFor="studentId"
          className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
        >
          Student
        </label>
        <select
          id="studentId"
          name="studentId"
          required
          className="w-full rounded-lg border border-[var(--brand-300)] bg-white px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
        >
          <option value="">Select a student...</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name} {s.student_code ? `(${s.student_code})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="subject"
          className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
        >
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          type="text"
          required
          placeholder="Mathematics"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="term"
            className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
          >
            Term
          </label>
          <input
            id="term"
            name="term"
            type="text"
            required
            defaultValue="First Term"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="academicYear"
            className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
          >
            Session
          </label>
          <input
            id="academicYear"
            name="academicYear"
            type="text"
            required
            defaultValue="2026/2027"
            placeholder="YYYY/YYYY"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="caScore"
            className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
          >
            CA Score (0–40)
          </label>
          <input
            id="caScore"
            name="caScore"
            type="number"
            step="0.5"
            min="0"
            max="40"
            required
            placeholder="30"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />
        </div>
        <div>
          <label
            htmlFor="examScore"
            className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
          >
            Exam Score (0–60)
          </label>
          <input
            id="examScore"
            name="examScore"
            type="number"
            step="0.5"
            min="0"
            max="60"
            required
            placeholder="52"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="remark"
          className="mb-1 block text-xs font-semibold text-[var(--brand-950)]"
        >
          Remark (optional)
        </label>
        <input
          id="remark"
          name="remark"
          type="text"
          maxLength={150}
          placeholder="Very good"
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[var(--brand-950)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save Result"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { recordPaymentAction, type ActionResult } from "@/actions/payments";

interface StudentOption {
  id: string;
  full_name: string;
  student_code: string | null;
  class_name: string | null;
}

export function RecordPaymentForm({ students }: { students: StudentOption[] }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    recordPaymentAction,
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
        <label htmlFor="studentId" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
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

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label htmlFor="amount" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
            Amount
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="1"
            required
            placeholder="50000"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />
        </div>
        <div>
          <label htmlFor="currency" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
            Currency
          </label>
          <select
            id="currency"
            name="currency"
            defaultValue="NGN"
            className="w-full rounded-lg border border-[var(--brand-300)] bg-white px-2.5 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
          >
            <option value="NGN">NGN</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="paymentMethod" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
            Method
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            required
            className="w-full rounded-lg border border-[var(--brand-300)] bg-white px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
          >
            <option value="bank_transfer">Bank Transfer</option>
            <option value="cash">Cash</option>
            <option value="pos">POS</option>
            <option value="cheque">Cheque</option>
          </select>
        </div>
        <div>
          <label htmlFor="receiptCode" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
            Receipt Code
          </label>
          <input
            id="receiptCode"
            name="receiptCode"
            type="text"
            required
            placeholder="RCP-2026-001"
            className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm uppercase text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="term" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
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
          <label htmlFor="academicYear" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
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

      <div>
        <label htmlFor="notes" className="mb-1 block text-xs font-semibold text-[var(--brand-950)]">
          Notes (optional)
        </label>
        <input
          id="notes"
          name="notes"
          type="text"
          maxLength={300}
          placeholder="Part payment, teller ref, etc."
          className="w-full rounded-lg border border-[var(--brand-300)] px-3 py-2 text-sm text-[var(--brand-950)] focus:border-[var(--brand-700)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[var(--brand-950)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-700)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Recording..." : "Record Payment"}
      </button>
    </form>
  );
}

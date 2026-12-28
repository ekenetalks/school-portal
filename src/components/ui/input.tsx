import type { InputHTMLAttributes } from "react";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg border border-[var(--brand-300)] bg-white px-3 py-2 text-sm text-[var(--brand-950)] placeholder:text-[var(--brand-700)]/50 focus:border-[var(--brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

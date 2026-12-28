import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--brand-950)] text-white hover:bg-[var(--brand-700)] focus-visible:ring-[var(--brand-500)]",
  secondary:
    "border border-[var(--brand-300)] bg-white text-[var(--brand-950)] hover:bg-[var(--brand-100)] focus-visible:ring-[var(--brand-500)]",
  danger:
    "bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-400",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}

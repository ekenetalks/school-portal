import { z } from "zod";

/**
 * Reusable primitives
 */
export const uuidSchema = z.string().uuid("Invalid ID format.");

export const safeRedirectSchema = z
  .string()
  .trim()
  .default("/portal")
  .transform((val) => {
    if (val.startsWith("/") && !val.startsWith("//") && !val.includes("://")) {
      return val;
    }
    return "/portal";
  });

export const roleSchema = z.enum(["admin", "teacher", "student", "parent"]);

/**
 * Login form validation
 */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  next: safeRedirectSchema.optional(),
});

/**
 * Manual Payment Ledger validation
 * Enforces positive integers/amounts, unique receipt format, and safe text notes.
 */
export const paymentMethodSchema = z.enum(["cash", "bank_transfer", "pos", "cheque"]);

export const recordPaymentSchema = z.object({
  studentId: uuidSchema,
  amount: z.coerce
    .number()
    .finite("Amount must be a valid number.")
    .positive("Amount must be greater than zero.")
    .max(10_000_000, "Amount exceeds the maximum allowed single entry."),
  currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
  paymentMethod: paymentMethodSchema,
  receiptCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Receipt code is too short.")
    .max(40, "Receipt code is too long.")
    .regex(/^[A-Z0-9-]+$/, "Receipt code may only contain letters, numbers, and hyphens."),
  term: z.string().trim().min(2).max(40),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Use format YYYY/YYYY (e.g. 2026/2027)."),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer.").optional(),
});

/**
 * Student Result / Grade entry validation
 */
export const upsertResultSchema = z.object({
  studentId: uuidSchema,
  subject: z.string().trim().min(2, "Subject is required.").max(80),
  term: z.string().trim().min(2).max(40),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Use format YYYY/YYYY (e.g. 2026/2027)."),
  caScore: z.coerce.number().finite().min(0).max(40, "CA score must be between 0 and 40."),
  examScore: z.coerce.number().finite().min(0).max(60, "Exam score must be between 0 and 60."),
  remark: z.string().trim().max(150).optional(),
});

/**
 * Admin-created profile/student update validation
 */
export const updateProfileSchema = z.object({
  userId: uuidSchema,
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  isActive: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type UpsertResultInput = z.infer<typeof upsertResultSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

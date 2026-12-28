import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid 6-digit hex color (e.g. #03045E)");

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SCHOOL_NAME: z.string().trim().min(1).default("School Portal"),
  NEXT_PUBLIC_BRAND_950: hexColorSchema.default("#03045E"),
  NEXT_PUBLIC_BRAND_700: hexColorSchema.default("#0077B6"),
  NEXT_PUBLIC_BRAND_500: hexColorSchema.default("#00B4D8"),
  NEXT_PUBLIC_BRAND_300: hexColorSchema.default("#90E0EF"),
  NEXT_PUBLIC_BRAND_100: hexColorSchema.default("#CAF0F8"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
});

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),
});

function parsePublicEnv() {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SCHOOL_NAME: process.env.NEXT_PUBLIC_SCHOOL_NAME,
    NEXT_PUBLIC_BRAND_950: process.env.NEXT_PUBLIC_BRAND_950,
    NEXT_PUBLIC_BRAND_700: process.env.NEXT_PUBLIC_BRAND_700,
    NEXT_PUBLIC_BRAND_500: process.env.NEXT_PUBLIC_BRAND_500,
    NEXT_PUBLIC_BRAND_300: process.env.NEXT_PUBLIC_BRAND_300,
    NEXT_PUBLIC_BRAND_100: process.env.NEXT_PUBLIC_BRAND_100,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!result.success) {
    console.error(
      "❌ Invalid public environment variables:",
      result.error.flatten().fieldErrors
    );
    throw new Error("Invalid public environment configuration.");
  }

  return result.data;
}

export const publicEnv = parsePublicEnv();

/**
 * Call strictly inside server-only code (e.g. admin provisioning scripts).
 * Throws immediately if called from a browser environment.
 */
export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() cannot be called on the client.");
  }

  const result = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!result.success) {
    console.error(
      "❌ Invalid server environment variables:",
      result.error.flatten().fieldErrors
    );
    throw new Error("Invalid server environment configuration.");
  }

  return result.data;
}

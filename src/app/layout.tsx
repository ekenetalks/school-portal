import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/features/sw-register";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function safeHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

const schoolName = (process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "School Portal").trim() || "School Portal";

const brandPalette = {
  "--brand-950": safeHex(process.env.NEXT_PUBLIC_BRAND_950, "#03045E"),
  "--brand-700": safeHex(process.env.NEXT_PUBLIC_BRAND_700, "#0077B6"),
  "--brand-500": safeHex(process.env.NEXT_PUBLIC_BRAND_500, "#00B4D8"),
  "--brand-300": safeHex(process.env.NEXT_PUBLIC_BRAND_300, "#90E0EF"),
  "--brand-100": safeHex(process.env.NEXT_PUBLIC_BRAND_100, "#CAF0F8"),
} as React.CSSProperties;

export const metadata: Metadata = {
  title: {
    default: schoolName,
    template: `%s | ${schoolName}`,
  },
  description: `Student, parent, teacher, and administrator portal for ${schoolName}.`,
  applicationName: schoolName,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: schoolName,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: (brandPalette as Record<string, string>)["--brand-950"],
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={jakartaSans.variable}
      style={brandPalette}
    >
      <body className="min-h-dvh bg-[#f8fcfe] font-sans text-[var(--brand-950)] antialiased selection:bg-[var(--brand-100)] selection:text-[var(--brand-950)]">
        {children}
        <ServiceWorkerRegister/>
      </body>
    </html>
  );
}

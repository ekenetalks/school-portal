import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Safely extract the Supabase origin for CSP connect-src / img-src
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
let supabaseOrigin = "";
let supabaseWsOrigin = "";

try {
  if (supabaseUrl) {
    const parsed = new URL(supabaseUrl);
    supabaseOrigin = parsed.origin;
    supabaseWsOrigin = parsed.origin.replace(/^http/, "ws");
  }
} catch {
  // Invalid URL will be caught strictly by src/lib/env.ts at runtime
}

const connectSrc = [
  "'self'",
  supabaseOrigin,
  supabaseWsOrigin,
  ...(isDev
    ? [
        "https://*.github.dev",
        "https://github.dev",
        "https://*.app.github.dev",
        "wss://*.github.dev",
        "wss://*.app.github.dev",
        "ws://localhost:*",
        "http://localhost:*",
      ]
    : []),
]
  .filter(Boolean)
  .join(" ");

const cspHeader = [
  "default-src 'self'",
  // Note: Next.js dev mode needs 'unsafe-eval'; in Step 3 we can upgrade script-src to per-request nonces in middleware.ts
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabaseOrigin}`.trim(),
  "font-src 'self' data:",
  `connect-src ${connectSrc}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: cspHeader,
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {

  experimental: {
    serverActions: {
      allowedOrigins: [
        "super-spork-pjp7w6wgg6r5h6p65-3000.app.github.dev",
        "*.app.github.dev",
        "localhost:3000",
      ],
    },
  },
    
  // Hide the X-Powered-By: Next.js header
  poweredByHeader: false,

  // Strict React checks in development
  reactStrictMode: true,

  // Only allow images from your own Supabase Storage host
  images: {
    unoptimized: false,
    remotePatterns: supabaseOrigin
      ? [
          {
            protocol: "https",
            hostname: new URL(supabaseOrigin).hostname,
            pathname: "/storage/v1/object/**",
          },
        ]
      : [],
  },

  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Ensure the PWA service worker is never stale-cached by browsers
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};





export default nextConfig;

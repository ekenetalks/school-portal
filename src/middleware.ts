import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always call getUser() (never getSession()) to verify the JWT with Supabase Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search, searchParams } = request.nextUrl;
  const isPortalRoute = pathname.startsWith("/portal");
  const isAuthRoute = pathname === "/login" || pathname === "/mfa";

  // 1. Protect /portal/** routes: redirect signed-out users to /login
  if (isPortalRoute && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Enforce MFA step-up if user has a verified factor (aal1 -> aal2)
  if (user && isPortalRoute) {
    const { data: aalData } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (
      aalData &&
      aalData.nextLevel === "aal2" &&
      aalData.currentLevel !== "aal2"
    ) {
      const mfaUrl = request.nextUrl.clone();
      mfaUrl.pathname = "/mfa";
      mfaUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(mfaUrl);
    }
  }

  // 3. Keep already signed-in users off /login, EXCEPT when returning from a portal error
  if (user && pathname === "/login" && !searchParams.get("error")) {
    const portalUrl = request.nextUrl.clone();
    portalUrl.pathname = "/portal";
    portalUrl.search = "";
    return NextResponse.redirect(portalUrl);
  }

  // 4. Prevent unauthenticated access to /mfa
  if (!user && pathname === "/mfa") {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  // Ensure auth pages are never cached by shared proxies
  if (isAuthRoute || isPortalRoute) {
    supabaseResponse.headers.set("Cache-Control", "no-store");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

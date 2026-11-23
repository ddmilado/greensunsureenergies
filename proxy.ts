import { NextResponse, type NextRequest } from "next/server";
import { authReturnPath } from "./app/lib/auth-return-path";
import { createRequestAuthClient } from "./app/lib/supabase/request";

const PROTECTED = ["/checkout", "/account", "/admin"];
const AUTH_PAGES = ["/login", "/signup"];

// Supabase stores the session in `sb-<ref>-auth-token`, chunked into
// `...auth-token.0`, `...auth-token.1`, etc. when it is large.
const SESSION_COOKIE = /^sb-.*-auth-token(\.\d+)?$/;

function hasSession(request: NextRequest) {
  return request.cookies.getAll().some(({ name }) => SESSION_COOKIE.test(name));
}

// Next's proxy adapter parses the Location header with `new URL()`, so a
// relative value throws and turns the redirect into a 500. Always resolve
// redirects against the request origin.
function redirect(request: NextRequest, location: string) {
  return NextResponse.redirect(new URL(location, request.nextUrl.origin), 303);
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isProtected = PROTECTED.some((path) => pathname === path || pathname.startsWith(path + "/"));

  if (!isAuthPage && !isProtected) return NextResponse.next();

  // No session cookie means there is nothing to refresh. Keep the auth pages
  // instant and send signed-out visitors straight to sign-in.
  if (!hasSession(request)) {
    if (!isProtected) return NextResponse.next();
    const params = new URLSearchParams({ next: pathname + search });
    return redirect(request, `/login?${params}`);
  }

  const { supabase, applyCookies } = createRequestAuthClient(request);

  if (isAuthPage) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      return applyCookies(redirect(request, authReturnPath(searchParams.get("next"))));
    }
  } else {
    // Supabase reads single and chunked session cookies, refreshing them as needed.
    // Account and admin pages still check the user's permissions in the DAL.
    const { data } = await supabase.auth.getUser();
    if (!data?.user) {
      const params = new URLSearchParams({ next: pathname + search });
      return applyCookies(redirect(request, `/login?${params}`));
    }
  }

  return applyCookies(NextResponse.next({ request: { headers: request.headers } }));
}

export const config = {
  matcher: ["/login", "/signup", "/checkout/:path*", "/account/:path*", "/admin/:path*"],
};

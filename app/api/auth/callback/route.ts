import { NextResponse, type NextRequest } from "next/server";
import { authReturnPath } from "@/app/lib/auth-return-path";
import { createRequestAuthClient } from "@/app/lib/supabase/request";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const { supabase, applyCookies } = createRequestAuthClient(request);
  let location = "/login?error=auth";

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (data.session && !error) {
      location = authReturnPath(request.nextUrl.searchParams.get("next"));
    } else if (error) {
      console.warn("Google session exchange failed", error.code ?? error.name);
    }
  }

  // A relative Location header throws inside Next's proxy/route adapter.
  const response = NextResponse.redirect(new URL(location, request.nextUrl.origin), 303);
  response.headers.set("Cache-Control", "private, no-store");
  return applyCookies(response);
}

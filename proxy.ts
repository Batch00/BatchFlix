import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const PROTECTED_PREFIXES = [
  "/library",
  "/lists",
  "/stats",
  "/search",
  "/media",
  "/person",
  "/discover",
  "/keywords",
  "/favorites",
];

export async function proxy(request: NextRequest) {
  const { supabaseResponse, user, unavailable } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  // Carry refreshed or deleted auth cookies, with their options, onto any other
  // response so the change is not lost.
  function withAuthCookies(response: NextResponse) {
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie);
    });
    return response;
  }

  if (isProtected && unavailable) {
    // A 503 makes in-app navigation fall back to a full page load, which then
    // gets the page below at the same address.
    if (request.headers.get("sec-fetch-dest") === "empty") {
      return withAuthCookies(new NextResponse(null, { status: 503 }));
    }
    return withAuthCookies(
      NextResponse.rewrite(new URL("/cant-connect", request.url))
    );
  }

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return withAuthCookies(NextResponse.redirect(url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

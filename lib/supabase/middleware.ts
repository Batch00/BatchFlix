import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { sessionSafeFetch } from "@/lib/supabase/fetch";

// supabase-js retries a failed refresh for up to 30 seconds, which is too long
// to hold a page.
const SESSION_CHECK_TIMEOUT_MS = 5000;

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: sessionSafeFetch },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims verifies the JWT signature locally against the cached JWKS and
  // only calls Supabase when the token needs refreshing. getUser would add a
  // network round trip to every request, and the pages call it anyway.
  // null means the check timed out.
  const check = await Promise.race([
    supabase.auth.getClaims(),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), SESSION_CHECK_TIMEOUT_MS)
    ),
  ]);

  return {
    supabaseResponse,
    user: check?.data?.claims ?? null,
    // The session could not be checked, which is not the same as signed out.
    unavailable: !check || isAuthRetryableFetchError(check.error),
  };
}

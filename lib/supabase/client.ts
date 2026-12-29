import { createBrowserClient } from "@supabase/ssr";
import { sessionSafeFetch } from "@/lib/supabase/fetch";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { fetch: sessionSafeFetch } }
  );
}

// Removes this app's Supabase cookies on this device, chunks included, without
// contacting Supabase. No domain is given, so other Batch Apps are not touched.
export function clearAuthCookies() {
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (/^sb-.+-auth-token/.test(name)) {
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  }
}

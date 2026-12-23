import * as path from "path";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import * as dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { DEMO_USER_ID } from "@/lib/constants";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env.local") });

const DEMO_EMAIL = "demo@batchflix.com";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

const auth = { autoRefreshToken: false, persistSession: false };
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth });
const demo = createClient(SUPABASE_URL, ANON_KEY, { auth });

async function main() {
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: DEMO_EMAIL,
  });
  if (linkError) throw linkError;
  if (link.user.id !== DEMO_USER_ID) throw new Error("Not the demo user");

  const { error: verifyError } = await demo.auth.verifyOtp({
    token_hash: link.properties.hashed_token,
    type: "email",
  });
  if (verifyError) throw verifyError;

  const { data: media, error: mediaError } = await demo
    .schema("batchflix")
    .from("media_items")
    .select("id")
    .limit(1)
    .single();
  if (mediaError) throw mediaError;

  const id = randomUUID();
  const { error } = await demo.schema("batchflix").from("user_media").insert({
    id,
    user_id: DEMO_USER_ID,
    media_id: media.id,
    status: "watchlist",
  });

  // Row level security also refuses with 42501, so the message has to match too.
  if (
    error?.code === "42501" &&
    error.message === "The BatchFlix demo account is read-only."
  ) {
    console.log(`PASS: insert refused with 42501 (${error.message})`);
  } else {
    process.exitCode = 1;
    console.error(
      error
        ? `FAIL: insert failed for another reason: ${error.code} ${error.message}`
        : "FAIL: the demo user was able to insert a row"
    );
    if (!error) {
      const { error: deleteError } = await admin
        .schema("batchflix")
        .from("user_media")
        .delete()
        .eq("id", id);
      console.error(
        deleteError
          ? `Could not delete test row ${id}: ${deleteError.message}`
          : "Test row deleted"
      );
    }
  }

  await demo.auth.signOut({ scope: "local" });
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

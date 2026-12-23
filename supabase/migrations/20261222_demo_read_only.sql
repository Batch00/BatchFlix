-- DEMO-1: make the shared demo account read-only in the database.
-- Run by hand in the Supabase SQL editor.

-- ---------------------------------------------------------------------------
-- STEP 1: block direct writes by the demo user. Safe to run now and re-run.
-- Afterwards run: npx tsx scripts/check-demo-readonly.ts
--
-- The id below is DEMO_USER_ID in lib/constants.ts.
-- ---------------------------------------------------------------------------
BEGIN;

CREATE OR REPLACE FUNCTION batchflix.demo_block_writes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- auth.uid() is null for the service role, so admin client writes still pass.
  IF auth.uid() = '64de1bd5-bba6-4963-a798-fe06315739da'::uuid THEN
    RAISE EXCEPTION 'The BatchFlix demo account is read-only.'
      USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user_media', 'lists', 'list_items', 'tv_progress',
    'year_in_review_snapshots'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS demo_read_only ON batchflix.%I', t);
    EXECUTE format(
      'CREATE TRIGGER demo_read_only
         BEFORE INSERT OR UPDATE OR DELETE ON batchflix.%I
         FOR EACH ROW EXECUTE FUNCTION batchflix.demo_block_writes()', t);
  END LOOP;
END;
$$;

COMMIT;

-- ---------------------------------------------------------------------------
-- STEP 2: RUN ONLY AFTER THE NEW DEMO BUTTON WORKS IN PRODUCTION.
-- Replaces the old demo password with a random value nobody knows. The version
-- of the app before DEMO-1 signs in with that password, so running this early
-- breaks its demo button.
--
-- Commented out so that running this whole file only applies step 1. To run
-- it, copy the statement into the SQL editor without the leading dashes.
-- ---------------------------------------------------------------------------
-- update auth.users set encrypted_password = extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf')) where email = 'demo@batchflix.com';

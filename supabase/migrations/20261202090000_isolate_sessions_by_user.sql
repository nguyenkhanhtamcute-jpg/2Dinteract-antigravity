/*
# Isolate practice history per signed-in user

Students now sign in with Google (Supabase Auth). Each row belongs to one
auth user and RLS only lets that user read, insert or delete it.

1. Columns
- `user_id` (uuid, references auth.users, cascades on account delete).
  Defaults to auth.uid() so an insert from a signed-in client fills it in.
  Rows saved before this migration keep user_id = NULL: they are kept, but no
  signed-in user can see them any more. Assign or delete them manually if
  needed.

2. Security
- The anon role loses all access (it could previously read and delete every
  row with the public anon key).
- `authenticated` can only touch rows where user_id = auth.uid().
*/

ALTER TABLE practice_sessions
  ADD COLUMN IF NOT EXISTS user_id uuid
  REFERENCES auth.users (id) ON DELETE CASCADE
  DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS practice_sessions_user_created_idx
  ON practice_sessions (user_id, created_at DESC);

REVOKE ALL ON practice_sessions FROM anon;
GRANT SELECT, INSERT, DELETE ON practice_sessions TO authenticated;

DROP POLICY IF EXISTS "sessions_select" ON practice_sessions;
CREATE POLICY "sessions_select" ON practice_sessions
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "sessions_insert" ON practice_sessions;
CREATE POLICY "sessions_insert" ON practice_sessions
FOR INSERT
TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "sessions_delete" ON practice_sessions;
CREATE POLICY "sessions_delete" ON practice_sessions
FOR DELETE
TO authenticated
USING (user_id = (SELECT auth.uid()));

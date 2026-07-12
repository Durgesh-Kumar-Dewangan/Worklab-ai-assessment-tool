-- Fix 1: profiles_table_public_exposure
-- Restrict profile reads to the owner only (removes public exposure of sensitive academic identifiers)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Fix 2 & 3: student_exam_sessions_anonymous_access + student_exam_sessions_email_exposure
-- Require authentication to create a session and bind the row to the authenticated user
DROP POLICY IF EXISTS "Anyone can create a session (for exam access)" ON public.student_exam_sessions;

CREATE POLICY "Authenticated users can create their own session"
ON public.student_exam_sessions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = student_user_id);
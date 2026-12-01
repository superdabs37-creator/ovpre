-- Migration: Allow public.users self-registration insert, admin updates, and safe pre-login username->email lookup
BEGIN;

-- 1. Safe RPC to resolve username -> email before login without exposing public.users to anon
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier TEXT)
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT email
    FROM public.users
    WHERE deleted_at IS NULL
      AND (LOWER(username) = LOWER(TRIM(p_identifier)) OR LOWER(email) = LOWER(TRIM(p_identifier)))
    LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;

-- 2. Allow newly signed-up authenticated users to insert their own public.users profile row
DROP POLICY IF EXISTS users_insert_self ON public.users;
CREATE POLICY users_insert_self ON public.users
FOR INSERT TO authenticated
WITH CHECK (auth_user_id = auth.uid());

-- 3. Allow users to update their own row, and Super Admin / OVPRE Admin to update any user row
DROP POLICY IF EXISTS users_update_admin ON public.users;
CREATE POLICY users_update_admin ON public.users
FOR UPDATE TO authenticated
USING (
    id = public.app_current_profile_id()
    OR public.app_current_role() IN ('Super Admin', 'OVPRE Admin')
)
WITH CHECK (
    id = public.app_current_profile_id()
    OR public.app_current_role() IN ('Super Admin', 'OVPRE Admin')
);

COMMIT;

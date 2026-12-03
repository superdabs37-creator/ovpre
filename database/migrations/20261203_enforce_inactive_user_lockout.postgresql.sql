-- Migration: Enforce Inactive account lockout at both login/session RPC and RLS levels
-- Safe & pure SQL (uses $$ only in standard SQL functions; run with 'Run without RLS' if prompted)

BEGIN;

-- 1. Enforce status = 'Active' inside app_current_profile_id() so Inactive accounts cannot access/modify any data via RLS
CREATE OR REPLACE FUNCTION public.app_current_profile_id()
RETURNS BIGINT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
    SELECT id
    FROM public.users
    WHERE deleted_at IS NULL
      AND status = 'Active'
      AND (
          auth_user_id = auth.uid()
          OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      )
    ORDER BY (auth_user_id = auth.uid()) DESC, id ASC
    LIMIT 1
$$;

-- 2. Pre-login identifier lookup returning { exists, email, username, status } so Inactive accounts are blocked immediately
CREATE OR REPLACE FUNCTION public.check_login_identifier_status(p_identifier TEXT)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'exists', TRUE,
        'email', email,
        'username', username,
        'status', status
    )
    FROM public.users
    WHERE deleted_at IS NULL
      AND (LOWER(username) = LOWER(TRIM(p_identifier)) OR LOWER(email) = LOWER(TRIM(p_identifier)))
    LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.check_login_identifier_status(TEXT) TO anon, authenticated;

-- 3. Post-login / session check returning the signed-in user's full profile & live status regardless of Inactive RLS filter
CREATE OR REPLACE FUNCTION public.get_my_login_profile()
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT jsonb_build_object(
        'id', id,
        'auth_user_id', auth_user_id,
        'fullname', fullname,
        'username', username,
        'email', email,
        'role', role,
        'department_id', department_id,
        'status', status,
        'created_at', created_at,
        'profile_photo', profile_photo
    )
    FROM public.users
    WHERE deleted_at IS NULL
      AND (
          auth_user_id = auth.uid()
          OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      )
    ORDER BY (auth_user_id = auth.uid()) DESC, id ASC
    LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_login_profile() TO authenticated;

-- 4. Ensure Super Admin / OVPRE Admin can view & update ALL accounts (Active and Inactive)
DROP POLICY IF EXISTS users_select_authenticated ON public.users;
CREATE POLICY users_select_authenticated ON public.users
FOR SELECT TO authenticated
USING (
    (status = 'Active' AND deleted_at IS NULL)
    OR auth_user_id = auth.uid()
    OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR public.app_current_role() IN ('Super Admin', 'OVPRE Admin')
);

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

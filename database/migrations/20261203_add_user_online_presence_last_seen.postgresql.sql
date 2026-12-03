-- Migration: Add last_seen_at heartbeat column and safe role-directory presence RPCs
BEGIN;

-- 1. Add persistent last_seen_at timestamp to public.users
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_last_seen_at
    ON public.users (last_seen_at DESC)
    WHERE deleted_at IS NULL;

-- 2. Lightweight heartbeat RPC: allows any active authenticated user to update their own last_seen_at
CREATE OR REPLACE FUNCTION public.ping_my_presence()
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    prof_id BIGINT;
    ts TIMESTAMPTZ := NOW();
BEGIN
    prof_id := public.app_current_profile_id();
    IF prof_id IS NULL THEN
        RETURN NULL;
    END IF;

    UPDATE public.users
    SET last_seen_at = ts
    WHERE id = prof_id
      AND deleted_at IS NULL
      AND status = 'Active';

    RETURN ts;
END;
$$;

REVOKE ALL ON FUNCTION public.ping_my_presence() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ping_my_presence() TO authenticated;

-- 3. Minimal presence directory RPC: returns non-sensitive fields for active accounts (filtered client-side per role/college)
CREATE OR REPLACE FUNCTION public.get_visible_online_directory()
RETURNS TABLE (
    id BIGINT,
    fullname TEXT,
    username TEXT,
    role TEXT,
    department_id BIGINT,
    status TEXT,
    last_seen_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        u.id,
        u.fullname,
        u.username,
        u.role,
        u.department_id,
        u.status,
        u.last_seen_at
    FROM public.users u
    WHERE u.deleted_at IS NULL
      AND COALESCE(u.status, 'Active') = 'Active'
    ORDER BY u.last_seen_at DESC NULLS LAST, u.fullname ASC;
$$;

REVOKE ALL ON FUNCTION public.get_visible_online_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_visible_online_directory() TO authenticated;

COMMIT;

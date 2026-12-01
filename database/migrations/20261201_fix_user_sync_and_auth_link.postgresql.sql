-- Migration: Link existing public.users to auth.users, allow Faculty Researcher role, and add register_user_profile RPC
BEGIN;

-- 1. Link any existing public.users rows (including Super Admin) to auth.users by email
UPDATE public.users u
SET auth_user_id = a.id
FROM auth.users a
WHERE u.auth_user_id IS NULL
  AND LOWER(u.email) = LOWER(a.email);

-- 2. Ensure Faculty Researcher is allowed alongside Researcher in users_role_allowed_check
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_allowed_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_allowed_check CHECK (role IN (
    'Super Admin', 'OVPRE Admin', 'Research Coordinator', 'Extension Coordinator',
    'Faculty Extensionist', 'Faculty Researcher', 'Researcher',
    'Research Director', 'Extension Director', 'Director for Research and Creative Works', 'OVPRE Secretariat'
));

-- 3. Secure RPC for registration: inserts/updates public.users after auth.signUp even if email confirmation is enabled
CREATE OR REPLACE FUNCTION public.register_user_profile(
    p_auth_user_id UUID,
    p_fullname TEXT,
    p_username TEXT,
    p_email TEXT,
    p_phone TEXT DEFAULT NULL,
    p_gender TEXT DEFAULT NULL,
    p_birthday TEXT DEFAULT NULL,
    p_role TEXT DEFAULT 'Faculty Researcher',
    p_department_id BIGINT DEFAULT NULL,
    p_status TEXT DEFAULT 'Active'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_exists BOOLEAN;
    v_row public.users%ROWTYPE;
BEGIN
    SELECT EXISTS(
        SELECT 1 FROM auth.users
        WHERE id = p_auth_user_id AND LOWER(email) = LOWER(TRIM(p_email))
    ) INTO v_exists;

    IF NOT v_exists THEN
        RAISE EXCEPTION 'Auth user verification failed';
    END IF;

    SELECT * INTO v_row
    FROM public.users
    WHERE auth_user_id = p_auth_user_id OR LOWER(email) = LOWER(TRIM(p_email))
    LIMIT 1;

    IF FOUND THEN
        UPDATE public.users
        SET auth_user_id = COALESCE(auth_user_id, p_auth_user_id),
            fullname = COALESCE(NULLIF(TRIM(p_fullname), ''), fullname),
            username = COALESCE(NULLIF(TRIM(p_username), ''), username),
            phone = COALESCE(NULLIF(TRIM(p_phone), ''), phone),
            gender = COALESCE(NULLIF(TRIM(p_gender), ''), gender),
            birthday = CASE WHEN NULLIF(TRIM(p_birthday), '') IS NOT NULL THEN p_birthday::DATE ELSE birthday END,
            role = COALESCE(NULLIF(TRIM(p_role), ''), role),
            department_id = COALESCE(p_department_id, department_id),
            updated_at = NOW()
        WHERE id = v_row.id
        RETURNING * INTO v_row;
    ELSE
        INSERT INTO public.users (
            auth_user_id, fullname, username, email, phone, gender, birthday, role, department_id, status
        ) VALUES (
            p_auth_user_id,
            TRIM(p_fullname),
            TRIM(p_username),
            LOWER(TRIM(p_email)),
            NULLIF(TRIM(p_phone), ''),
            NULLIF(TRIM(p_gender), ''),
            CASE WHEN NULLIF(TRIM(p_birthday), '') IS NOT NULL THEN p_birthday::DATE ELSE NULL END,
            COALESCE(NULLIF(TRIM(p_role), ''), 'Faculty Researcher'),
            p_department_id,
            COALESCE(NULLIF(TRIM(p_status), ''), 'Active')
        )
        RETURNING * INTO v_row;
    END IF;

    RETURN to_jsonb(v_row);
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_user_profile(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TEXT) TO anon, authenticated;

COMMIT;

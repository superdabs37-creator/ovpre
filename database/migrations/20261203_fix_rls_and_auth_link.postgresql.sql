-- Migration: Link missing auth_user_id in public.users and allow all active roles to insert their own submissions
BEGIN;

-- 1. Link any public.users rows missing auth_user_id by matching email in auth.users
UPDATE public.users u
SET auth_user_id = a.id
FROM auth.users a
WHERE LOWER(u.email) = LOWER(a.email)
  AND (u.auth_user_id IS NULL OR u.auth_user_id <> a.id);

-- 2. Ensure app_current_profile_id() resolves reliably via auth_user_id or JWT email
CREATE OR REPLACE FUNCTION public.app_current_profile_id()
RETURNS INT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
    SELECT id
    FROM public.users
    WHERE deleted_at IS NULL
      AND (
          auth_user_id = auth.uid()
          OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      )
    ORDER BY (auth_user_id = auth.uid()) DESC, id ASC
    LIMIT 1
$$;

-- 3. Ensure app_current_role() maps Faculty Researcher, COUNCIL, Directors, and Admin cleanly
CREATE OR REPLACE FUNCTION public.app_current_role()
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
    SELECT CASE role
        WHEN 'Research Director' THEN 'Research Coordinator'
        WHEN 'Director for Research and Creative Works' THEN 'Research Coordinator'
        WHEN 'COUNCIL Research' THEN 'Research Coordinator'
        WHEN 'Faculty Researcher' THEN 'Researcher'
        WHEN 'Extension Director' THEN 'Extension Coordinator'
        WHEN 'COUNCIL Extension' THEN 'Extension Coordinator'
        WHEN 'OVPRE Secretariat' THEN 'OVPRE Admin'
        ELSE role
    END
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

-- 4. Update INSERT policies for research_projects, extension_projects, and documents
DROP POLICY IF EXISTS research_insert_owned ON public.research_projects;
CREATE POLICY research_insert_owned ON public.research_projects FOR INSERT TO authenticated
WITH CHECK (
    submitted_by = public.app_current_profile_id()
    AND public.app_current_role() IN ('Researcher', 'Research Coordinator', 'Research Director', 'Super Admin', 'OVPRE Admin')
);

DROP POLICY IF EXISTS extension_insert_owned ON public.extension_projects;
CREATE POLICY extension_insert_owned ON public.extension_projects FOR INSERT TO authenticated
WITH CHECK (
    submitted_by = public.app_current_profile_id()
    AND public.app_current_role() IN ('Faculty Extensionist', 'Extension Coordinator', 'Extension Director', 'Super Admin', 'OVPRE Admin')
);

DROP POLICY IF EXISTS documents_insert_owned ON public.documents;
CREATE POLICY documents_insert_owned ON public.documents FOR INSERT TO authenticated
WITH CHECK (
    uploaded_by = public.app_current_profile_id()
    AND public.app_current_role() IN (
        'Super Admin', 'OVPRE Admin', 'Research Director', 'Extension Director',
        'Research Coordinator', 'Extension Coordinator', 'Faculty Extensionist', 'Researcher'
    )
);

COMMIT;

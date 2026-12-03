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
RETURNS BIGINT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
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

-- 3. Ensure app_current_role() maps Faculty Researcher, COUNCIL, and Secretariat cleanly
CREATE OR REPLACE FUNCTION public.app_current_role()
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
    SELECT CASE role
        WHEN 'COUNCIL Research' THEN 'Research Coordinator'
        WHEN 'Faculty Researcher' THEN 'Researcher'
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

-- 5. Auto-fill submitted_by / uploaded_by from app_current_profile_id() on INSERT
CREATE OR REPLACE FUNCTION public.auto_set_submitted_by()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE
    prof_id BIGINT;
BEGIN
    prof_id := public.app_current_profile_id();
    IF prof_id IS NOT NULL THEN
        IF TG_TABLE_NAME = 'documents' THEN
            NEW.uploaded_by := prof_id;
        ELSE
            NEW.submitted_by := prof_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_research_auto_submitted_by ON public.research_projects;
CREATE TRIGGER trg_research_auto_submitted_by
BEFORE INSERT ON public.research_projects
FOR EACH ROW EXECUTE FUNCTION public.auto_set_submitted_by();

DROP TRIGGER IF EXISTS trg_extension_auto_submitted_by ON public.extension_projects;
CREATE TRIGGER trg_extension_auto_submitted_by
BEFORE INSERT ON public.extension_projects
FOR EACH ROW EXECUTE FUNCTION public.auto_set_submitted_by();

DROP TRIGGER IF EXISTS trg_documents_auto_uploaded_by ON public.documents;
CREATE TRIGGER trg_documents_auto_uploaded_by
BEFORE INSERT ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.auto_set_submitted_by();

COMMIT;

-- Migration: Allow Faculty Researcher and Faculty Extensionist to INSERT/SELECT/UPDATE their own submissions in Supabase RLS
BEGIN;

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
    WHERE auth_user_id = auth.uid() AND status = 'Active' AND deleted_at IS NULL
    LIMIT 1
$$;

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

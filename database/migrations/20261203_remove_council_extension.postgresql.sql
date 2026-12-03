-- Migration: Completely remove COUNCIL Extension role, demo accounts, RLS/check references,
-- and reroute any Pending Council Review extension projects directly to Extension Director.

BEGIN;

-- 1. Reroute any extension_projects previously routed to COUNCIL Extension directly to Extension Director
UPDATE public.extension_projects
SET status = 'Pending Director Review',
    workflow_stage = 'Stage 2: Director Evaluation'
WHERE status = 'Pending Council Review'
   OR workflow_stage = 'Stage 2: Council Review';

-- 2. Delete all COUNCIL Extension profiles from public.users
DELETE FROM public.users
WHERE role = 'COUNCIL Extension'
   OR LOWER(username) LIKE 'ce\_%' ESCAPE '\'
   OR LOWER(email) LIKE 'ce.%@plsp.edu.ph';

-- 3. Delete all COUNCIL Extension auth accounts (auth.identities cascades automatically)
DELETE FROM auth.users
WHERE LOWER(email) LIKE 'ce.%@plsp.edu.ph'
   OR COALESCE(raw_user_meta_data->>'role', '') = 'COUNCIL Extension';

-- 4. Update users_role_allowed_check to disallow COUNCIL Extension
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_allowed_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_allowed_check CHECK (role IN (
    'Super Admin', 'OVPRE Admin', 'Research Coordinator', 'Extension Coordinator',
    'COUNCIL Research',
    'Faculty Extensionist', 'Faculty Researcher', 'Researcher',
    'Research Director', 'Extension Director', 'Director for Research and Creative Works', 'OVPRE Secretariat'
));

-- 5. Update app_current_role() to remove COUNCIL Extension mapping
CREATE OR REPLACE FUNCTION public.app_current_role()
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, auth
AS $$
    SELECT CASE role
        WHEN 'COUNCIL Research' THEN 'Research Coordinator'
        WHEN 'Faculty Researcher' THEN 'Researcher'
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

-- 6. Update storage upload policy to remove COUNCIL Extension
DROP POLICY IF EXISTS record_files_insert_owner ON storage.objects;
CREATE POLICY record_files_insert_owner ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'irecord-records'
    AND (
        owner = auth.uid()
        OR owner_id = auth.uid()::text
        OR public.app_current_role() IN (
            'Super Admin', 'OVPRE Admin', 'Research Director', 'Extension Director',
            'Research Coordinator', 'Extension Coordinator', 'COUNCIL Research',
            'Faculty Researcher', 'Faculty Extensionist', 'Researcher'
        )
    )
);

COMMIT;

-- Verify: zero COUNCIL Extension accounts remain
SELECT role, COUNT(*) AS account_count
FROM public.users
WHERE deleted_at IS NULL
GROUP BY role
ORDER BY role;

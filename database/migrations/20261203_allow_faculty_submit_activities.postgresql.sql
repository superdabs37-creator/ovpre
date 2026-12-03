-- Allow Faculty Researchers, Faculty Extensionists, and COUNCIL Research to propose/submit
-- Pending activities in Calendar of Activities, while reserving Approval/Rejection for Admins & Directors.

BEGIN;

DROP POLICY IF EXISTS activities_insert_owned ON public.activities;
CREATE POLICY activities_insert_owned ON public.activities FOR INSERT TO authenticated
WITH CHECK (
    (created_by = public.app_current_profile_id() OR created_by IS NULL)
    AND (
        public.app_current_role() IN ('Super Admin', 'OVPRE Admin', 'Research Director', 'Extension Director')
        OR (
            public.app_current_role() IN ('Research Coordinator', 'Extension Coordinator', 'COUNCIL Research', 'Faculty Researcher', 'Faculty Extensionist', 'Researcher')
            AND approval_status = 'Pending'
        )
    )
);

DROP POLICY IF EXISTS activities_update_managers ON public.activities;
CREATE POLICY activities_update_managers ON public.activities FOR UPDATE TO authenticated
USING (
    public.app_current_role() IN ('OVPRE Admin', 'Super Admin', 'Research Director', 'Extension Director')
    OR (
        created_by = public.app_current_profile_id()
        AND approval_status <> 'Approved'
        AND public.app_current_role() IN ('Research Coordinator', 'Extension Coordinator', 'COUNCIL Research', 'Faculty Researcher', 'Faculty Extensionist', 'Researcher')
    )
)
WITH CHECK (
    public.app_current_role() IN ('OVPRE Admin', 'Super Admin', 'Research Director', 'Extension Director')
    OR (
        created_by = public.app_current_profile_id()
        AND approval_status = 'Pending'
        AND public.app_current_role() IN ('Research Coordinator', 'Extension Coordinator', 'COUNCIL Research', 'Faculty Researcher', 'Faculty Extensionist', 'Researcher')
    )
);

COMMIT;

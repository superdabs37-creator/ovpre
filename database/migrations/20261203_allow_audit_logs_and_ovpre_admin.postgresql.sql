-- Allow both Super Admin and OVPRE Admin to read audit_logs, and allow authenticated portal users
-- to record audit trail entries reliably.

BEGIN;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_logs_select_admin ON public.audit_logs;
CREATE POLICY audit_logs_select_admin ON public.audit_logs FOR SELECT TO authenticated
USING (public.app_current_role() IN ('Super Admin', 'OVPRE Admin'));

DROP POLICY IF EXISTS audit_logs_insert_self ON public.audit_logs;
CREATE POLICY audit_logs_insert_self ON public.audit_logs FOR INSERT TO authenticated
WITH CHECK (user_id = public.app_current_profile_id() OR user_id IS NULL);

COMMIT;

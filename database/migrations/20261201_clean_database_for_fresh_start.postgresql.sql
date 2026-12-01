-- Fresh Start Cleanup Script for Supabase (keeps departments, categories, and Super Admin login)
-- Run this in Supabase Dashboard -> SQL Editor
BEGIN;

-- 1. Clear all transactional / submitted records & logs
TRUNCATE TABLE
    public.review_logs,
    public.audit_logs,
    public.login_history,
    public.notifications,
    public.document_versions,
    public.archived_documents,
    public.accomplishment_reports,
    public.documents,
    public.research_projects,
    public.extension_projects,
    public.activities,
    public.announcements
RESTART IDENTITY CASCADE;

-- 2. Note: Supabase blocks direct SQL deletion on storage.objects.
--    To clear uploaded files, go to Supabase Dashboard -> Storage -> irecord-records -> Empty bucket.

-- 3. Remove all created user accounts EXCEPT Super Admin (superdabs37@gmail.com)
DELETE FROM public.users
WHERE LOWER(email) <> LOWER('superdabs37@gmail.com');

DELETE FROM auth.users
WHERE LOWER(email) <> LOWER('superdabs37@gmail.com');

COMMIT;

-- Migration: Support all Target Audiences & Priorities and seed demo announcements covering every option
-- Pure SQL (direct literals, no DO $$ blocks) for 100% compatibility with Supabase SQL Editor

BEGIN;

-- 1. Allow all Target Audience values directly without enum errors
ALTER TABLE public.announcements
    ALTER COLUMN audience DROP DEFAULT,
    ALTER COLUMN audience TYPE VARCHAR(100) USING audience::text,
    ALTER COLUMN audience SET DEFAULT 'All';

-- 2. Ensure priority, expiry_date & archived_at columns exist
ALTER TABLE public.announcements
    ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'Normal',
    ADD COLUMN IF NOT EXISTS expiry_date VARCHAR(80) NULL,
    ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ NULL;

-- 3. Seed 9 Published announcements covering ALL 9 Target Audiences and ALL 4 Priority levels
--    Plus 1 Archived announcement for the Archived tab

-- 3.1 Audience: All | Priority: Urgent (Within 1 Hour)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Urgent System Maintenance & Submission Cut-Off Notice',
    'All I-Record users are advised of a scheduled portal synchronization window today. Please save and finalize any pending research or extension uploads within the hour to avoid interruption.',
    'All',
    'Urgent',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Urgent System Maintenance & Submission Cut-Off Notice'
);

-- 3.2 Audience: All Faculty | Priority: High (Within This Day)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Call for FY 2026 Institutional Research & Extension Seed Grants',
    'The Office of the Vice President for Research and Extension invites all full-time faculty members to submit initial research and community extension concept papers before 11:59 PM today.',
    'All Faculty',
    'High',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Call for FY 2026 Institutional Research & Extension Seed Grants'
);

-- 3.3 Audience: COUNCIL | Priority: High (Within This Day)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'COUNCIL Research Deliberation & Endorsement Docket Review',
    'COUNCIL Research reviewers are requested to complete technical endorsement evaluations for endorsed college proposals in the queue within the day ahead of the Director review.',
    'COUNCIL',
    'High',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'COUNCIL Research Deliberation & Endorsement Docket Review'
);

-- 3.4 Audience: Research Director | Priority: Medium (3 Days)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Director Endorsement Queue: Q4 Institutional Research Proposals',
    'The Research Director is kindly requested to review and act on COUNCIL-endorsed research proposals awaiting Director-level approval within the next 3 days.',
    'Research Director',
    'Medium',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '1 day'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Director Endorsement Queue: Q4 Institutional Research Proposals'
);

-- 3.5 Audience: Extension Director | Priority: Medium (3 Days)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Extension Director Review: Barangay Partnership & MOA Approvals',
    'Newly endorsed community extension proposals and barangay MOA drafts are now queued for Extension Director evaluation and clearance within 3 days.',
    'Extension Director',
    'Medium',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '1 day'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Extension Director Review: Barangay Partnership & MOA Approvals'
);

-- 3.6 Audience: Research Coordinators (RIUH/COORDINATOR Research) | Priority: Urgent (Within 1 Hour)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'RIUH/COORDINATOR Research: Immediate Screening of New Submissions',
    'College RIUH/COORDINATOR Research focal persons are requested to screen newly submitted faculty proposals for completeness and ethics compliance within the hour.',
    'Research Coordinators',
    'Urgent',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'RIUH/COORDINATOR Research: Immediate Screening of New Submissions'
);

-- 3.7 Audience: Extension Coordinators | Priority: Normal (7 Days)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Quarterly Extension Accomplishment & Beneficiary Verification Guidelines',
    'All Extension Coordinators are reminded to consolidate college community outreach attendance logs and impact metrics for the quarterly OVPRE monitoring report within 7 days.',
    'Extension Coordinators',
    'Normal',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '2 days'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Quarterly Extension Accomplishment & Beneficiary Verification Guidelines'
);

-- 3.8 Audience: Faculty Researchers | Priority: Normal (7 Days)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Updated OVPRE Research Proposal Formatting & Publication Guidelines',
    'Faculty Researchers preparing new manuscripts or institutional research proposals should adopt the revised OVPRE Form 1A template and ethics checklist available in the repository.',
    'Faculty Researchers',
    'Normal',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '3 days'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Updated OVPRE Research Proposal Formatting & Publication Guidelines'
);

-- 3.9 Audience: Faculty Extensionists | Priority: Medium (3 Days)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, created_at)
SELECT
    'Community Extension Field Documentation & Terminal Report Reminder',
    'Faculty Extensionists leading active barangay projects are advised to upload signed activity photos, terminal accomplishment reports, and partner feedback forms within 3 days.',
    'Faculty Extensionists',
    'Medium',
    NULL,
    'Published',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '2 days'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Community Extension Field Documentation & Terminal Report Reminder'
);

-- 3.10 Archived sample announcement (Audience: All | Priority: Normal)
INSERT INTO public.announcements (title, content, audience, priority, expiry_date, status, posted_by, archived_at, created_at)
SELECT
    'FY 2025 Annual Research & Extension Year-End Inventory (Archived)',
    'Archived circular from the previous fiscal year covering year-end clearance and terminal report submission schedules across all academic colleges.',
    'All',
    'Normal',
    NULL,
    'Archived',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    ),
    NOW() - INTERVAL '30 days',
    NOW() - INTERVAL '45 days'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'FY 2025 Annual Research & Extension Year-End Inventory (Archived)'
);

COMMIT;

SELECT id, title, audience, priority, status, created_at
FROM public.announcements
ORDER BY id DESC;

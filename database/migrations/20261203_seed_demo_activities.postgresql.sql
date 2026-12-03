-- Migration: Seed realistic upcoming demo activities (Approved & Pending) across Research & Extension types
-- Pure SQL (direct literals, no DO $$ blocks or UNION ALL on enums) for Supabase SQL Editor

BEGIN;

-- 1. Workshop (Approved)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'Research Grant Proposal & Ethics Writing Workshop',
    'Workshop',
    (CURRENT_DATE + INTERVAL '2 days')::date,
    (CURRENT_DATE + INTERVAL '2 days')::date,
    'OVPRE Audio-Visual Room (AVR)',
    'Hands-on faculty capacity-building workshop covering proposal formatting, RIUH screening rubrics, and ethics compliance.',
    'Approved',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'Research Grant Proposal & Ethics Writing Workshop'
);

-- 2. Seminar (Approved)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'OVPRE Institutional Research & Ethics Compliance Seminar',
    'Seminar',
    (CURRENT_DATE + INTERVAL '5 days')::date,
    (CURRENT_DATE + INTERVAL '5 days')::date,
    'PLSP Main Auditorium',
    'Orientation on FY 2026 Research and Extension guidelines, IP protection, and publication incentives.',
    'Approved',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Research Director' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'OVPRE Institutional Research & Ethics Compliance Seminar'
);

-- 3. Project Defense (Approved, multi-day)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'CCST & COE Research Proposal Colloquium & Defense',
    'Project Defense',
    (CURRENT_DATE + INTERVAL '10 days')::date,
    (CURRENT_DATE + INTERVAL '11 days')::date,
    'Engineering & CS Innovation Hall',
    'Proposal presentation and technical panel evaluation before RIUH/COORDINATOR and COUNCIL reviewers.',
    'Approved',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Research Coordinator' AND department_id = 1 AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'CCST & COE Research Proposal Colloquium & Defense'
);

-- 4. Community Outreach (Approved)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'Barangay San Lucas Community Health & Livelihood Caravan',
    'Community Outreach',
    (CURRENT_DATE + INTERVAL '14 days')::date,
    (CURRENT_DATE + INTERVAL '14 days')::date,
    'Barangay San Lucas Covered Court',
    'Inter-college extension mission delivering maternal wellness checks, digital literacy training, and MSME bookkeeping clinics.',
    'Approved',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Extension Director' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'Barangay San Lucas Community Health & Livelihood Caravan'
);

-- 5. Pending Seminar (for demonstrating activity approval workflow)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'College of Accountancy Tax & Financial Literacy Seminar',
    'Seminar',
    (CURRENT_DATE + INTERVAL '18 days')::date,
    (CURRENT_DATE + INTERVAL '18 days')::date,
    'COA Function Hall',
    'Requested extension seminar for San Pablo City barangay treasurers and micro-enterprise owners (awaiting admin approval).',
    'Pending',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Faculty Extensionist' AND department_id = 9 AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'College of Accountancy Tax & Financial Literacy Seminar'
);

-- 6. Training (Approved)
INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'RIUH/COORDINATOR & COUNCIL Digital Evaluation Training',
    'Training',
    (CURRENT_DATE + INTERVAL '21 days')::date,
    (CURRENT_DATE + INTERVAL '21 days')::date,
    'OVPRE Conference Room',
    'System walkthrough and calibration session for RIUH/COORDINATOR and COUNCIL reviewers on I-Record endorsement workflows.',
    'Approved',
    COALESCE(
        (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1),
        (SELECT id FROM public.users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1)
    )
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'RIUH/COORDINATOR & COUNCIL Digital Evaluation Training'
);

COMMIT;

SELECT id, title, activity_type, date, date_to, venue, approval_status
FROM public.activities
ORDER BY date ASC;

-- Migration: Seed missing demo accounts per college + institutional directors + example proposals/files per college
-- Pure SQL (no DO $$ blocks) for 100% compatibility with Supabase SQL Editor
-- Default password for all newly created demo accounts: DemoPass123!

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO public.departments (id, department_name)
VALUES
    (1, 'College of Computer Studies and Technology'),
    (2, 'College of Engineering'),
    (3, 'College of Nursing and Allied Health Sciences'),
    (4, 'College of Arts and Sciences'),
    (5, 'College of Business Administration'),
    (6, 'College of Human Kinetics'),
    (7, 'College of Teacher Education'),
    (8, 'College of Tourism and Hospitality Management'),
    (9, 'College of Accountancy')
ON CONFLICT (id) DO NOTHING;

-- 1. Insert missing accounts into auth.users
WITH desired_accounts AS (
    SELECT NULL::INT AS dept_id, 'Research Director'::TEXT AS role_name, 'research_dir'::TEXT AS uname, 'rdirector@plsp.edu.ph'::TEXT AS email, 'Dr. Aris Ramos (Research Director)'::TEXT AS fullname
    UNION ALL
    SELECT NULL::INT, 'Extension Director', 'extension_dir', 'edirector@plsp.edu.ph', 'Dr. Maricel Gomez (Extension Director)'
    UNION ALL
    SELECT d.dept_id, r.role_name, r.prefix || d.code_lower, REPLACE(r.prefix, '_', '.') || d.code_lower || '@plsp.edu.ph', d.code_upper || ' ' || r.label
    FROM (VALUES
        (1, 'ccst', 'CCST'), (2, 'coe', 'COE'), (3, 'conahs', 'CONAHS'),
        (4, 'cas', 'CAS'), (5, 'cba', 'CBA'), (6, 'chk', 'CHK'),
        (7, 'cte', 'CTE'), (8, 'cthm', 'CTHM'), (9, 'coa', 'COA')
    ) AS d(dept_id, code_lower, code_upper)
    CROSS JOIN (VALUES
        ('Faculty Researcher',    'fr_', 'Faculty Researcher'),
        ('Faculty Extensionist',  'fe_', 'Faculty Extensionist'),
        ('Research Coordinator',  'rc_', 'RIUH/COORDINATOR Research'),
        ('Extension Coordinator', 'ec_', 'RIUH/COORDINATOR Extension'),
        ('COUNCIL Research',      'cr_', 'COUNCIL Research'),
        ('COUNCIL Extension',     'ce_', 'COUNCIL Extension')
    ) AS r(role_name, prefix, label)
)
INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, is_sso_user, created_at, updated_at
)
SELECT
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    da.email,
    crypt('DemoPass123!', gen_salt('bf')),
    NOW(), '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('fullname', da.fullname, 'username', da.uname, 'role', da.role_name, 'department_id', da.dept_id),
    FALSE,
    NOW(),
    NOW()
FROM desired_accounts da
WHERE NOT EXISTS (
    SELECT 1 FROM auth.users a WHERE LOWER(a.email) = LOWER(da.email)
)
AND NOT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.department_id IS NOT DISTINCT FROM da.dept_id
      AND u.role = da.role_name
      AND u.status = 'Active'
      AND u.deleted_at IS NULL
);

-- 2. Insert matching auth.identities rows
WITH desired_emails AS (
    SELECT 'rdirector@plsp.edu.ph'::TEXT AS email
    UNION ALL SELECT 'edirector@plsp.edu.ph'
    UNION ALL
    SELECT REPLACE(r.prefix, '_', '.') || d.code_lower || '@plsp.edu.ph'
    FROM (VALUES ('ccst'),('coe'),('conahs'),('cas'),('cba'),('chk'),('cte'),('cthm'),('coa')) AS d(code_lower)
    CROSS JOIN (VALUES ('fr_'),('fe_'),('rc_'),('ec_'),('cr_'),('ce_')) AS r(prefix)
)
INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
SELECT
    gen_random_uuid(),
    a.id,
    a.id::text,
    jsonb_build_object('sub', a.id::text, 'email', a.email, 'email_verified', TRUE, 'phone_verified', FALSE),
    'email',
    NOW(),
    NOW(),
    NOW()
FROM auth.users a
JOIN desired_emails de ON LOWER(a.email) = LOWER(de.email)
WHERE NOT EXISTS (
    SELECT 1 FROM auth.identities i WHERE i.user_id = a.id
);

-- 3. Insert missing profiles into public.users
WITH desired_accounts AS (
    SELECT NULL::INT AS dept_id, 'Research Director'::TEXT AS role_name, 'research_dir'::TEXT AS uname, 'rdirector@plsp.edu.ph'::TEXT AS email, 'Dr. Aris Ramos (Research Director)'::TEXT AS fullname
    UNION ALL
    SELECT NULL::INT, 'Extension Director', 'extension_dir', 'edirector@plsp.edu.ph', 'Dr. Maricel Gomez (Extension Director)'
    UNION ALL
    SELECT d.dept_id, r.role_name, r.prefix || d.code_lower, REPLACE(r.prefix, '_', '.') || d.code_lower || '@plsp.edu.ph', d.code_upper || ' ' || r.label
    FROM (VALUES
        (1, 'ccst', 'CCST'), (2, 'coe', 'COE'), (3, 'conahs', 'CONAHS'),
        (4, 'cas', 'CAS'), (5, 'cba', 'CBA'), (6, 'chk', 'CHK'),
        (7, 'cte', 'CTE'), (8, 'cthm', 'CTHM'), (9, 'coa', 'COA')
    ) AS d(dept_id, code_lower, code_upper)
    CROSS JOIN (VALUES
        ('Faculty Researcher',    'fr_', 'Faculty Researcher'),
        ('Faculty Extensionist',  'fe_', 'Faculty Extensionist'),
        ('Research Coordinator',  'rc_', 'RIUH/COORDINATOR Research'),
        ('Extension Coordinator', 'ec_', 'RIUH/COORDINATOR Extension'),
        ('COUNCIL Research',      'cr_', 'COUNCIL Research'),
        ('COUNCIL Extension',     'ce_', 'COUNCIL Extension')
    ) AS r(role_name, prefix, label)
)
INSERT INTO public.users (auth_user_id, fullname, username, email, role, department_id, status)
SELECT
    a.id,
    da.fullname,
    da.uname,
    da.email,
    da.role_name,
    da.dept_id,
    'Active'
FROM desired_accounts da
JOIN auth.users a ON LOWER(a.email) = LOWER(da.email)
WHERE NOT EXISTS (
    SELECT 1 FROM public.users u
    WHERE LOWER(u.username) = LOWER(da.uname)
       OR LOWER(u.email) = LOWER(da.email)
       OR (u.department_id IS NOT DISTINCT FROM da.dept_id AND u.role = da.role_name AND u.status = 'Active' AND u.deleted_at IS NULL)
);

-- 4. Seed demo documents for example proposals per college
WITH colleges AS (
    SELECT * FROM (VALUES
        (1, 'ccst', 'CCST'), (2, 'coe', 'COE'), (3, 'conahs', 'CONAHS'),
        (4, 'cas', 'CAS'), (5, 'cba', 'CBA'), (6, 'chk', 'CHK'),
        (7, 'cte', 'CTE'), (8, 'cthm', 'CTHM'), (9, 'coa', 'COA')
    ) AS c(dept_id, code_lower, code_upper)
),
sample_docs AS (
    SELECT
        c.dept_id,
        c.code_upper || ' Smart Academic Analytics & Innovation Study' AS title,
        'Example research proposal submitted by ' || c.code_upper || ' Faculty Researcher for RIUH/COORDINATOR screening.' AS description,
        c.code_upper || ' Faculty Researcher' AS author,
        'research/' || c.code_lower || '_research_proposal_stage1.pdf' AS filename,
        c.code_lower || '_research_proposal_stage1.pdf' AS original_filename,
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role IN ('Faculty Researcher','Researcher') AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1) AS uploader_id,
        'Pending' AS doc_status
    FROM colleges c
    UNION ALL
    SELECT
        c.dept_id,
        c.code_upper || ' Curriculum Enhancement & Quality Assessment',
        'Example proposal submitted by ' || c.code_upper || ' RIUH/COORDINATOR Research for COUNCIL review.',
        c.code_upper || ' RIUH/COORDINATOR Research',
        'research/' || c.code_lower || '_coordinator_proposal_stage2.pdf',
        c.code_lower || '_coordinator_proposal_stage2.pdf',
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role = 'Research Coordinator' AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
        'Under Review'
    FROM colleges c
    UNION ALL
    SELECT
        c.dept_id,
        c.code_upper || ' Institutional Impact Evaluation Study',
        'Endorsed by ' || c.code_upper || ' COUNCIL Research for Research Director Final Approval.',
        c.code_upper || ' Faculty Researcher',
        'research/' || c.code_lower || '_council_endorsed_stage3.pdf',
        c.code_lower || '_council_endorsed_stage3.pdf',
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role IN ('Faculty Researcher','Researcher') AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
        'Under Review'
    FROM colleges c
    UNION ALL
    SELECT
        c.dept_id,
        c.code_upper || ' Community Outreach & Capacity Building Program',
        'Extension project proposal for ' || c.code_upper || ' community partner.',
        c.code_upper || ' Faculty Extensionist',
        'extension/' || c.code_lower || '_extension_proposal.pdf',
        c.code_lower || '_extension_proposal.pdf',
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role = 'Faculty Extensionist' AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
        CASE WHEN c.dept_id % 4 = 0 THEN 'Approved' ELSE 'Pending' END
    FROM colleges c
)
INSERT INTO public.documents (title, description, author, department_id, filename, original_filename, uploaded_by, status, submission_date)
SELECT
    sd.title, sd.description, sd.author, sd.dept_id, sd.filename, sd.original_filename, sd.uploader_id, sd.doc_status, CURRENT_DATE
FROM sample_docs sd
WHERE sd.uploader_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.documents d WHERE d.title = sd.title);

-- 5. Seed example Research Proposals per college (across Stage 1, Stage 2, and Stage 3)
WITH colleges AS (
    SELECT * FROM (VALUES
        (1, 'CCST'), (2, 'COE'), (3, 'CONAHS'),
        (4, 'CAS'), (5, 'CBA'), (6, 'CHK'),
        (7, 'CTE'), (8, 'CTHM'), (9, 'COA')
    ) AS c(dept_id, code_upper)
),
sample_research AS (
    SELECT
        c.code_upper || ' Smart Academic Analytics & Innovation Study' AS title,
        c.code_upper || ' Faculty Researcher' AS researchers,
        'Applied research initiative exploring innovative practices and data-driven improvements within ' || c.code_upper || '.' AS abstract,
        'Institutional Research Grant' AS funding_source,
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role IN ('Faculty Researcher','Researcher') AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1) AS submitter_id,
        'Pending Coordinator Review' AS status,
        'Stage 1: Coordinator Screening' AS workflow_stage,
        45000::NUMERIC AS grant_amount
    FROM colleges c
    UNION ALL
    SELECT
        c.code_upper || ' Curriculum Enhancement & Quality Assessment',
        c.code_upper || ' RIUH/COORDINATOR Research',
        'College-level research study prepared by ' || c.code_upper || ' RIUH/COORDINATOR for COUNCIL verification.',
        'OVPRE Priority Fund',
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role = 'Research Coordinator' AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
        'Pending Council Review',
        'Stage 2: Council Review',
        60000::NUMERIC
    FROM colleges c
    UNION ALL
    SELECT
        c.code_upper || ' Institutional Impact Evaluation Study',
        c.code_upper || ' Faculty Researcher',
        'Evaluative research endorsed by ' || c.code_upper || ' COUNCIL Research awaiting Research Director final approval.',
        'Institutional Research Grant',
        (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role IN ('Faculty Researcher','Researcher') AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
        'Pending Director Review',
        'Stage 3: Director Evaluation',
        75000::NUMERIC
    FROM colleges c
)
INSERT INTO public.research_projects (title, researchers, abstract, funding_source, document_id, submitted_by, status, workflow_stage, grant_amount)
SELECT
    sr.title,
    sr.researchers,
    sr.abstract,
    sr.funding_source,
    (SELECT d.id FROM public.documents d WHERE d.title = sr.title ORDER BY d.id DESC LIMIT 1),
    sr.submitter_id,
    sr.status,
    sr.workflow_stage,
    sr.grant_amount
FROM sample_research sr
WHERE sr.submitter_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.research_projects rp WHERE rp.title = sr.title);

-- 6. Seed example Extension Projects per college (across Stage 1, Stage 2, Stage 3, and Approved)
WITH colleges AS (
    SELECT * FROM (VALUES
        (1, 'CCST'), (2, 'COE'), (3, 'CONAHS'),
        (4, 'CAS'), (5, 'CBA'), (6, 'CHK'),
        (7, 'CTE'), (8, 'CTHM'), (9, 'COA')
    ) AS c(dept_id, code_upper)
)
INSERT INTO public.extension_projects (project_title, coordinator, community_partner, budget, start_date, end_date, progress_status, document_id, submitted_by, status, workflow_stage)
SELECT
    c.code_upper || ' Community Outreach & Capacity Building Program',
    c.code_upper || ' Faculty Extensionist',
    'San Pablo City Barangay Partner (' || c.code_upper || ')',
    35000,
    CURRENT_DATE,
    (CURRENT_DATE + INTERVAL '90 days')::date,
    CASE WHEN c.dept_id % 4 = 0 THEN 'Ongoing' ELSE 'Planning' END,
    (SELECT d.id FROM public.documents d WHERE d.title = c.code_upper || ' Community Outreach & Capacity Building Program' ORDER BY d.id DESC LIMIT 1),
    (SELECT u.id FROM public.users u WHERE u.department_id = c.dept_id AND u.role = 'Faculty Extensionist' AND u.status = 'Active' AND u.deleted_at IS NULL ORDER BY u.id ASC LIMIT 1),
    CASE
        WHEN c.dept_id % 4 = 1 THEN 'Pending Coordinator Review'
        WHEN c.dept_id % 4 = 2 THEN 'Pending Council Review'
        WHEN c.dept_id % 4 = 3 THEN 'Pending Director Review'
        ELSE 'Approved'
    END,
    CASE
        WHEN c.dept_id % 4 = 1 THEN 'Stage 1: Coordinator Screening'
        WHEN c.dept_id % 4 = 2 THEN 'Stage 2: Council Review'
        WHEN c.dept_id % 4 = 3 THEN 'Stage 3: Director Evaluation'
        ELSE 'Completed'
    END
FROM colleges c
WHERE EXISTS (
    SELECT 1 FROM public.users u WHERE u.department_id = c.dept_id AND u.role = 'Faculty Extensionist' AND u.status = 'Active' AND u.deleted_at IS NULL
)
AND NOT EXISTS (
    SELECT 1 FROM public.extension_projects ep WHERE ep.project_title = c.code_upper || ' Community Outreach & Capacity Building Program'
);

-- 7. Seed 1 Published Announcement & 1 Upcoming Activity
INSERT INTO public.announcements (title, content, audience, status)
SELECT
    'Call for Research & Extension Proposals FY 2026',
    'All colleges may now submit research and extension proposals through I-Record following the RIUH/COORDINATOR -> COUNCIL -> Director workflow.',
    'All',
    'Published'
WHERE NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Call for Research & Extension Proposals FY 2026'
);

INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
SELECT
    'University-Wide Research & Extension Colloquium 2026',
    'Colloquium',
    (CURRENT_DATE + INTERVAL '7 days')::date,
    (CURRENT_DATE + INTERVAL '8 days')::date,
    'PLSP Main Auditorium',
    'Annual presentation and evaluation of college research and community extension initiatives.',
    'Approved',
    (SELECT id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM public.activities WHERE title = 'University-Wide Research & Extension Colloquium 2026'
);

COMMIT;

-- Verification query: list all active accounts per college
SELECT
    COALESCE(d.department_name, 'Institutional (OVPRE)') AS college,
    u.role,
    u.username,
    u.email,
    u.status
FROM public.users u
LEFT JOIN public.departments d ON d.id = u.department_id
WHERE u.deleted_at IS NULL
ORDER BY COALESCE(u.department_id, 0), u.role, u.id;

-- Migration: Seed missing demo accounts per college + institutional directors + example proposals/files per college
-- Default demo password for all newly created accounts: DemoPass123!
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Ensure all 9 colleges exist in public.departments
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

DO $$
DECLARE
    v_pw_hash TEXT := crypt('DemoPass123!', gen_salt('bf'));
    v_auth_id UUID;
    v_prof_id BIGINT;
    v_doc_id BIGINT;
    v_fr_id BIGINT;
    v_rc_id BIGINT;
    v_fe_id BIGINT;
    v_ec_id BIGINT;
    v_dept RECORD;
    v_role_rec RECORD;
    v_uname TEXT;
    v_email TEXT;
    v_fullname TEXT;
BEGIN
    -- 1. Ensure 2 Institutional Directors exist (Research Director & Extension Director)
    FOR v_role_rec IN
        SELECT * FROM (VALUES
            ('Research Director', 'research_dir', 'rdirector@plsp.edu.ph', 'Dr. Aris Ramos (Research Director)'),
            ('Extension Director', 'extension_dir', 'edirector@plsp.edu.ph', 'Dr. Maricel Gomez (Extension Director)')
        ) AS t(role_name, uname, email, fullname)
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.role = v_role_rec.role_name AND u.status = 'Active' AND u.deleted_at IS NULL
        ) THEN
            SELECT id INTO v_auth_id FROM auth.users WHERE LOWER(email) = LOWER(v_role_rec.email) LIMIT 1;
            IF v_auth_id IS NULL THEN
                v_auth_id := gen_random_uuid();
                INSERT INTO auth.users (
                    instance_id, id, aud, role, email, encrypted_password,
                    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
                    raw_app_meta_data, raw_user_meta_data, is_sso_user, created_at, updated_at
                ) VALUES (
                    '00000000-0000-0000-0000-000000000000', v_auth_id, 'authenticated', 'authenticated',
                    v_role_rec.email, v_pw_hash, NOW(), '', '', '', '',
                    '{"provider":"email","providers":["email"]}'::jsonb,
                    jsonb_build_object('fullname', v_role_rec.fullname, 'username', v_role_rec.uname, 'role', v_role_rec.role_name),
                    FALSE, NOW(), NOW()
                );
                INSERT INTO auth.identities (
                    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
                ) VALUES (
                    gen_random_uuid(), v_auth_id, v_auth_id::text,
                    jsonb_build_object('sub', v_auth_id::text, 'email', v_role_rec.email, 'email_verified', TRUE, 'phone_verified', FALSE),
                    'email', NOW(), NOW(), NOW()
                );
            END IF;

            INSERT INTO public.users (auth_user_id, fullname, username, email, role, department_id, status)
            VALUES (v_auth_id, v_role_rec.fullname, v_role_rec.uname, v_role_rec.email, v_role_rec.role_name, NULL, 'Active')
            ON CONFLICT (username) DO NOTHING;
        END IF;
    END LOOP;

    -- 2. Ensure all 6 roles exist per college (CCST, COE, CONAHS, CAS, CBA, CHK, CTE, CTHM, COA)
    FOR v_dept IN
        SELECT * FROM (VALUES
            (1, 'ccst', 'CCST'),
            (2, 'coe', 'COE'),
            (3, 'conahs', 'CONAHS'),
            (4, 'cas', 'CAS'),
            (5, 'cba', 'CBA'),
            (6, 'chk', 'CHK'),
            (7, 'cte', 'CTE'),
            (8, 'cthm', 'CTHM'),
            (9, 'coa', 'COA')
        ) AS d(dept_id, code_lower, code_upper)
    LOOP
        FOR v_role_rec IN
            SELECT * FROM (VALUES
                ('Faculty Researcher',   'fr_', 'Faculty Researcher'),
                ('Faculty Extensionist', 'fe_', 'Faculty Extensionist'),
                ('Research Coordinator', 'rc_', 'RIUH/COORDINATOR Research'),
                ('Extension Coordinator','ec_', 'RIUH/COORDINATOR Extension'),
                ('COUNCIL Research',     'cr_', 'COUNCIL Research'),
                ('COUNCIL Extension',    'ce_', 'COUNCIL Extension')
            ) AS r(role_name, prefix, label)
        LOOP
            v_uname := v_role_rec.prefix || v_dept.code_lower;
            v_email := REPLACE(v_role_rec.prefix, '_', '.') || v_dept.code_lower || '@plsp.edu.ph';
            v_fullname := v_dept.code_upper || ' ' || v_role_rec.label;

            IF NOT EXISTS (
                SELECT 1 FROM public.users u
                WHERE u.department_id = v_dept.dept_id
                  AND u.role = v_role_rec.role_name
                  AND u.status = 'Active'
                  AND u.deleted_at IS NULL
            ) AND NOT EXISTS (
                SELECT 1 FROM public.users u2 WHERE LOWER(u2.username) = LOWER(v_uname) OR LOWER(u2.email) = LOWER(v_email)
            ) THEN
                SELECT id INTO v_auth_id FROM auth.users WHERE LOWER(email) = LOWER(v_email) LIMIT 1;
                IF v_auth_id IS NULL THEN
                    v_auth_id := gen_random_uuid();
                    INSERT INTO auth.users (
                        instance_id, id, aud, role, email, encrypted_password,
                        email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
                        raw_app_meta_data, raw_user_meta_data, is_sso_user, created_at, updated_at
                    ) VALUES (
                        '00000000-0000-0000-0000-000000000000', v_auth_id, 'authenticated', 'authenticated',
                        v_email, v_pw_hash, NOW(), '', '', '', '',
                        '{"provider":"email","providers":["email"]}'::jsonb,
                        jsonb_build_object('fullname', v_fullname, 'username', v_uname, 'role', v_role_rec.role_name, 'department_id', v_dept.dept_id),
                        FALSE, NOW(), NOW()
                    );
                    INSERT INTO auth.identities (
                        id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
                    ) VALUES (
                        gen_random_uuid(), v_auth_id, v_auth_id::text,
                        jsonb_build_object('sub', v_auth_id::text, 'email', v_email, 'email_verified', TRUE, 'phone_verified', FALSE),
                        'email', NOW(), NOW(), NOW()
                    );
                END IF;

                INSERT INTO public.users (auth_user_id, fullname, username, email, role, department_id, status)
                VALUES (v_auth_id, v_fullname, v_uname, v_email, v_role_rec.role_name, v_dept.dept_id, 'Active')
                ON CONFLICT (username) DO NOTHING;
            END IF;
        END LOOP;

        -- Lookup submitter IDs for this college's demo proposals
        SELECT id INTO v_fr_id FROM public.users WHERE department_id = v_dept.dept_id AND role IN ('Faculty Researcher', 'Researcher') AND status = 'Active' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1;
        SELECT id INTO v_rc_id FROM public.users WHERE department_id = v_dept.dept_id AND role = 'Research Coordinator' AND status = 'Active' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1;
        SELECT id INTO v_fe_id FROM public.users WHERE department_id = v_dept.dept_id AND role = 'Faculty Extensionist' AND status = 'Active' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1;
        SELECT id INTO v_ec_id FROM public.users WHERE department_id = v_dept.dept_id AND role = 'Extension Coordinator' AND status = 'Active' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1;

        -- 3. Seed Example Research Proposal #1 (Stage 1: Pending Coordinator Review from Faculty)
        IF v_fr_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.research_projects WHERE title = v_dept.code_upper || ' Smart Academic Analytics & Innovation Study'
        ) THEN
            INSERT INTO public.documents (title, description, author, department_id, filename, original_filename, uploaded_by, status, submission_date)
            VALUES (
                v_dept.code_upper || ' Smart Academic Analytics & Innovation Study',
                'Example research proposal submitted by ' || v_dept.code_upper || ' Faculty Researcher for RIUH/COORDINATOR screening.',
                v_dept.code_upper || ' Faculty Researcher',
                v_dept.dept_id,
                'research/' || v_dept.code_lower || '_research_proposal_stage1.pdf',
                v_dept.code_lower || '_research_proposal_stage1.pdf',
                v_fr_id, 'Pending', CURRENT_DATE
            ) RETURNING id INTO v_doc_id;

            INSERT INTO public.research_projects (title, researchers, abstract, funding_source, document_id, submitted_by, status, workflow_stage, grant_amount)
            VALUES (
                v_dept.code_upper || ' Smart Academic Analytics & Innovation Study',
                v_dept.code_upper || ' Faculty Researcher',
                'Applied research initiative exploring innovative practices and data-driven improvements within ' || v_dept.code_upper || '.',
                'Institutional Research Grant',
                v_doc_id, v_fr_id, 'Pending Coordinator Review', 'Stage 1: Coordinator Screening', 45000
            );
        END IF;

        -- 4. Seed Example Research Proposal #2 (Stage 2: Pending Council Review from RIUH/COORDINATOR)
        IF v_rc_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.research_projects WHERE title = v_dept.code_upper || ' Curriculum Enhancement & Quality Assessment'
        ) THEN
            INSERT INTO public.documents (title, description, author, department_id, filename, original_filename, uploaded_by, status, submission_date)
            VALUES (
                v_dept.code_upper || ' Curriculum Enhancement & Quality Assessment',
                'Example proposal submitted by ' || v_dept.code_upper || ' RIUH/COORDINATOR Research for COUNCIL review.',
                v_dept.code_upper || ' RIUH/COORDINATOR Research',
                v_dept.dept_id,
                'research/' || v_dept.code_lower || '_coordinator_proposal_stage2.pdf',
                v_dept.code_lower || '_coordinator_proposal_stage2.pdf',
                v_rc_id, 'Under Review', CURRENT_DATE
            ) RETURNING id INTO v_doc_id;

            INSERT INTO public.research_projects (title, researchers, abstract, funding_source, document_id, submitted_by, status, workflow_stage, grant_amount)
            VALUES (
                v_dept.code_upper || ' Curriculum Enhancement & Quality Assessment',
                v_dept.code_upper || ' RIUH/COORDINATOR Research',
                'College-level research study prepared by ' || v_dept.code_upper || ' RIUH/COORDINATOR for COUNCIL verification.',
                'OVPRE Priority Fund',
                v_doc_id, v_rc_id, 'Pending Council Review', 'Stage 2: Council Review', 60000
            );
        END IF;

        -- 5. Seed Example Research Proposal #3 (Stage 3: Pending Director Review for Research Director)
        IF v_fr_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.research_projects WHERE title = v_dept.code_upper || ' Institutional Impact Evaluation Study'
        ) THEN
            INSERT INTO public.documents (title, description, author, department_id, filename, original_filename, uploaded_by, status, submission_date)
            VALUES (
                v_dept.code_upper || ' Institutional Impact Evaluation Study',
                'Endorsed by ' || v_dept.code_upper || ' COUNCIL Research for Research Director Final Approval.',
                v_dept.code_upper || ' Faculty Researcher',
                v_dept.dept_id,
                'research/' || v_dept.code_lower || '_council_endorsed_stage3.pdf',
                v_dept.code_lower || '_council_endorsed_stage3.pdf',
                v_fr_id, 'Under Review', CURRENT_DATE
            ) RETURNING id INTO v_doc_id;

            INSERT INTO public.research_projects (title, researchers, abstract, funding_source, document_id, submitted_by, status, workflow_stage, grant_amount)
            VALUES (
                v_dept.code_upper || ' Institutional Impact Evaluation Study',
                v_dept.code_upper || ' Faculty Researcher',
                'Evaluative research endorsed by ' || v_dept.code_upper || ' COUNCIL Research awaiting Research Director final approval.',
                'Institutional Research Grant',
                v_doc_id, v_fr_id, 'Pending Director Review', 'Stage 3: Director Evaluation', 75000
            );
        END IF;

        -- 6. Seed Example Extension Project (Alternating stages across colleges)
        IF v_fe_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.extension_projects WHERE project_title = v_dept.code_upper || ' Community Outreach & Capacity Building Program'
        ) THEN
            INSERT INTO public.documents (title, description, author, department_id, filename, original_filename, uploaded_by, status, submission_date)
            VALUES (
                v_dept.code_upper || ' Community Outreach & Capacity Building Program',
                'Extension project proposal for ' || v_dept.code_upper || ' community partner.',
                v_dept.code_upper || ' Faculty Extensionist',
                v_dept.dept_id,
                'extension/' || v_dept.code_lower || '_extension_proposal.pdf',
                v_dept.code_lower || '_extension_proposal.pdf',
                v_fe_id,
                CASE WHEN v_dept.dept_id % 3 = 0 THEN 'Approved' ELSE 'Pending' END,
                CURRENT_DATE
            ) RETURNING id INTO v_doc_id;

            INSERT INTO public.extension_projects (project_title, coordinator, community_partner, budget, start_date, end_date, progress_status, document_id, submitted_by, status, workflow_stage)
            VALUES (
                v_dept.code_upper || ' Community Outreach & Capacity Building Program',
                v_dept.code_upper || ' Faculty Extensionist',
                'San Pablo City Barangay Partner (' || v_dept.code_upper || ')',
                35000,
                CURRENT_DATE,
                (CURRENT_DATE + INTERVAL '90 days')::date,
                CASE WHEN v_dept.dept_id % 3 = 0 THEN 'Ongoing' ELSE 'Planning' END,
                v_doc_id,
                v_fe_id,
                CASE
                    WHEN v_dept.dept_id % 4 = 1 THEN 'Pending Coordinator Review'
                    WHEN v_dept.dept_id % 4 = 2 THEN 'Pending Council Review'
                    WHEN v_dept.dept_id % 4 = 3 THEN 'Pending Director Review'
                    ELSE 'Approved'
                END,
                CASE
                    WHEN v_dept.dept_id % 4 = 1 THEN 'Stage 1: Coordinator Screening'
                    WHEN v_dept.dept_id % 4 = 2 THEN 'Stage 2: Council Review'
                    WHEN v_dept.dept_id % 4 = 3 THEN 'Stage 3: Director Evaluation'
                    ELSE 'Completed'
                END
            );
        END IF;
    END LOOP;

    -- 7. Seed 1 Published Announcement and 1 Upcoming Activity for live notification testing
    SELECT id INTO v_prof_id FROM public.users WHERE role = 'Super Admin' AND deleted_at IS NULL ORDER BY id ASC LIMIT 1;
    IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE title = 'Call for Research & Extension Proposals FY 2026') THEN
        INSERT INTO public.announcements (title, content, audience, status)
        VALUES (
            'Call for Research & Extension Proposals FY 2026',
            'All colleges may now submit research and extension proposals through I-Record following the RIUH/COORDINATOR -> COUNCIL -> Director workflow.',
            'All',
            'Published'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.activities WHERE title = 'University-Wide Research & Extension Colloquium 2026') THEN
        INSERT INTO public.activities (title, activity_type, date, date_to, venue, description, approval_status, created_by)
        VALUES (
            'University-Wide Research & Extension Colloquium 2026',
            'Colloquium',
            (CURRENT_DATE + INTERVAL '7 days')::date,
            (CURRENT_DATE + INTERVAL '8 days')::date,
            'PLSP Main Auditorium',
            'Annual presentation and evaluation of college research and community extension initiatives.',
            'Approved',
            v_prof_id
        );
    END IF;
END $$;

COMMIT;

-- Show all active accounts per college for verification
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

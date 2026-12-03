-- Migration: Create public 'irecord-records' Supabase Storage bucket, fix storage RLS policies,
-- and point seeded demo documents to real PDF files in uploads/records/.

BEGIN;

-- 1. Ensure 'irecord-records' storage bucket exists and is public for document preview/download
INSERT INTO storage.buckets (id, name, public)
VALUES ('irecord-records', 'irecord-records', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

-- 2. Storage RLS policies so all active portal roles can upload & view documents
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
            'Research Coordinator', 'Extension Coordinator', 'COUNCIL Research', 'COUNCIL Extension',
            'Faculty Researcher', 'Faculty Extensionist', 'Researcher'
        )
    )
);

DROP POLICY IF EXISTS record_files_update_owner ON storage.objects;
CREATE POLICY record_files_update_owner ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'irecord-records' AND (owner = auth.uid() OR owner_id = auth.uid()::text OR public.app_current_role() IN ('Super Admin', 'OVPRE Admin')))
WITH CHECK (bucket_id = 'irecord-records');

DROP POLICY IF EXISTS record_files_read_authorized ON storage.objects;
CREATE POLICY record_files_read_authorized ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'irecord-records');

DROP POLICY IF EXISTS record_files_delete_admin ON storage.objects;
CREATE POLICY record_files_delete_admin ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'irecord-records' AND (owner = auth.uid() OR owner_id = auth.uid()::text OR public.app_current_role() = 'Super Admin'));

-- 3. Update existing seeded demo document paths to valid hosted PDFs in uploads/records/
WITH pdf_map(doc_title, file_path, orig_name) AS (
    VALUES
    -- Stage 1 Research
    ('CCST Smart Academic Analytics & Innovation Study',    'uploads/records/sample-1-ai-driven-crop-disease-detection.pdf',           'sample-1-ai-driven-crop-disease-detection.pdf'),
    ('COE Smart Academic Analytics & Innovation Study',     'uploads/records/sample-2-solar-powered-automated-rainwater-harves.pdf',   'sample-2-solar-powered-automated-rainwater-harves.pdf'),
    ('CONAHS Smart Academic Analytics & Innovation Study',  'uploads/records/sample-3-pediatric-immunization-hesitancy-dynamic.pdf',   'sample-3-pediatric-immunization-hesitancy-dynamic.pdf'),
    ('CAS Smart Academic Analytics & Innovation Study',     'uploads/records/sample-4-preservation-of-san-pablo-indigenous-fol.pdf',   'sample-4-preservation-of-san-pablo-indigenous-fol.pdf'),
    ('CBA Smart Academic Analytics & Innovation Study',     'uploads/records/sample-5-micro-enterprise-e-commerce-adoption-and.pdf',   'sample-5-micro-enterprise-e-commerce-adoption-and.pdf'),
    ('CHK Smart Academic Analytics & Innovation Study',     'uploads/records/sample-6-high-intensity-tactical-conditioning-pro.pdf',   'sample-6-high-intensity-tactical-conditioning-pro.pdf'),
    ('CTE Smart Academic Analytics & Innovation Study',     'uploads/records/sample-7-adaptive-blended-learning-efficacy-in-se.pdf',   'sample-7-adaptive-blended-learning-efficacy-in-se.pdf'),
    ('CTHM Smart Academic Analytics & Innovation Study',    'uploads/records/sample-8-agri-tourism-destination-competitiveness.pdf',   'sample-8-agri-tourism-destination-competitiveness.pdf'),
    ('COA Smart Academic Analytics & Innovation Study',     'uploads/records/sample-9-internal-audit-compliance-and-public-pro.pdf',   'sample-9-internal-audit-compliance-and-public-pro.pdf'),
    -- Stage 2 Research
    ('CCST Curriculum Enhancement & Quality Assessment',    'uploads/records/sample-1-a-benchmark-on-lightweight-cryptographic.pdf', 'sample-1-a-benchmark-on-lightweight-cryptographic.pdf'),
    ('COE Curriculum Enhancement & Quality Assessment',     'uploads/records/sample-2-thermal-performance-evaluation-of-bio-co.pdf', 'sample-2-thermal-performance-evaluation-of-bio-co.pdf'),
    ('CONAHS Curriculum Enhancement & Quality Assessment',  'uploads/records/Pediatric_Immunization_Proposal.pdf',                     'Pediatric_Immunization_Proposal.pdf'),
    ('CAS Curriculum Enhancement & Quality Assessment',     'uploads/records/sample-4-limnological-assessment-and-biodiversity.pdf', 'sample-4-limnological-assessment-and-biodiversity.pdf'),
    ('CBA Curriculum Enhancement & Quality Assessment',     'uploads/records/MSME_Ecommerce_Resiliency.pdf',                           'MSME_Ecommerce_Resiliency.pdf'),
    ('CHK Curriculum Enhancement & Quality Assessment',     'uploads/records/Campus_Safety_Protocol_2021.pdf',                         'Campus_Safety_Protocol_2021.pdf'),
    ('CTE Curriculum Enhancement & Quality Assessment',     'uploads/records/sample-7-pedagogical-framework-for-multilingual-m.pdf', 'sample-7-pedagogical-framework-for-multilingual-m.pdf'),
    ('CTHM Curriculum Enhancement & Quality Assessment',    'uploads/records/Heritage_Docent_Manual.pdf',                              'Heritage_Docent_Manual.pdf'),
    ('COA Curriculum Enhancement & Quality Assessment',     'uploads/records/Vendor_Financial_Literacy_MOA.pdf',                       'Vendor_Financial_Literacy_MOA.pdf'),
    -- Stage 3 Research
    ('CCST Institutional Impact Evaluation Study',          'uploads/records/AI_Crop_Disease_Final_Paper.pdf',                         'AI_Crop_Disease_Final_Paper.pdf'),
    ('COE Institutional Impact Evaluation Study',           'uploads/records/IoT_Flood_Sensor_Proposal.pdf',                           'IoT_Flood_Sensor_Proposal.pdf'),
    ('CONAHS Institutional Impact Evaluation Study',        'uploads/records/Stroke_TeleRehab_Protocol.pdf',                           'Stroke_TeleRehab_Protocol.pdf'),
    ('CAS Institutional Impact Evaluation Study',           'uploads/records/Vetiver_Phytoremediation_Report.pdf',                   'Vetiver_Phytoremediation_Report.pdf'),
    ('CBA Institutional Impact Evaluation Study',           'uploads/records/Rural_Bank_Contagion_Model.pdf',                          'Rural_Bank_Contagion_Model.pdf'),
    ('CHK Institutional Impact Evaluation Study',           'uploads/records/OVPRE_Form_1A_Proposal.pdf',                              'OVPRE_Form_1A_Proposal.pdf'),
    ('CTE Institutional Impact Evaluation Study',           'uploads/records/Screen_Fatigue_Educators.pdf',                            'Screen_Fatigue_Educators.pdf'),
    ('CTHM Institutional Impact Evaluation Study',          'uploads/records/Tour_Guide_Handbook_2025.pdf',                            'Tour_Guide_Handbook_2025.pdf'),
    ('COA Institutional Impact Evaluation Study',           'uploads/records/Vendor_Cloud_Bookkeeping_Module.pdf',                     'Vendor_Cloud_Bookkeeping_Module.pdf'),
    -- Extension
    ('CCST Community Outreach & Capacity Building Program',   'uploads/records/sample-1-digital-literacy-and-cybersecurity-bootc.pdf', 'sample-1-digital-literacy-and-cybersecurity-bootc.pdf'),
    ('COE Community Outreach & Capacity Building Program',    'uploads/records/sample-2-community-water-filtration-system-instal.pdf', 'sample-2-community-water-filtration-system-instal.pdf'),
    ('CONAHS Community Outreach & Capacity Building Program', 'uploads/records/sample-3-oplan-kalusugan-barangay-maternal-and-ne.pdf', 'sample-3-oplan-kalusugan-barangay-maternal-and-ne.pdf'),
    ('CAS Community Outreach & Capacity Building Program',    'uploads/records/San_Pablo_Folk_Legends.pdf',                              'San_Pablo_Folk_Legends.pdf'),
    ('CBA Community Outreach & Capacity Building Program',    'uploads/records/sample-5-msme-financial-management-and-digital-bo.pdf', 'sample-5-msme-financial-management-and-digital-bo.pdf'),
    ('CHK Community Outreach & Capacity Building Program',    'uploads/records/sample-6-community-grassroots-sports-clinic-and-y.pdf', 'sample-6-community-grassroots-sports-clinic-and-y.pdf'),
    ('CTE Community Outreach & Capacity Building Program',    'uploads/records/STEM_Youth_Bootcamp_Plan.pdf',                            'STEM_Youth_Bootcamp_Plan.pdf'),
    ('CTHM Community Outreach & Capacity Building Program',   'uploads/records/sample-8-barangay-homestay-hospitality-and-sanita.pdf', 'sample-8-barangay-homestay-hospitality-and-sanita.pdf'),
    ('COA Community Outreach & Capacity Building Program',    'uploads/records/sample-9-tax-literacy-barangay-financial-bookkee.pdf',  'sample-9-tax-literacy-barangay-financial-bookkee.pdf')
)
UPDATE public.documents d
SET filename = pm.file_path,
    original_filename = pm.orig_name
FROM pdf_map pm
WHERE d.title = pm.doc_title;

COMMIT;

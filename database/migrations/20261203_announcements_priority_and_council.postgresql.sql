-- Add 'COUNCIL' to announcement_audience_enum and persist announcement priority & expiry_date

BEGIN;

ALTER TYPE public.announcement_audience_enum ADD VALUE IF NOT EXISTS 'COUNCIL';

ALTER TABLE public.announcements
    ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'Normal',
    ADD COLUMN IF NOT EXISTS expiry_date VARCHAR(80) NULL;

COMMIT;

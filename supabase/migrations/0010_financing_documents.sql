-- ============================================================
-- Financing applications: applicant-type branching + documents.
-- Run after 0009_financing_applications.sql.
--
-- Supports the two application paths (Business/SME and Salary
-- Earner), guarantors, and uploaded supporting documents.
-- Documents live in the PRIVATE `financing-documents` storage
-- bucket (no public/admin policies: only the service_role
-- server action writes, and admins view via short-lived signed
-- URLs generated server-side). paths/metadata are stored in
-- the `documents` jsonb column as { key: {path,name,size,type} }.
-- ============================================================

alter table public.financing_applications
  add column if not exists applicant_type            text check (applicant_type in ('business','salary_earner')),
  add column if not exists nin                       text check (nin is null or nin ~ '^[0-9]{11}$'),
  -- business branch
  add column if not exists registered_business_name  text,
  add column if not exists nature_of_business        text,
  add column if not exists tax_id_number             text,
  -- salary-earner branch
  add column if not exists official_email            text,
  add column if not exists company_name              text,
  -- guarantors (both branches)
  add column if not exists guarantor_1_name          text,
  add column if not exists guarantor_1_phone         text,
  add column if not exists guarantor_1_address       text,
  add column if not exists guarantor_2_name          text,
  add column if not exists guarantor_2_phone         text,
  add column if not exists guarantor_2_address       text,
  -- uploaded supporting documents (paths in private storage)
  add column if not exists documents                 jsonb not null default '{}'::jsonb;

-- Private bucket for financing supporting documents.
-- No storage.objects policies on purpose: the service_role
-- server action bypasses RLS to upload and to mint signed URLs.
insert into storage.buckets (id, name, public)
values ('financing-documents', 'financing-documents', false)
on conflict (id) do nothing;

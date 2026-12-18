-- ============================================================
-- Financing hardening (applied live, recorded here for parity).
-- Run after 0010_financing_documents.sql.
--
-- 1. Bucket-level limits on financing-documents: defense in
--    depth behind the app-level validation (10 MB, PDF/images
--    only), enforced by the storage server for every upload.
-- 2. Revoke anon/authenticated grants on the sensitive
--    financing_applications table (BVN/NIN/bank data). RLS
--    already denied them, but least-privilege grants remove
--    the surface entirely: only service_role (server actions)
--    and postgres (dashboard/SQL) can touch the table.
-- ============================================================

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp']
where id = 'financing-documents';

revoke all on public.financing_applications from anon, authenticated;
grant all on public.financing_applications to service_role;

-- ============================================================
-- Solar financing applications.
-- Run after 0008_fix_product_images.sql.
--
-- SECURITY: this table holds sensitive personal data (BVN, bank
-- details, income). RLS is enabled with admin-only policies and
-- NO public insert/read policy: rows are created only by the
-- server-side financing action (service_role key, after Zod
-- validation in app/lib/actions/financing.ts) and read only by
-- admins. Never grant anon/authenticated access to this table.
-- ============================================================

create table if not exists public.financing_applications (
  id                      uuid primary key default gen_random_uuid(),
  reference_code          text not null unique
                            default ('GSF-FIN-' || upper(substr(gen_random_uuid()::text, 1, 8))),
  status                  text not null default 'new'
                            check (status in ('new','under_review','contacted','approved','declined')),

  -- applicant
  full_name               text not null,
  email                   text not null,
  phone                   text not null,
  date_of_birth           date not null,
  bvn                     text not null check (bvn ~ '^[0-9]{11}$'),

  -- residence (anywhere in Nigeria)
  address_line            text not null,
  city                    text not null,
  state                   text not null,
  lga                     text,
  installation_address    text,               -- only when different from residence

  -- project
  property_type           text not null check (property_type in ('home','business','industrial')),
  system_description      text,               -- what they want powered / system size, freeform
  amount_requested_kobo   bigint not null check (amount_requested_kobo > 0),
  preferred_tenure_months integer not null check (preferred_tenure_months in (12,18,24,36)),
  down_payment_kobo       bigint check (down_payment_kobo is null or down_payment_kobo >= 0),

  -- work & income
  employment_type         text not null check (employment_type in ('employed','self_employed','business_owner','other')),
  employer_name           text,
  job_title               text,
  monthly_income_kobo     bigint not null check (monthly_income_kobo > 0),

  -- repayment account (optional at application stage)
  bank_name               text,
  bank_account_number     text check (bank_account_number is null or bank_account_number ~ '^[0-9]{10}$'),

  notes                   text,
  consent_at              timestamptz not null default now(),
  admin_notes             text,
  source                  text,
  page_path               text,
  meta                    jsonb not null default '{}'::jsonb,
  user_id                 uuid references auth.users(id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index if not exists financing_applications_status_idx  on public.financing_applications(status);
create index if not exists financing_applications_created_idx on public.financing_applications(created_at desc);
create index if not exists financing_applications_state_idx   on public.financing_applications(state);

drop trigger if exists trg_financing_applications_updated on public.financing_applications;
create trigger trg_financing_applications_updated before update on public.financing_applications
  for each row execute function public.tg_set_updated_at();

-- ============================================================
-- Row Level Security: admins only. No anon/authenticated policies
-- on purpose — submissions go through the validated server action
-- using the service_role key (which bypasses RLS server-side).
-- ============================================================
alter table public.financing_applications enable row level security;

drop policy if exists "financing admin read"   on public.financing_applications;
create policy "financing admin read" on public.financing_applications
  for select using (public.is_admin(auth.uid()));

drop policy if exists "financing admin write"  on public.financing_applications;
create policy "financing admin write" on public.financing_applications
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

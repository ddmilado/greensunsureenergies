-- ============================================================
-- Store checkout financing option.
-- Run after 0011_financing_hardening.sql.
--
-- Orders may now be paid in full via Paystack (existing flow) or
-- via solar financing: the customer completes the financing
-- application (linked by order id in the application's meta),
-- and the order stays 'pending' until the finance partner
-- approves and the order is paid/fulfilled through the normal
-- admin status flow.
-- ============================================================

alter table public.orders
  add column if not exists payment_method              text not null default 'paystack'
                               check (payment_method in ('paystack','financing')),
  add column if not exists financing_tenure_months     integer
                               check (financing_tenure_months is null or financing_tenure_months in (12,18,24,36)),
  add column if not exists financing_down_payment_kobo bigint
                               check (financing_down_payment_kobo is null or financing_down_payment_kobo >= 0);

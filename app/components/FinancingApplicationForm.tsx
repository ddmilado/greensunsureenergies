"use client";

import { useActionState, type ReactNode } from "react";
import { submitFinancingApplicationAction, type FinancingFormState } from "../lib/actions/financing";
import { FINANCING_TENURES, NIGERIAN_STATES } from "../lib/financing";
import { SubmitButton } from "../_components/SubmitButton";

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string[];
  children: ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-[var(--ink-700)]">
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal leading-5 text-[var(--ink-600)]">{hint}</span>}
      {error && <span className="text-xs text-red-600">{error[0]}</span>}
    </label>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-green)]">
      {children}
    </h3>
  );
}

export function FinancingApplicationForm() {
  const [state, formAction] = useActionState<FinancingFormState | undefined, FormData>(
    submitFinancingApplicationAction,
    undefined,
  );
  const errors = state?.errors ?? {};

  if (state?.ok) {
    return (
      <div className="rounded-[2.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1.85rem] bg-white p-6 dark:bg-[var(--shell)] md:p-8" role="status">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand-green)]">
            Application received
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[var(--ink-950)]">
            Thanks — we have your application.
          </h2>
          {state.referenceCode && (
            <p className="mt-4 inline-block rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200">
              Reference: {state.referenceCode}
            </p>
          )}
          <p className="mt-4 text-sm leading-6 text-[var(--ink-600)]">
            {state.message} Please keep your reference code handy. If you are approved, your exact monthly
            payment and repayment plan will be confirmed with you in writing before anything is signed.
          </p>
          <p className="mt-3 text-sm leading-6 text-[var(--ink-600)]">
            Questions? Call us on{" "}
            <a href="tel:+2349038260459" className="font-semibold text-[var(--ink-950)] underline underline-offset-4">
              +234 903 826 0459
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      id="apply"
      action={formAction}
      className="rounded-[2.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]"
    >
      <div className="rounded-[1.85rem] bg-white p-6 dark:bg-[var(--shell)] md:p-8">
        <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[var(--ink-950)]">
          Apply for solar financing
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-600)]">
          Available to applicants anywhere in Nigeria. Filling this in does not commit you to a loan — it
          starts your review. Your BVN and bank details are only used for this application and are never
          shown publicly.
        </p>

        <div className="mt-8 grid gap-5">
          <input type="hidden" name="source" value="financing-page" />

          <SectionTitle>About you</SectionTitle>
          <Field label="Full name *" error={errors.full_name}>
            <input className="form-field" name="full_name" autoComplete="name" placeholder="As it appears on your BVN / bank account" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email *" error={errors.email}>
              <input className="form-field" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </Field>
            <Field label="Phone (WhatsApp preferred) *" error={errors.phone}>
              <input className="form-field" name="phone" type="tel" autoComplete="tel" placeholder="0803 000 0000" required />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date of birth *" error={errors.date_of_birth}>
              <input className="form-field" name="date_of_birth" type="date" autoComplete="bday" required />
            </Field>
            <Field
              label="BVN *"
              hint="11 digits. Used confidentially to verify your identity with our finance partner."
              error={errors.bvn}
            >
              <input
                className="form-field"
                name="bvn"
                inputMode="numeric"
                autoComplete="off"
                minLength={11}
                maxLength={11}
                placeholder="11-digit BVN"
                required
              />
            </Field>
          </div>

          <SectionTitle>Where you live</SectionTitle>
          <Field label="Home address *" error={errors.address_line}>
            <input className="form-field" name="address_line" autoComplete="street-address" placeholder="House number, street, area" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr]">
            <Field label="City / town *" error={errors.city}>
              <input className="form-field" name="city" autoComplete="address-level2" placeholder="e.g. Warri, Lagos, Abuja" required />
            </Field>
            <Field label="State *" error={errors.state}>
              <select name="state" className="form-field" required defaultValue="">
                <option value="" disabled>
                  Select state
                </option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Local government (LGA)" error={errors.lga}>
              <input className="form-field" name="lga" placeholder="Optional" />
            </Field>
          </div>
          <Field
            label="Installation address (if different from home)"
            hint="Leave blank if the solar system will be installed at your home address above."
            error={errors.installation_address}
          >
            <textarea className="form-field min-h-24 resize-y" name="installation_address" placeholder="Where should the system be installed?" />
          </Field>

          <SectionTitle>Your solar project</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project type *" error={errors.property_type}>
              <select name="property_type" className="form-field" required defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                <option value="home">Home / residential</option>
                <option value="business">Business / office / hotel / school</option>
                <option value="industrial">Industrial / facility</option>
              </select>
            </Field>
            <Field label="What do you want powered? (system size if known)" error={errors.system_description}>
              <input className="form-field" name="system_description" placeholder="e.g. 7.5kVA for a 3-bedroom flat" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Amount to finance (₦) *" hint="Total project cost you want on installments." error={errors.amount_requested_ngn}>
              <input className="form-field" name="amount_requested_ngn" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 2500000" required />
            </Field>
            <Field label="Repayment period *" error={errors.preferred_tenure_months}>
              <select name="preferred_tenure_months" className="form-field" required defaultValue="">
                <option value="" disabled>
                  Choose period
                </option>
                {FINANCING_TENURES.map((t) => (
                  <option key={t} value={t}>
                    {t} months
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Down payment (₦)" hint="Optional — only if you plan to pay something upfront." error={errors.down_payment_ngn}>
              <input className="form-field" name="down_payment_ngn" type="number" min="0" step="1" inputMode="numeric" placeholder="e.g. 500000" />
            </Field>
          </div>

          <SectionTitle>Work &amp; income</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="How do you earn? *" error={errors.employment_type}>
              <select name="employment_type" className="form-field" required defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                <option value="employed">Employed (salary)</option>
                <option value="self_employed">Self-employed / freelance</option>
                <option value="business_owner">Business owner</option>
                <option value="other">Other regular income</option>
              </select>
            </Field>
            <Field label="Employer / business name" error={errors.employer_name}>
              <input className="form-field" name="employer_name" placeholder="Where applicable" />
            </Field>
            <Field label="Job title" error={errors.job_title}>
              <input className="form-field" name="job_title" placeholder="Where applicable" />
            </Field>
          </div>
          <Field label="Monthly income (₦) *" error={errors.monthly_income_ngn}>
            <input className="form-field sm:max-w-sm" name="monthly_income_ngn" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 350000" required />
          </Field>

          <SectionTitle>Bank for repayment (optional for now)</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank name" hint="Can be provided later during approval if you prefer." error={errors.bank_name}>
              <input className="form-field" name="bank_name" autoComplete="organization" placeholder="e.g. GTBank, Access, FirstBank" />
            </Field>
            <Field label="Account number" error={errors.bank_account_number}>
              <input className="form-field" name="bank_account_number" inputMode="numeric" autoComplete="off" minLength={10} maxLength={10} placeholder="10-digit account number" />
            </Field>
          </div>

          <Field label="Anything else we should know?" error={errors.notes}>
            <textarea className="form-field min-h-24 resize-y" name="notes" placeholder="Existing quote, timeline, questions…" />
          </Field>

          <div>
            <label className="flex items-start gap-3 text-sm leading-6 text-[var(--ink-700)]">
              <input type="checkbox" name="consent" required className="mt-1 size-4 shrink-0 accent-[var(--brand-green)]" />
              <span>
                I confirm I am 18 or older and consent to Green Sunsure Energy Solution and Technology Ltd
                and its finance partners collecting and verifying the details above — including my BVN —
                for the purpose of assessing this financing application, in line with the Nigeria Data
                Protection Act. I understand this application does not guarantee approval.
              </span>
            </label>
            {errors.consent && <p className="mt-2 text-xs text-red-600">{errors.consent[0]}</p>}
          </div>

          {state?.message && !state.ok && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
              {state.message}
            </p>
          )}

          <SubmitButton label="Submit financing application" pendingLabel="Submitting…" />
          <p className="text-xs leading-5 text-[var(--ink-600)]">
            Prefer to talk first?{" "}
            <a href="tel:+2349038260459" className="font-semibold text-[var(--ink-950)] underline underline-offset-4">
              Call +234 903 826 0459
            </a>{" "}
            or request a free quote on the contact page — financing terms are subject to lender approval.
          </p>
        </div>
      </div>
    </form>
  );
}

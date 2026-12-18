"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { Camera, CheckCircle, UploadSimple } from "@phosphor-icons/react";
import {
  checkEmailAction,
  submitFinancingApplicationAction,
  type FinancingFormState,
} from "../lib/actions/financing";
import {
  APPLICANT_TYPE_LABELS,
  FINANCING_DOCUMENTS,
  FINANCING_TENURES,
  NIGERIAN_STATES,
  type ApplicantType,
  type FinancingDocumentKey,
} from "../lib/financing";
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

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Big tap-friendly upload box (most applicants are on phones): tapping
 * opens the camera/gallery, the chosen file name and — for photos and
 * image documents — a preview thumbnail are shown straight away so
 * users can check they picked the right file before submitting.
 */
function UploadField({
  docKey,
  label,
  hint,
  error,
  photo = false,
}: {
  docKey: FinancingDocumentKey;
  label: string;
  hint?: string;
  error?: string[];
  photo?: boolean;
}) {
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (preview) URL.revokeObjectURL(preview);
    if (!file) {
      setFileName("");
      setPreview(null);
      return;
    }
    setFileName(file.name);
    setFileSize(file.size);
    setPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
  };

  return (
    <div className="grid gap-2 text-sm font-medium text-[var(--ink-700)]">
      <span>
        {label} <span className="text-red-600">*</span>
      </span>
      <label
        htmlFor={docKey}
        className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-3 py-2.5 transition active:scale-[0.99] ${
          fileName
            ? "border-[var(--brand-green)] bg-[var(--shell)]"
            : "border-[var(--line)] bg-white hover:border-[var(--brand-green)]/60"
        } ${error ? "border-red-400" : ""}`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className={`shrink-0 rounded-lg object-cover ring-1 ring-[var(--line)] ${photo ? "size-16" : "size-11"}`}
          />
        ) : photo ? (
          <Camera size={26} weight="duotone" className="shrink-0 text-[var(--brand-green)]" aria-hidden />
        ) : (
          <UploadSimple size={26} weight="duotone" className="shrink-0 text-[var(--brand-green)]" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          {fileName ? (
            <>
              <span className="flex items-center gap-1.5 font-semibold text-[var(--ink-950)]">
                <CheckCircle size={16} weight="fill" className="shrink-0 text-[var(--brand-green)]" aria-hidden />
                <span className="truncate">{fileName}</span>
              </span>
              <span className="mt-0.5 block text-xs font-normal text-[var(--ink-600)]">
                {formatBytes(fileSize)} · Tap to change
              </span>
            </>
          ) : (
            <>
              <span className="block font-semibold text-[var(--ink-950)]">
                {photo ? "Tap to take or upload a photo" : "Tap to upload a file"}
              </span>
              <span className="mt-0.5 block text-xs font-normal text-[var(--ink-600)]">
                {photo ? "JPG or PNG, up to 10 MB" : "PDF, JPG or PNG, up to 10 MB"}
              </span>
            </>
          )}
        </span>
      </label>
      <input
        id={docKey}
        name={docKey}
        type="file"
        accept={photo ? ".jpg,.jpeg,.png,.webp,image/*" : ".pdf,.jpg,.jpeg,.png"}
        required
        onChange={handleChange}
        className="sr-only"
      />
      {hint && !error && <span className="text-xs font-normal leading-5 text-[var(--ink-600)]">{hint}</span>}
      {error && <span className="text-xs text-red-600">{error[0]}</span>}
    </div>
  );
}

function DocumentField(props: {
  docKey: FinancingDocumentKey;
  label: string;
  hint?: string;
  error?: string[];
}) {
  return <UploadField {...props} />;
}

function PhotoField(props: {
  docKey: FinancingDocumentKey;
  label: string;
  hint?: string;
  error?: string[];
}) {
  return <UploadField {...props} photo />;
}

export type FinancingFormDefaults = {
  full_name?: string;
  email?: string;
  phone?: string;
  address_line?: string;
  city?: string;
  state?: string;
  system_description?: string;
  amount_requested_ngn?: string;
  preferred_tenure_months?: string;
  down_payment_ngn?: string;
  store_order_id?: string;
};

export function FinancingApplicationForm({ defaults }: { defaults?: FinancingFormDefaults }) {
  const fromStore = !!defaults?.store_order_id && /^[0-9a-f-]{36}$/i.test(defaults.store_order_id);
  const [state, formAction] = useActionState<FinancingFormState | undefined, FormData>(
    submitFinancingApplicationAction,
    undefined,
  );
  const [applicantType, setApplicantType] = useState<ApplicantType | "">("");
  // Instant (on-blur) email feedback from the free MX/disposable check.
  const [emailFeedback, setEmailFeedback] = useState<{ status: string; message: string } | null>(null);
  const [workEmailFeedback, setWorkEmailFeedback] = useState<{ status: string; message: string } | null>(null);
  const handleEmailBlur = async (
    e: React.FocusEvent<HTMLInputElement>,
    set: React.Dispatch<React.SetStateAction<{ status: string; message: string } | null>>,
  ) => {
    const value = e.target.value.trim();
    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      set(null);
      return;
    }
    try {
      set(await checkEmailAction(value));
    } catch {
      set(null);
    }
  };
  const errors = state?.errors ?? {};
  const isBusiness = applicantType === "business";
  const isSalary = applicantType === "salary_earner";
  const branchDocs = isBusiness
    ? FINANCING_DOCUMENTS.business
    : isSalary
      ? FINANCING_DOCUMENTS.salary_earner
      : [];

  if (state?.ok) {
    return (
      <div className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]">
        <div className="rounded-[1rem] bg-white p-6 dark:bg-[var(--shell)] md:p-8" role="status">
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
      className="rounded-[1.25rem] bg-[var(--shell)] p-1.5 ring-1 ring-[var(--line)]"
    >
      <div className="rounded-[1rem] bg-white p-4 dark:bg-[var(--shell)] sm:p-6 md:p-8">
        <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[var(--ink-950)]">
          Apply for solar financing
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-600)]">
          Available to applicants anywhere in Nigeria. Filling this in does not commit you to a loan — it
          starts your review. Your BVN, NIN, bank details and uploaded documents are only used for this
          application and are never shown publicly.
        </p>

        <div className="mt-6 grid gap-5 sm:mt-8">
          <input type="hidden" name="source" value="financing-page" />
          {fromStore && (
            <>
              <input type="hidden" name="store_order_id" value={defaults?.store_order_id} />
              <p className="rounded-xl bg-[var(--shell)] px-4 py-3 text-sm leading-6 text-[var(--ink-700)] ring-1 ring-[var(--brand-green)]">
                <strong className="text-[var(--ink-950)]">Financing for your store order.</strong> Your cart
                total and delivery details are prefilled below — just add your BVN/NIN, income details,
                guarantors and documents to complete the application. No product-invoice upload is needed
                for store orders.
              </p>
            </>
          )}

          <SectionTitle>About you</SectionTitle>
          <Field label="Full name *" error={errors.full_name}>
            <input className="form-field" name="full_name" autoComplete="name" placeholder="As it appears on your BVN / bank account" required defaultValue={defaults?.full_name} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Email *"
              hint={
                emailFeedback?.status === "valid"
                  ? "This email domain looks valid."
                  : undefined
              }
              error={
                emailFeedback?.status === "invalid"
                  ? [emailFeedback.message]
                  : errors.email
              }
            >
              <input
                className="form-field"
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="you@example.com"
                required
                defaultValue={defaults?.email}
                onBlur={(e) => void handleEmailBlur(e, setEmailFeedback)}
              />
            </Field>
            <Field label="Phone (WhatsApp preferred) *" error={errors.phone}>
              <input className="form-field" name="phone" type="tel" autoComplete="tel" placeholder="0803 000 0000" required defaultValue={defaults?.phone} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date of birth *" error={errors.date_of_birth}>
              <input className="form-field" name="date_of_birth" type="date" autoComplete="bday" required />
            </Field>
            <Field
              label="NIN *"
              hint="11 digits, as on your NIN slip."
              error={errors.nin}
            >
              <input
                className="form-field"
                name="nin"
                inputMode="numeric"
                autoComplete="off"
                minLength={11}
                maxLength={11}
                placeholder="11-digit NIN"
                required
              />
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

          <PhotoField
            docKey="applicant_photo"
            label="Your Photograph"
            hint="Clear, recent passport-style photo of you (face clearly visible). You can take it now with your phone camera or upload one from your gallery."
            error={errors.applicant_photo}
          />

          <SectionTitle>Where you live</SectionTitle>
          <Field label="Home address *" error={errors.address_line}>
            <input className="form-field" name="address_line" autoComplete="street-address" placeholder="House number, street, area" required defaultValue={defaults?.address_line} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr]">
            <Field label="City / town *" error={errors.city}>
              <input className="form-field" name="city" autoComplete="address-level2" placeholder="e.g. Warri, Lagos, Abuja" required defaultValue={defaults?.city} />
            </Field>
            <Field label="State *" error={errors.state}>
              <select name="state" className="form-field" required defaultValue={defaults?.state && (NIGERIAN_STATES as readonly string[]).includes(defaults.state) ? defaults.state : ""}>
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
            <textarea className="form-field min-h-24 resize-y" name="installation_address" placeholder="Where should the system be installed?" defaultValue={fromStore ? defaults?.address_line : undefined} />
          </Field>

          <SectionTitle>Type of applicant *</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Type of applicant">
            {(Object.keys(APPLICANT_TYPE_LABELS) as ApplicantType[]).map((value) => (
              <label
                key={value}
                className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl px-4 py-3.5 text-sm leading-6 ring-1 transition ${
                  applicantType === value
                    ? "bg-[var(--shell)] text-[var(--ink-950)] ring-[var(--brand-green)]"
                    : "text-[var(--ink-700)] ring-[var(--line)] hover:ring-[var(--brand-green)]/50"
                }`}
              >
                <input
                  type="radio"
                  name="applicant_type"
                  value={value}
                  required
                  checked={applicantType === value}
                  onChange={() => setApplicantType(value)}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]"
                />
                <span className="font-semibold">{APPLICANT_TYPE_LABELS[value]}</span>
              </label>
            ))}
          </div>
          {errors.applicant_type && <p className="text-xs text-red-600">{errors.applicant_type[0]}</p>}
          {!applicantType && (
            <p className="rounded-xl bg-[var(--shell)] px-4 py-3 text-sm leading-6 text-[var(--ink-600)] ring-1 ring-[var(--line)]">
              Choose Business/SME or Salary Earner above — the details and documents we need differ for each.
            </p>
          )}

          {isBusiness && (
            <>
              <SectionTitle>Business details</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Registered Business Name *" error={errors.registered_business_name}>
                  <input className="form-field" name="registered_business_name" autoComplete="organization" placeholder="As registered with CAC" required />
                </Field>
                <Field label="Nature of Business *" error={errors.nature_of_business}>
                  <input className="form-field" name="nature_of_business" placeholder="e.g. Hospitality, retail, manufacturing…" required />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tax Clearance / TIN Number *" error={errors.tax_id_number}>
                  <input className="form-field" name="tax_id_number" inputMode="numeric" autoComplete="off" placeholder="Tax ID number" required />
                </Field>
                <Field label="Monthly business income (₦) *" error={errors.monthly_income_ngn}>
                  <input className="form-field" name="monthly_income_ngn" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 1500000" required />
                </Field>
              </div>
            </>
          )}

          {isSalary && (
            <>
              <SectionTitle>Employment details</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Employer&rsquo;s Name *" error={errors.employer_name}>
                  <input className="form-field" name="employer_name" autoComplete="organization" placeholder="Your employer" required />
                </Field>
                <Field label="Company&rsquo;s Name" hint="If different from your employer above." error={errors.company_name}>
                  <input className="form-field" name="company_name" autoComplete="organization" placeholder="Where applicable" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Official / Work Email Address *"
                  hint={
                    workEmailFeedback?.status === "valid"
                      ? "This email domain looks valid."
                      : undefined
                  }
                  error={
                    workEmailFeedback?.status === "invalid"
                      ? [workEmailFeedback.message]
                      : errors.official_email
                  }
                >
                  <input
                    className="form-field"
                    name="official_email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="you@company.com"
                    required
                    onBlur={(e) => void handleEmailBlur(e, setWorkEmailFeedback)}
                  />
                </Field>
                <Field label="Job Title / Position *" error={errors.job_title}>
                  <input className="form-field" name="job_title" placeholder="e.g. Operations Manager" required />
                </Field>
                <Field label="Monthly Salary Amount (₦) *" error={errors.monthly_income_ngn}>
                  <input className="form-field" name="monthly_income_ngn" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 350000" required />
                </Field>
              </div>
            </>
          )}

          {applicantType && (
            <>
              <SectionTitle>Supporting documents</SectionTitle>
              <p className="text-xs leading-5 text-[var(--ink-600)]">
                Upload clear copies (PDF, JPG or PNG, up to 10 MB each) of the documents for{" "}
                {APPLICANT_TYPE_LABELS[applicantType]}:
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {branchDocs.map((doc) => (
                  <DocumentField key={doc.key} docKey={doc.key} label={doc.label} hint={doc.hint} error={errors[doc.key]} />
                ))}
                {FINANCING_DOCUMENTS.common
                  .filter((doc) => doc.key !== "product_invoice")
                  .map((doc) => (
                    <DocumentField key={doc.key} docKey={doc.key} label={doc.label} hint={doc.hint} error={errors[doc.key]} />
                  ))}
              </div>
            </>
          )}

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
              <input className="form-field" name="system_description" placeholder="e.g. 7.5kVA for a 3-bedroom flat" defaultValue={defaults?.system_description} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Amount to finance (₦) *" hint="Total project cost you want on installments." error={errors.amount_requested_ngn}>
              <input className="form-field" name="amount_requested_ngn" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 2500000" required defaultValue={defaults?.amount_requested_ngn} />
            </Field>
            <Field label="Repayment period *" error={errors.preferred_tenure_months}>
              <select name="preferred_tenure_months" className="form-field" required defaultValue={defaults?.preferred_tenure_months && (FINANCING_TENURES as readonly number[]).includes(Number(defaults.preferred_tenure_months)) ? defaults.preferred_tenure_months : ""}>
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
              <input className="form-field" name="down_payment_ngn" type="number" min="0" step="1" inputMode="numeric" placeholder="e.g. 500000" defaultValue={defaults?.down_payment_ngn} />
            </Field>
          </div>

          <SectionTitle>{isBusiness ? "Corporate bank details" : "Commercial bank details"} *</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank name *" hint="Name, account number & bank name." error={errors.bank_name}>
              <input className="form-field" name="bank_name" autoComplete="organization" placeholder="e.g. GTBank, Access, FirstBank" required />
            </Field>
            <Field label="Account number *" error={errors.bank_account_number}>
              <input className="form-field" name="bank_account_number" inputMode="numeric" autoComplete="off" minLength={10} maxLength={10} placeholder="10-digit account number" required />
            </Field>
          </div>

          <SectionTitle>Guarantor 1</SectionTitle>
          <div className="grid gap-4">
            <Field label="Full name *" error={errors.guarantor_1_name}>
              <input className="form-field" name="guarantor_1_name" autoComplete="name" placeholder="Guarantor 1's full name" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone number *" error={errors.guarantor_1_phone}>
                <input className="form-field" name="guarantor_1_phone" type="tel" autoComplete="tel" placeholder="0803 000 0000" required />
              </Field>
              <Field label="Residential address *" error={errors.guarantor_1_address}>
                <input className="form-field" name="guarantor_1_address" autoComplete="street-address" placeholder="Guarantor 1's home address" required />
              </Field>
            </div>
          </div>

          <PhotoField
            docKey="guarantor_1_photo"
            label="Guarantor 1's Photograph"
            hint="Clear, recent photo of Guarantor 1 (face clearly visible). They can take it now or send you the photo to upload."
            error={errors.guarantor_1_photo}
          />

          <SectionTitle>Guarantor 2</SectionTitle>
          <div className="grid gap-4">
            <Field label="Full name *" error={errors.guarantor_2_name}>
              <input className="form-field" name="guarantor_2_name" autoComplete="name" placeholder="Guarantor 2's full name" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone number *" error={errors.guarantor_2_phone}>
                <input className="form-field" name="guarantor_2_phone" type="tel" autoComplete="tel" placeholder="0803 000 0000" required />
              </Field>
              <Field label="Residential address *" error={errors.guarantor_2_address}>
                <input className="form-field" name="guarantor_2_address" autoComplete="street-address" placeholder="Guarantor 2's home address" required />
              </Field>
            </div>
          </div>

          <PhotoField
            docKey="guarantor_2_photo"
            label="Guarantor 2's Photograph"
            hint="Clear, recent photo of Guarantor 2 (face clearly visible). They can take it now or send you the photo to upload."
            error={errors.guarantor_2_photo}
          />

          <SectionTitle>Product invoice</SectionTitle>
          {fromStore ? (
            <p className="rounded-xl bg-[var(--shell)] px-4 py-3 text-sm leading-6 text-[var(--ink-600)] ring-1 ring-[var(--line)]">
              Covered by your store order — no upload needed. Your cart items and total are attached to this
              application.
            </p>
          ) : (
            <DocumentField
              docKey="product_invoice"
              label="Product Invoice"
              hint="Attach the product invoice (PDF or image). If you don't have one yet, request a free quote on the contact page first, then apply."
              error={errors.product_invoice}
            />
          )}

          <Field label="Anything else we should know?" error={errors.notes}>
            <textarea className="form-field min-h-24 resize-y" name="notes" placeholder="Existing quote, timeline, questions…" defaultValue={fromStore ? `Store checkout order: ${defaults?.store_order_id}` : undefined} />
          </Field>

          <div className="grid gap-3">
            <label className="flex items-start gap-3 text-sm leading-6 text-[var(--ink-700)]">
              <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]" />
              <span>
                I have read and agree to the{" "}
                <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--ink-950)] underline underline-offset-4">
                  Data Protection and Data Sharing Policy
                </a>
                . I confirm I am 18 or older and consent to Green Sunsure Energy Solution and Technology Ltd
                and its finance partners collecting and verifying the details above — including my BVN and
                NIN — to assess this application, in line with the Nigeria Data Protection Act.
              </span>
            </label>
            {errors.consent && <p className="text-xs text-red-600">{errors.consent[0]}</p>}
            <label className="flex items-start gap-3 text-sm leading-6 text-[var(--ink-700)]">
              <input type="checkbox" name="confirm_accuracy" required className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]" />
              <span>I confirm that all information and documents provided are accurate and valid.</span>
            </label>
            {errors.confirm_accuracy && <p className="text-xs text-red-600">{errors.confirm_accuracy[0]}</p>}
            <label className="flex items-start gap-3 text-sm leading-6 text-[var(--ink-700)]">
              <input type="checkbox" name="confirm_additional_documents" required className="mt-0.5 size-5 shrink-0 accent-[var(--brand-green)]" />
              <span>
                I understand that Green Sunsure / its finance partner may request additional documents where
                necessary, and that this application does not guarantee approval.
              </span>
            </label>
            {errors.confirm_additional_documents && (
              <p className="text-xs text-red-600">{errors.confirm_additional_documents[0]}</p>
            )}
          </div>

          {state?.message && !state.ok && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
              {state.message}
            </p>
          )}

          <div className="max-sm:[&>button]:w-full">
            <SubmitButton label="Submit financing application" pendingLabel="Submitting…" />
          </div>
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

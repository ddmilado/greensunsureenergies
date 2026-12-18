import { listFinancingApplications } from "@/app/lib/dal";
import { updateFinancingStatusAction } from "@/app/lib/actions/financing";
import { createAdminClient } from "@/app/lib/supabase/server";
import { APPLICANT_TYPE_LABELS, FINANCING_DOCUMENT_LABELS, FINANCING_STATUSES, type FinancingDocumentKey } from "@/app/lib/financing";
import type { FinancingApplication } from "@/app/lib/types";
import { AdminHeader, AdminEmpty, Panel } from "../AdminUI";

export const metadata = { title: "Admin · Financing applications | Green Sunsure" };
export const dynamic = "force-dynamic";

const fmtDate = (v: string) => {
  try {
    return new Date(v).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return v;
  }
};

const fmtNaira = (kobo: number | null) =>
  kobo === null ? "—" : `₦${(kobo / 100).toLocaleString("en-NG")}`;

const STATUS_LABEL: Record<FinancingApplication["status"], string> = {
  new: "New",
  under_review: "Under review",
  contacted: "Contacted",
  approved: "Approved",
  declined: "Declined",
};

const STATUS_CLASS: Record<FinancingApplication["status"], string> = {
  new: "bg-[var(--solar-lime)]/20 text-[var(--ink-950)] ring-[var(--solar-lime)]/60",
  under_review: "bg-amber-100 text-amber-900 ring-amber-300",
  contacted: "bg-sky-100 text-sky-900 ring-sky-300",
  approved: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  declined: "bg-red-100 text-red-900 ring-red-300",
};

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-baseline gap-2">
      <dt className="shrink-0 font-semibold uppercase tracking-[0.08em] text-[var(--ink-300)]">{label}:</dt>
      <dd className="text-[var(--ink-700)]">{value}</dd>
    </div>
  );
}

export default async function AdminFinancingPage() {
  const applications = await listFinancingApplications();
  const newCount = applications.filter((a) => a.status === "new").length;

  // Short-lived signed URLs for uploaded documents (private bucket).
  const admin = createAdminClient();
  const documentUrls: Record<string, string> = {};
  for (const app of applications) {
    for (const [key, doc] of Object.entries(app.documents ?? {})) {
      const { data } = await admin.storage
        .from("financing-documents")
        .createSignedUrl(doc.path, 3600);
      if (data?.signedUrl) documentUrls[`${app.id}:${key}`] = data.signedUrl;
    }
  }

  return (
    <div>
      <AdminHeader
        eyebrow="Inbox"
        title="Financing applications"
        description="Installment financing applications from the website. Contains BVNs and bank details — handle confidentially."
        action={
          <span className="inline-flex flex-wrap items-center gap-2">
            {newCount > 0 && (
              <span className="tnum inline-flex items-center gap-2 rounded-full bg-[var(--solar-lime)]/20 px-3.5 py-2 text-xs font-semibold text-[var(--ink-950)] ring-1 ring-[var(--solar-lime)]/60">
                <span className="size-1.5 rounded-full bg-[var(--brand-green)]" />
                {newCount} new
              </span>
            )}
            {applications.length > 0 && (
              <a
                href="/admin/financing/export"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-blue)] active:scale-[0.98]"
              >
                Export all as CSV
              </a>
            )}
          </span>
        }
      />

      {applications.length === 0 ? (
        <div className="mt-4">
          <Panel>
            <AdminEmpty
              title="No financing applications yet"
              body="Applications submitted from the /financing page will appear here."
            />
          </Panel>
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          {applications.map((app) => (
            <article
              key={app.id}
              className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] transition hover:border-[var(--brand-green)]/30"
            >
              <div className="p-4">
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-600)]">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ${STATUS_CLASS[app.status]}`}
                      >
                        {STATUS_LABEL[app.status]}
                      </span>
                      <span className="tnum">{app.reference_code}</span>
                      <span className="capitalize">{app.property_type}</span>
                    </p>
                    <h2 className="mt-1.5 text-[13.5px] font-semibold text-[var(--ink-950)]">{app.full_name}</h2>
                    <p className="text-[12px] text-[var(--ink-600)]">
                      <a href={`tel:${app.phone}`} className="hover:underline">
                        {app.phone}
                      </a>
                      {" · "}
                      <a href={`mailto:${app.email}`} className="hover:underline">
                        {app.email}
                      </a>
                    </p>
                    <p className="tnum mt-1 text-[10.5px] text-[var(--ink-300)]">
                      {fmtDate(app.created_at)}
                      {app.source ? ` · via ${app.source}` : ""}
                    </p>
                  </div>
                  <form action={updateFinancingStatusAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="id" value={app.id} />
                    <select
                      name="status"
                      defaultValue={app.status}
                      aria-label={`Update status for ${app.full_name}`}
                      className="h-8 rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-2.5 text-[11px] font-medium text-[var(--ink-950)] outline-none transition focus:border-[var(--brand-green)] focus:ring-2 focus:ring-[var(--ring)]"
                    >
                      {FINANCING_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="h-8 rounded-lg bg-[var(--surface)] px-3 text-[11px] font-semibold text-white transition hover:bg-[var(--brand-blue)] active:scale-[0.98]"
                    >
                      Update
                    </button>
                  </form>
                </header>

                <dl className="mt-3 grid gap-1.5 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
                  <Detail label="BVN" value={app.bvn} />
                  <Detail
                    label="Applicant type"
                    value={app.applicant_type ? APPLICANT_TYPE_LABELS[app.applicant_type] : null}
                  />
                  <Detail label="NIN" value={app.nin} />
                  <Detail label="Date of birth" value={app.date_of_birth} />
                  <Detail label="Business" value={app.registered_business_name} />
                  <Detail label="Nature of business" value={app.nature_of_business} />
                  <Detail label="Tax ID / TIN" value={app.tax_id_number} />
                  <Detail label="Work email" value={app.official_email} />
                  <Detail label="Company" value={app.company_name} />
                  <Detail
                    label="Guarantor 1"
                    value={[app.guarantor_1_name, app.guarantor_1_phone, app.guarantor_1_address].filter(Boolean).join(" · ") || null}
                  />
                  <Detail
                    label="Guarantor 2"
                    value={[app.guarantor_2_name, app.guarantor_2_phone, app.guarantor_2_address].filter(Boolean).join(" · ") || null}
                  />
                  <Detail label="Amount requested" value={fmtNaira(app.amount_requested_kobo)} />
                  <Detail label="Tenure" value={`${app.preferred_tenure_months} months`} />
                  <Detail label="Down payment" value={fmtNaira(app.down_payment_kobo)} />
                  <Detail label="Monthly income" value={fmtNaira(app.monthly_income_kobo)} />
                  <Detail
                    label="Income source"
                    value={[app.employment_type.replaceAll("_", " "), app.job_title, app.employer_name]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                  <Detail label="City" value={app.city} />
                  <Detail
                    label="Address"
                    value={[app.address_line, app.lga, app.state].filter(Boolean).join(", ")}
                  />
                  <Detail label="Install at" value={app.installation_address} />
                  <Detail label="System wanted" value={app.system_description} />
                  <Detail
                    label="Bank"
                    value={[app.bank_name, app.bank_account_number].filter(Boolean).join(" · ") || null}
                  />
                </dl>

                {["applicant_photo", "guarantor_1_photo", "guarantor_2_photo"].some(
                  (k) => app.documents?.[k],
                ) && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {(
                      [
                        ["applicant_photo", "Applicant"],
                        ["guarantor_1_photo", "Guarantor 1"],
                        ["guarantor_2_photo", "Guarantor 2"],
                      ] as const
                    ).map(([key, caption]) =>
                      app.documents?.[key] && documentUrls[`${app.id}:${key}`] ? (
                        <figure key={key} className="grid gap-1">
                          <a href={documentUrls[`${app.id}:${key}`]} target="_blank" rel="noopener noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={documentUrls[`${app.id}:${key}`]}
                              alt={`${caption} photograph`}
                              className="size-20 rounded-lg object-cover ring-1 ring-[var(--line)]"
                            />
                          </a>
                          <figcaption className="text-center text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-600)]">
                            {caption}
                          </figcaption>
                        </figure>
                      ) : null,
                    )}
                  </div>
                )}

                {Object.keys(app.documents ?? {}).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Object.entries(app.documents ?? {}).map(([key, doc]) => {
                      const url = documentUrls[`${app.id}:${key}`];
                      const label =
                        FINANCING_DOCUMENT_LABELS[key as FinancingDocumentKey] ?? key;
                      return url ? (
                        <a
                          key={key}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full bg-[var(--panel-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-700)] ring-1 ring-[var(--line)] hover:text-[var(--brand-green)]"
                        >
                          {label} ↗
                        </a>
                      ) : (
                        <span
                          key={key}
                          className="rounded-full bg-[var(--panel-muted)] px-2.5 py-1 text-[11px] text-[var(--ink-600)] ring-1 ring-[var(--line)]"
                        >
                          {label} ({doc.name})
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3">
                  <a
                    href={`/admin/financing/${app.id}/download`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[var(--brand-blue)] active:scale-[0.98]"
                  >
                    Download all documents &amp; photos (.zip)
                  </a>
                </div>

                {app.notes && (
                  <p className="mt-3 whitespace-pre-wrap rounded-lg bg-[var(--panel-muted)] p-3 text-[12.5px] leading-5 text-[var(--ink-700)] ring-1 ring-[var(--line)]">
                    {app.notes}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

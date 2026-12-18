import { NextResponse } from "next/server";
import { getSessionUser } from "@/app/lib/dal";
import { createAdminClient } from "@/app/lib/supabase/server";
import { APPLICANT_TYPE_LABELS, FINANCING_DOCUMENT_LABELS, type FinancingDocumentKey } from "@/app/lib/financing";
import type { FinancingApplication } from "@/app/lib/types";

export const dynamic = "force-dynamic";

// Admin-only: export all financing applications as CSV (opens in Excel /
// Google Sheets). Contains personal data (names, BVN/NIN, bank details) —
// generated only for verified admins and never cached.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("financing_applications")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    return NextResponse.json({ error: "Could not export applications" }, { status: 500 });
  }
  const applications = (data ?? []) as FinancingApplication[];

  const columns: Array<[string, (a: FinancingApplication) => string]> = [
    ["Reference", (a) => a.reference_code],
    ["Submitted at", (a) => a.created_at],
    ["Status", (a) => a.status],
    ["Applicant type", (a) => (a.applicant_type ? APPLICANT_TYPE_LABELS[a.applicant_type] : "")],
    ["Full name", (a) => a.full_name],
    ["Email", (a) => a.email],
    ["Phone", (a) => a.phone],
    ["Date of birth", (a) => a.date_of_birth],
    ["NIN", (a) => a.nin ?? ""],
    ["BVN", (a) => a.bvn],
    ["Address", (a) => a.address_line],
    ["City", (a) => a.city],
    ["State", (a) => a.state],
    ["LGA", (a) => a.lga ?? ""],
    ["Installation address", (a) => a.installation_address ?? ""],
    ["Property type", (a) => a.property_type],
    ["System wanted", (a) => a.system_description ?? ""],
    ["Amount requested (NGN)", (a) => String(a.amount_requested_kobo / 100)],
    ["Tenure (months)", (a) => String(a.preferred_tenure_months)],
    ["Down payment (NGN)", (a) => (a.down_payment_kobo === null ? "" : String(a.down_payment_kobo / 100))],
    ["Employment type", (a) => a.employment_type],
    ["Registered business", (a) => a.registered_business_name ?? ""],
    ["Nature of business", (a) => a.nature_of_business ?? ""],
    ["Tax ID / TIN", (a) => a.tax_id_number ?? ""],
    ["Employer", (a) => a.employer_name ?? ""],
    ["Company", (a) => a.company_name ?? ""],
    ["Work email", (a) => a.official_email ?? ""],
    ["Job title", (a) => a.job_title ?? ""],
    ["Monthly income (NGN)", (a) => String(a.monthly_income_kobo / 100)],
    ["Bank name", (a) => a.bank_name ?? ""],
    ["Bank account number", (a) => a.bank_account_number ?? ""],
    ["Guarantor 1 name", (a) => a.guarantor_1_name ?? ""],
    ["Guarantor 1 phone", (a) => a.guarantor_1_phone ?? ""],
    ["Guarantor 1 address", (a) => a.guarantor_1_address ?? ""],
    ["Guarantor 2 name", (a) => a.guarantor_2_name ?? ""],
    ["Guarantor 2 phone", (a) => a.guarantor_2_phone ?? ""],
    ["Guarantor 2 address", (a) => a.guarantor_2_address ?? ""],
    [
      "Uploaded files",
      (a) =>
        Object.entries(a.documents ?? {})
          .map(([key, doc]) => `${FINANCING_DOCUMENT_LABELS[key as FinancingDocumentKey] ?? key}: ${doc.name}`)
          .join("; "),
    ],
    ["Notes", (a) => a.notes ?? ""],
    ["Source", (a) => a.source ?? ""],
  ];

  const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  const rows = [
    columns.map(([label]) => escape(label)).join(","),
    ...applications.map((a) => columns.map(([, get]) => escape(get(a))).join(",")),
  ].join("\r\n");

  return new NextResponse(`\ufeff${rows}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="financing-applications.csv"',
      "Cache-Control": "no-store",
    },
  });
}

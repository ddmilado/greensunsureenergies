import { NextResponse } from "next/server";
import { getSessionUser } from "@/app/lib/dal";
import { createAdminClient } from "@/app/lib/supabase/server";
import { createZip, type ZipEntry } from "@/app/lib/zip";
import {
  APPLICANT_TYPE_LABELS,
  FINANCING_DOCUMENT_LABELS,
  type FinancingDocumentKey,
} from "@/app/lib/financing";
import type { FinancingApplication } from "@/app/lib/types";

export const dynamic = "force-dynamic";

// Admin-only: download everything for one application (all uploaded
// documents and photographs) as a single .zip, plus a plain-text summary
// of the application. Files are streamed from the private
// `financing-documents` bucket with the service-role key — nothing is
// ever exposed via a public URL.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const admin = createAdminClient();
  const { data: app, error } = await admin
    .from("financing_applications")
    .select("*")
    .eq("id", id)
    .single<FinancingApplication>();
  if (error || !app) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const entries: ZipEntry[] = [
    {
      name: "application-summary.txt",
      data: new TextEncoder().encode(applicationSummary(app)),
    },
  ];

  for (const [key, doc] of Object.entries(app.documents ?? {})) {
    const { data: blob, error: downloadError } = await admin.storage
      .from("financing-documents")
      .download(doc.path);
    if (downloadError || !blob) continue;
    const label = FINANCING_DOCUMENT_LABELS[key as FinancingDocumentKey] ?? key;
    const safeName = `${label} - ${doc.name}`.replace(/[/\\]/g, "-");
    entries.push({ name: safeName, data: new Uint8Array(await blob.arrayBuffer()) });
  }

  const zip = createZip(entries);
  return new NextResponse(Buffer.from(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${app.reference_code}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}

function naira(kobo: number | null) {
  return kobo === null ? "—" : `NGN ${(kobo / 100).toLocaleString("en-NG")}`;
}

function applicationSummary(app: FinancingApplication): string {
  const lines: Array<[string, string]> = [
    ["Reference", app.reference_code],
    ["Status", app.status],
    ["Submitted", app.created_at],
    ["Applicant type", app.applicant_type ? APPLICANT_TYPE_LABELS[app.applicant_type] : "—"],
    ["Full name", app.full_name],
    ["Email", app.email],
    ["Phone", app.phone],
    ["Date of birth", app.date_of_birth],
    ["NIN", app.nin ?? "—"],
    ["BVN", app.bvn],
    ["Address", [app.address_line, app.city, app.lga, app.state].filter(Boolean).join(", ")],
    ["City", app.city],
    ["State", app.state],
    ["Installation address", app.installation_address ?? "—"],
    ["Property type", app.property_type],
    ["System wanted", app.system_description ?? "—"],
    ["Amount requested", naira(app.amount_requested_kobo)],
    ["Tenure (months)", String(app.preferred_tenure_months)],
    ["Down payment", naira(app.down_payment_kobo)],
    ["Employment type", app.employment_type.replaceAll("_", " ")],
    ["Registered business", app.registered_business_name ?? "—"],
    ["Nature of business", app.nature_of_business ?? "—"],
    ["Tax ID / TIN", app.tax_id_number ?? "—"],
    ["Employer", app.employer_name ?? "—"],
    ["Company", app.company_name ?? "—"],
    ["Work email", app.official_email ?? "—"],
    ["Job title", app.job_title ?? "—"],
    ["Monthly income", naira(app.monthly_income_kobo)],
    ["Bank", [app.bank_name, app.bank_account_number].filter(Boolean).join(" · ") || "—"],
    ["Guarantor 1", [app.guarantor_1_name, app.guarantor_1_phone, app.guarantor_1_address].filter(Boolean).join(" · ") || "—"],
    ["Guarantor 2", [app.guarantor_2_name, app.guarantor_2_phone, app.guarantor_2_address].filter(Boolean).join(" · ") || "—"],
    ["Notes", app.notes ?? "—"],
    ["Source", app.source ?? "—"],
  ];
  const width = Math.max(...lines.map(([label]) => label.length));
  const body = lines.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join("\n");
  const docs = Object.entries(app.documents ?? {})
    .map(([key, doc]) => {
      const label = FINANCING_DOCUMENT_LABELS[key as FinancingDocumentKey] ?? key;
      return `- ${label}: ${doc.name}`;
    })
    .join("\n");
  return `GREEN SUNSURE — FINANCING APPLICATION\n${"=".repeat(44)}\n\n${body}\n\nUploaded files (${Object.keys(app.documents ?? {}).length}):\n${docs || "- none"}\n`;
}

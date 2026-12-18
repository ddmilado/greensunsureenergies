"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createAdminClient, createServerClient_ } from "../supabase/server";
import { getSessionUser } from "../dal";
import { checkEmailAddress, type EmailCheckResult } from "../email-check";
import {
  APPLICANT_TYPES,
  FINANCING_DOCUMENTS,
  FINANCING_PHOTOS,
  FINANCING_STATUSES,
  FINANCING_TENURES,
  NIGERIAN_STATES,
  type FinancingDocumentKey,
  type FinancingDocumentMeta,
  type FinancingPhotoKey,
} from "../financing";

// ---------- public: submit a financing application ----------
// Rows are written with the service_role client only after this
// validation passes. The financing_applications table deliberately has
// no anon/authenticated RLS policies (it holds BVNs, NINs, bank details
// and document uploads in the private `financing-documents` bucket).

const digitsOnly = (v: unknown) =>
  typeof v === "string" ? v.replace(/[\s-]/g, "") : v;

const emptyToNull = (v: unknown) =>
  v === "" || v === undefined || v === null ? null : v;

const nairaToKobo = (v: unknown) => {
  if (v === "" || v === undefined || v === null) return null;
  if (typeof v === "string") {
    const n = Number(v.replace(/,/g, ""));
    return Number.isFinite(n) ? Math.round(n * 100) : NaN;
  }
  return v;
};

const phoneField = z.preprocess(
  digitsOnly,
  z.string().regex(/^\+?\d{7,15}$/, "Enter a valid phone number we can reach you on."),
);

const FinancingApplicationSchema = z
  .object({
    full_name: z.string().min(2, "Please share your full name as it appears on your BVN/account.").max(120).trim(),
    email: z.email("Enter a valid email address.").trim().toLowerCase(),
    phone: phoneField,
    date_of_birth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth.")
      .refine((v) => {
        const dob = new Date(`${v}T00:00:00`);
        if (Number.isNaN(dob.getTime())) return false;
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
        return age >= 18 && age <= 100;
      }, "You must be 18 or older to apply for financing."),
    applicant_type: z.enum(APPLICANT_TYPES, {
      message: "Choose Business/SME Financing or Salary Earner Financing.",
    }),
    nin: z.preprocess(
      digitsOnly,
      z.string().regex(/^\d{11}$/, "Your NIN must be exactly 11 digits."),
    ),
    bvn: z.preprocess(
      digitsOnly,
      z.string().regex(/^\d{11}$/, "Your BVN must be exactly 11 digits."),
    ),
    address_line: z.string().min(5, "Please share your home address.").max(280).trim(),
    city: z.string().min(2, "Enter your city or town.").max(120).trim(),
    state: z.enum(NIGERIAN_STATES, { message: "Select your state of residence." }),
    lga: z.preprocess(emptyToNull, z.string().max(120).trim().nullable()),
    installation_address: z.preprocess(emptyToNull, z.string().max(500).trim().nullable()),
    property_type: z.enum(["home", "business", "industrial"], {
      message: "Tell us whether this is for a home, business, or industrial site.",
    }),
    system_description: z.preprocess(emptyToNull, z.string().max(500).trim().nullable()),
    amount_requested_ngn: z.preprocess(
      nairaToKobo,
      z.number({ message: "Enter how much you want to finance, in naira." })
        .int("Enter a whole naira amount.")
        .positive("Enter an amount greater than zero.")
        .max(500_000_000_00, "That amount looks too large — please call us to discuss it."),
    ),
    preferred_tenure_months: z.coerce
      .number({ message: "Choose a repayment period." })
      .int()
      .refine((v) => (FINANCING_TENURES as readonly number[]).includes(v), "Choose 12, 18, 24, or 36 months."),
    down_payment_ngn: z.preprocess(
      nairaToKobo,
      z.number().int().min(0).max(500_000_000_00).nullable(),
    ),
    // --- business branch ---
    registered_business_name: z.preprocess(emptyToNull, z.string().max(200).trim().nullable()),
    nature_of_business: z.preprocess(emptyToNull, z.string().max(200).trim().nullable()),
    tax_id_number: z.preprocess(
      // Absent on the salary-earner branch (field not rendered) — treat
      // undefined/blank as null, not as a malformed string.
      (v) => {
        if (v === "" || v === undefined || v === null) return null;
        const digits = digitsOnly(v);
        return typeof digits === "string" && digits === "" ? null : digits;
      },
      z.string().regex(/^\d{10,13}$/, "Enter a valid Tax ID / TIN number.").nullable(),
    ),
    // --- salary-earner branch ---
    employer_name: z.preprocess(emptyToNull, z.string().max(160).trim().nullable()),
    company_name: z.preprocess(emptyToNull, z.string().max(160).trim().nullable()),
    official_email: z.preprocess(
      emptyToNull,
      z.email("Enter a valid official/work email address.").trim().toLowerCase().nullable(),
    ),
    job_title: z.preprocess(emptyToNull, z.string().max(120).trim().nullable()),
    monthly_income_ngn: z.preprocess(
      nairaToKobo,
      z.number({ message: "Enter your monthly income, in naira." })
        .int("Enter a whole naira amount.")
        .positive("Enter an amount greater than zero.")
        .max(100_000_000_00, "Please call us to discuss higher amounts."),
    ),
    // Repayment bank details (required, as in the reference form).
    bank_name: z.string().min(2, "Enter your bank name.").max(120).trim(),
    bank_account_number: z.preprocess(
      digitsOnly,
      z.string().regex(/^\d{10}$/, "Nigerian bank account numbers are 10 digits."),
    ),
    // --- guarantors ---
    guarantor_1_name: z.string().min(2, "Enter Guarantor 1's full name.").max(120).trim(),
    guarantor_1_phone: phoneField,
    guarantor_1_address: z.string().min(5, "Enter Guarantor 1's residential address.").max(500).trim(),
    guarantor_2_name: z.string().min(2, "Enter Guarantor 2's full name.").max(120).trim(),
    guarantor_2_phone: phoneField,
    guarantor_2_address: z.string().min(5, "Enter Guarantor 2's residential address.").max(500).trim(),
    notes: z.preprocess(emptyToNull, z.string().max(2000).trim().nullable()),
    consent: z.literal("on", {
      message: "Please confirm you have read and agree to the data protection policy.",
    }),
    confirm_accuracy: z.literal("on", {
      message: "Please confirm all information and documents provided are accurate and valid.",
    }),
    confirm_additional_documents: z.literal("on", {
      message: "Please confirm you understand we may request additional documents where necessary.",
    }),
    source: z.string().max(80).optional(),
  })
  .refine((v) => v.down_payment_ngn === null || v.down_payment_ngn < v.amount_requested_ngn, {
    message: "Your down payment must be less than the amount you want to finance.",
    path: ["down_payment_ngn"],
  })
  .superRefine((v, ctx) => {
    if (v.applicant_type === "business") {
      if (!v.registered_business_name)
        ctx.addIssue({ code: "custom", path: ["registered_business_name"], message: "Enter your registered business name." });
      if (!v.nature_of_business)
        ctx.addIssue({ code: "custom", path: ["nature_of_business"], message: "Tell us the nature of your business." });
      if (!v.tax_id_number)
        ctx.addIssue({ code: "custom", path: ["tax_id_number"], message: "Enter your Tax Clearance / TIN number." });
    } else {
      if (!v.employer_name)
        ctx.addIssue({ code: "custom", path: ["employer_name"], message: "Enter your employer's name." });
      if (!v.official_email)
        ctx.addIssue({ code: "custom", path: ["official_email"], message: "Enter your official/work email address." });
      if (!v.job_title)
        ctx.addIssue({ code: "custom", path: ["job_title"], message: "Enter your job title/position." });
    }
  });

export type FinancingFormState = {
  errors?: Partial<Record<string, string[]>>;
  message?: string;
  ok?: boolean;
  referenceCode?: string;
};

// ---------- supporting documents & photographs ----------
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);
const ALLOWED_PHOTO_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const PHOTO_KEYS = new Set<string>(FINANCING_PHOTOS.map((p) => p.key));

function isPhotoKey(key: string): key is FinancingPhotoKey {
  return PHOTO_KEYS.has(key);
}

function requiredDocumentKeys(
  applicantType: "business" | "salary_earner",
  opts: { skipProductInvoice?: boolean } = {},
): FinancingDocumentKey[] {
  const common = FINANCING_DOCUMENTS.common.filter(
    (d) => !(opts.skipProductInvoice && d.key === "product_invoice"),
  );
  return [
    ...FINANCING_DOCUMENTS[applicantType].map((d) => d.key),
    ...common.map((d) => d.key),
    ...FINANCING_PHOTOS.map((d) => d.key),
  ] as FinancingDocumentKey[];
}

function validateDocuments(
  formData: FormData,
  applicantType: "business" | "salary_earner",
  opts: { skipProductInvoice?: boolean } = {},
): { files: Map<FinancingDocumentKey, File>; errors: Record<string, string[]> } {
  const files = new Map<FinancingDocumentKey, File>();
  const errors: Record<string, string[]> = {};
  for (const key of requiredDocumentKeys(applicantType, opts)) {
    const photo = isPhotoKey(key);
    const file = formData.get(key);
    if (!(file instanceof File) || file.size === 0) {
      errors[key] = [photo ? "Please upload a clear photograph." : "Please upload this document."];
      continue;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (photo) {
      const mimeLooksImage = file.type === "" || file.type.startsWith("image/");
      if (!ALLOWED_PHOTO_EXTENSIONS.has(ext) || !mimeLooksImage) {
        errors[key] = ["Upload a photograph in JPG, PNG or WebP format."];
        continue;
      }
    } else if (!ALLOWED_EXTENSIONS.has(ext)) {
      errors[key] = ["Upload a PDF, JPG or PNG file."];
      continue;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      errors[key] = ["File must be 10 MB or smaller."];
      continue;
    }
    files.set(key, file);
  }
  return { files, errors };
}

async function uploadDocuments(
  admin: ReturnType<typeof createAdminClient>,
  files: Map<FinancingDocumentKey, File>,
): Promise<Record<string, FinancingDocumentMeta>> {
  const folder = crypto.randomUUID();
  const documents: Record<string, FinancingDocumentMeta> = {};
  for (const [key, file] of files) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
    const path = `financing/${folder}/${key}.${ext}`;
    const { error } = await admin.storage
      .from("financing-documents")
      .upload(path, new Uint8Array(await file.arrayBuffer()), {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
    if (error) throw new Error(error.message);
    documents[key] = { path, name: file.name, size: file.size, type: file.type || ext };
  }
  return documents;
}

/**
 * Live (on-blur) email sanity check for the form: disposable domains,
 * mistyped popular domains and non-existent domains are reported
 * immediately so the applicant can correct them before submitting.
 * Free DNS checks only — proves the domain can receive mail.
 */
export async function checkEmailAction(email: string): Promise<EmailCheckResult> {
  const value = typeof email === "string" ? email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { status: "unknown", message: "" };
  }
  return checkEmailAddress(value);
}

export async function submitFinancingApplicationAction(
  _prev: FinancingFormState | undefined,
  formData: FormData,
): Promise<FinancingFormState> {
  const scalars = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  );
  const parsed = FinancingApplicationSchema.safeParse(scalars);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      // Always surface a visible message: field errors for fields in the
      // unselected applicant branch would otherwise fail silently.
      message: "Please check the highlighted fields and try again.",
    };
  }
  const d = parsed.data;

  // Free existence sanity checks (MX/disposable/typo) on both email
  // fields. Only confident failures block; DNS-inconclusive fails open.
  const emailErrors: Record<string, string[]> = {};
  const emailCheck = await checkEmailAddress(d.email);
  if (emailCheck.status === "invalid") emailErrors.email = [emailCheck.message];
  if (d.official_email) {
    const workCheck = await checkEmailAddress(d.official_email);
    if (workCheck.status === "invalid") emailErrors.official_email = [workCheck.message];
  }
  if (Object.keys(emailErrors).length > 0) {
    return {
      errors: emailErrors,
      message: "Please check your email address and try again.",
    };
  }

  const admin = createAdminClient();

  // Store-checkout financing: when the applicant arrived from checkout
  // with a real order id, the order itself stands in for the product
  // invoice (they have no invoice yet — the order is unpaid).
  const storeOrderIdRaw = formData.get("store_order_id");
  const storeOrderId =
    typeof storeOrderIdRaw === "string" && /^[0-9a-f-]{36}$/i.test(storeOrderIdRaw)
      ? storeOrderIdRaw
      : null;
  let storeOrder: { id: string; total_kobo: number } | null = null;
  if (storeOrderId) {
    const { data } = await admin
      .from("orders")
      .select("id, total_kobo")
      .eq("id", storeOrderId)
      .maybeSingle();
    storeOrder = data ?? null;
  }

  const { files, errors: docErrors } = validateDocuments(formData, d.applicant_type, {
    skipProductInvoice: storeOrder !== null,
  });
  if (Object.keys(docErrors).length > 0) {
    return {
      errors: docErrors,
      message: "Please upload all required documents and photographs (PDF, JPG or PNG, up to 10 MB each).",
    };
  }

  let pagePath: string | null = null;
  let userAgent: string | null = null;
  let userId: string | null = null;
  try {
    const h = await headers();
    pagePath = h.get("referer") ?? h.get("x-pathname") ?? null;
    userAgent = h.get("user-agent") ?? null;
    const sb = await createServerClient_();
    const { data } = await sb.auth.getUser();
    userId = data?.user?.id ?? null;
  } catch {
    // request context is best-effort only
  }

  let documents: Record<string, FinancingDocumentMeta>;
  try {
    documents = await uploadDocuments(admin, files);
  } catch {
    return {
      message:
        "We couldn't upload your documents right now. Please try again, or call us on +234 903 826 0459.",
    };
  }

  const { data: row, error } = await admin
    .from("financing_applications")
    .insert({
      full_name: d.full_name,
      email: d.email,
      phone: d.phone,
      date_of_birth: d.date_of_birth,
      applicant_type: d.applicant_type,
      nin: d.nin,
      bvn: d.bvn,
      address_line: d.address_line,
      city: d.city,
      state: d.state,
      lga: d.lga,
      installation_address: d.installation_address,
      property_type: d.property_type,
      system_description: d.system_description,
      amount_requested_kobo: d.amount_requested_ngn,
      preferred_tenure_months: d.preferred_tenure_months,
      down_payment_kobo: d.down_payment_ngn,
      // Derived from the applicant-type branch chosen above.
      employment_type: d.applicant_type === "business" ? "business_owner" : "employed",
      registered_business_name: d.applicant_type === "business" ? d.registered_business_name : null,
      nature_of_business: d.applicant_type === "business" ? d.nature_of_business : null,
      tax_id_number: d.applicant_type === "business" ? d.tax_id_number : null,
      employer_name: d.applicant_type === "salary_earner" ? d.employer_name : null,
      company_name: d.applicant_type === "salary_earner" ? d.company_name : null,
      official_email: d.applicant_type === "salary_earner" ? d.official_email : null,
      job_title: d.applicant_type === "salary_earner" ? d.job_title : null,
      monthly_income_kobo: d.monthly_income_ngn,
      bank_name: d.bank_name,
      bank_account_number: d.bank_account_number,
      guarantor_1_name: d.guarantor_1_name,
      guarantor_1_phone: d.guarantor_1_phone,
      guarantor_1_address: d.guarantor_1_address,
      guarantor_2_name: d.guarantor_2_name,
      guarantor_2_phone: d.guarantor_2_phone,
      guarantor_2_address: d.guarantor_2_address,
      documents,
      notes: d.notes,
      source: storeOrder ? "store-checkout" : d.source || "financing-form",
      page_path: pagePath,
      meta: {
        user_agent: userAgent,
        store_order: storeOrder
          ? { id: storeOrder.id, total_kobo: storeOrder.total_kobo }
          : null,
        confirmations: {
          data_policy: true,
          accuracy: true,
          additional_documents: true,
          confirmed_at: new Date().toISOString(),
        },
      },
      user_id: userId,
    })
    .select("reference_code")
    .single();

  if (error || !row) {
    await admin.storage
      .from("financing-documents")
      .remove(Object.values(documents).map((doc) => doc.path))
      .catch(() => undefined);
    return {
      message:
        "We couldn't submit your application right now. Please try again in a few minutes, or call us on +234 903 826 0459.",
    };
  }

  revalidatePath("/admin/financing");
  return {
    ok: true,
    referenceCode: row.reference_code as string,
    message:
      "Application received. Our team (and finance partner, where applicable) will review it and contact you on the phone number you gave us.",
  };
}

// ---------- admin: work applications ----------

const FinancingStatusSchema = z.enum(FINANCING_STATUSES);

export async function updateFinancingStatusAction(formData: FormData) {
  const id = formData.get("id");
  const status = formData.get("status");
  if (typeof id !== "string") return;
  const parsed = FinancingStatusSchema.safeParse(status);
  if (!parsed.success) return;
  await ensureAdmin();
  const admin = createAdminClient();
  await admin.from("financing_applications").update({ status: parsed.data }).eq("id", id);
  revalidatePath("/admin/financing");
}

async function ensureAdmin() {
  const u = await getSessionUser();
  if (!u) redirect("/login?next=/admin/financing");
  if (!u.isAdmin) redirect("/account");
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createAdminClient, createServerClient_ } from "../supabase/server";
import { getSessionUser } from "../dal";
import { FINANCING_STATUSES, FINANCING_TENURES, NIGERIAN_STATES } from "../financing";

// ---------- public: submit a financing application ----------
// Rows are written with the service_role client only after this
// validation passes. The financing_applications table deliberately has
// no anon/authenticated RLS policies (it holds BVNs and bank details).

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

const FinancingApplicationSchema = z
  .object({
    full_name: z.string().min(2, "Please share your full name as it appears on your BVN/account.").max(120).trim(),
    email: z.email("Enter a valid email address.").trim().toLowerCase(),
    phone: z.preprocess(
      digitsOnly,
      z.string().regex(/^\+?\d{7,15}$/, "Enter a valid phone number we can reach you on."),
    ),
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
    employment_type: z.enum(["employed", "self_employed", "business_owner", "other"], {
      message: "Tell us how you earn your income.",
    }),
    employer_name: z.preprocess(emptyToNull, z.string().max(160).trim().nullable()),
    job_title: z.preprocess(emptyToNull, z.string().max(120).trim().nullable()),
    monthly_income_ngn: z.preprocess(
      nairaToKobo,
      z.number({ message: "Enter your monthly income, in naira." })
        .int("Enter a whole naira amount.")
        .positive("Enter an amount greater than zero.")
        .max(100_000_000_00, "Please call us to discuss higher amounts."),
    ),
    bank_name: z.preprocess(emptyToNull, z.string().max(120).trim().nullable()),
    bank_account_number: z.preprocess(
      (v) => (typeof v === "string" && v.replace(/[\s-]/g, "") === "" ? null : digitsOnly(v)),
      z.string().regex(/^\d{10}$/, "Nigerian bank account numbers are 10 digits.").nullable(),
    ),
    notes: z.preprocess(emptyToNull, z.string().max(2000).trim().nullable()),
    consent: z.literal("on", {
      message: "Please confirm your consent so we can process your application.",
    }),
    source: z.string().max(80).optional(),
  })
  .refine((v) => v.down_payment_ngn === null || v.down_payment_ngn < v.amount_requested_ngn, {
    message: "Your down payment must be less than the amount you want to finance.",
    path: ["down_payment_ngn"],
  })
  .refine((v) => Boolean(v.bank_name) === Boolean(v.bank_account_number), {
    message: "Share both your bank name and account number, or leave both out for now.",
    path: ["bank_account_number"],
  });

export type FinancingFormState = {
  errors?: Partial<Record<string, string[]>>;
  message?: string;
  ok?: boolean;
  referenceCode?: string;
};

export async function submitFinancingApplicationAction(
  _prev: FinancingFormState | undefined,
  formData: FormData,
): Promise<FinancingFormState> {
  const parsed = FinancingApplicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }
  const d = parsed.data;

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

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("financing_applications")
    .insert({
      full_name: d.full_name,
      email: d.email,
      phone: d.phone,
      date_of_birth: d.date_of_birth,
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
      employment_type: d.employment_type,
      employer_name: d.employer_name,
      job_title: d.job_title,
      monthly_income_kobo: d.monthly_income_ngn,
      bank_name: d.bank_name,
      bank_account_number: d.bank_account_number,
      notes: d.notes,
      source: d.source || "financing-form",
      page_path: pagePath,
      meta: { user_agent: userAgent },
      user_id: userId,
    })
    .select("reference_code")
    .single();

  if (error || !row) {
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

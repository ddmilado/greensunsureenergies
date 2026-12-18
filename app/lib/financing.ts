// Shared financing constants: used by the application form, the
// server action, and the /financing page. Keep the tenure/state values
// in sync with supabase/migrations/0009_financing_applications.sql.

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT - Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo",
  "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export type NigerianState = (typeof NIGERIAN_STATES)[number];

export const FINANCING_TENURES = [12, 18, 24, 36] as const;
export type FinancingTenure = (typeof FINANCING_TENURES)[number];

// Applicant type drives which branch of documents/details the form asks
// for (mirrors the Synafare product-financing form this replaces).
export const APPLICANT_TYPES = ["business", "salary_earner"] as const;
export type ApplicantType = (typeof APPLICANT_TYPES)[number];

export const APPLICANT_TYPE_LABELS: Record<ApplicantType, string> = {
  business: "Business / SME Financing",
  salary_earner: "Salary Earner Financing",
};

// Documents collected per branch, plus the product invoice everyone uploads.
export const FINANCING_DOCUMENTS = {
  business: [
    { key: "cac_certificate", label: "CAC Certificate", hint: "Upload a clear copy of your CAC certificate." },
    { key: "status_report", label: "Status Report", hint: "CAC status report for your business." },
    { key: "tax_clearance_certificate", label: "Tax Clearance / TIN Certificate", hint: "Upload a clear copy of your TIN certificate." },
    { key: "expense_sales_report", label: "Expense & Sales Report", hint: "Upload a clear copy of your expense & sales report." },
  ],
  salary_earner: [
    { key: "employment_letter", label: "Employment / Offer Letter", hint: "Upload your employment or offer letter." },
  ],
  common: [
    { key: "bank_statement", label: "Bank Statement of Account (Last 6 months)", hint: "Upload a clear copy of your last 6 months' bank statement." },
    { key: "utility_bill", label: "Utility Bill", hint: "Recent utility bill for your address." },
    { key: "valid_id", label: "Valid Means of Identification", hint: "National ID, driver's licence, voter's card, or international passport." },
    { key: "product_invoice", label: "Product Invoice", hint: "Attach the product invoice (PDF or image)." },
  ],
} as const;

// Photographs (image-only uploads): the applicant's own photo and each
// guarantor's photo. Stored alongside the documents in the same
// private bucket / `documents` jsonb column.
export const FINANCING_PHOTOS = [
  { key: "applicant_photo", label: "Your Photograph", hint: "Clear, recent passport-style photo of you (face clearly visible)." },
  { key: "guarantor_1_photo", label: "Guarantor 1's Photograph", hint: "Clear, recent photo of Guarantor 1 (face clearly visible)." },
  { key: "guarantor_2_photo", label: "Guarantor 2's Photograph", hint: "Clear, recent photo of Guarantor 2 (face clearly visible)." },
] as const;

export type FinancingPhotoKey = (typeof FINANCING_PHOTOS)[number]["key"];

export type FinancingDocumentKey =
  | (typeof FINANCING_DOCUMENTS.business)[number]["key"]
  | (typeof FINANCING_DOCUMENTS.salary_earner)[number]["key"]
  | (typeof FINANCING_DOCUMENTS.common)[number]["key"]
  | FinancingPhotoKey;

export const FINANCING_DOCUMENT_LABELS: Record<FinancingDocumentKey, string> = Object.fromEntries(
  [
    ...FINANCING_DOCUMENTS.business,
    ...FINANCING_DOCUMENTS.salary_earner,
    ...FINANCING_DOCUMENTS.common,
    ...FINANCING_PHOTOS,
  ].map((d) => [d.key, d.label]),
) as Record<FinancingDocumentKey, string>;

export type FinancingDocumentMeta = { path: string; name: string; size: number; type: string };

export const FINANCING_STATUSES = [
  "new",
  "under_review",
  "contacted",
  "approved",
  "declined",
] as const;
export type FinancingStatus = (typeof FINANCING_STATUSES)[number];

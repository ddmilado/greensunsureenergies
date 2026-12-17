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

export const FINANCING_STATUSES = [
  "new",
  "under_review",
  "contacted",
  "approved",
  "declined",
] as const;
export type FinancingStatus = (typeof FINANCING_STATUSES)[number];

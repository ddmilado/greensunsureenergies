import "server-only";

// Server-side reader for Vercel Web Analytics.
// Docs: https://vercel.com/docs/analytics/web-analytics-api
// Requires a read-only Vercel access token plus the project ID. On Vercel,
// VERCEL_PROJECT_ID is provided automatically; the token is not.

const API = "https://api.vercel.com";

export type AnalyticsRange = 7 | 30 | 90;

export const ANALYTICS_RANGES: AnalyticsRange[] = [7, 30, 90];

export type TrafficPoint = {
  date: string;
  pageviews: number;
  visitors: number;
};

export type TrafficRow = {
  label: string;
  pageviews: number;
  visitors: number;
};

export type VercelAnalytics =
  | { configured: false }
  | { configured: true; error: string }
  | {
      configured: true;
      error?: undefined;
      range: AnalyticsRange;
      since: string;
      until: string;
      totals: { pageviews: number; visitors: number };
      daily: TrafficPoint[];
      topPages: TrafficRow[];
      countries: TrafficRow[];
      devices: TrafficRow[];
      referrers: TrafficRow[];
    };

export type VercelAnalyticsData = Extract<VercelAnalytics, { configured: true; range: AnalyticsRange }>;

function credentials() {
  const token = process.env.VERCEL_ACCESS_TOKEN || process.env.VERCEL_TOKEN;
  const projectId =
    process.env.VERCEL_ANALYTICS_PROJECT_ID ||
    process.env.VERCEL_PROJECT_ID ||
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_ID;
  const team = process.env.VERCEL_TEAM_ID || process.env.VERCEL_TEAM_SLUG;
  return { token, projectId, team };
}

export function isVercelAnalyticsConfigured() {
  const { token, projectId } = credentials();
  return Boolean(token && projectId);
}

type Json = Record<string, unknown>;

async function query(
  path: string,
  params: Record<string, string | string[]>,
  credentials: { token: string; team?: string },
) {
  const url = new URL(path, API);
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      // OpenAPI arrays are form/exploded, i.e. `by=day&by=country`.
      value.forEach((item) => url.searchParams.append(key, item));
    } else {
      url.searchParams.set(key, value);
    }
  });
  if (credentials.team) {
    // Team IDs look like `team_...`; anything else is treated as a slug.
    url.searchParams.set(credentials.team.startsWith("team_") ? "teamId" : "slug", credentials.team);
  }

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${credentials.token}` },
    // Analytics data is aggregated; a short cache keeps admin navigation fast
    // without hitting the API on every render.
    next: { revalidate: 300 },
    // Never let a slow Vercel API hold a dashboard render open.
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message || `Vercel API responded with ${response.status}`);
  }

  return (await response.json()) as { data?: unknown };
}

function toRows(data: unknown, key: string, limit = 6): TrafficRow[] {
  if (!Array.isArray(data)) return [];
  return data
    .map((row) => {
      const item = row as Json;
      return {
        label: String(item[key] ?? "Unknown"),
        pageviews: Number(item.pageviews ?? 0),
        visitors: Number(item.visitors ?? 0),
      };
    })
    .filter((row) => row.pageviews > 0 || row.visitors > 0)
    .sort((a, b) => b.pageviews - a.pageviews)
    .slice(0, limit);
}

export async function getVercelAnalytics(range: AnalyticsRange = 30): Promise<VercelAnalytics> {
  const { token, projectId, team } = credentials();
  if (!token || !projectId) return { configured: false };

  const until = new Date();
  const since = new Date(until.getTime() - range * 86_400_000);
  const shared = {
    projectId,
    since: since.toISOString().slice(0, 10),
    until: until.toISOString().slice(0, 10),
  };
  const auth = { token, team };

  try {
    const [count, daily, pages, countries, devices, referrers] = await Promise.all([
      query("/v1/query/web-analytics/visits/count", shared, auth),
      query("/v1/query/web-analytics/visits/aggregate", { ...shared, by: ["day"] }, auth),
      query("/v1/query/web-analytics/visits/aggregate", { ...shared, by: ["requestPath"], limit: "10" }, auth),
      query("/v1/query/web-analytics/visits/aggregate", { ...shared, by: ["country"], limit: "6" }, auth),
      query("/v1/query/web-analytics/visits/aggregate", { ...shared, by: ["deviceType"] }, auth),
      query("/v1/query/web-analytics/visits/aggregate", { ...shared, by: ["referrerHostname"], limit: "6" }, auth),
    ]);

    const totalsRow = (count.data ?? {}) as Json;
    const dailyRows = Array.isArray(daily.data) ? daily.data : [];

    return {
      configured: true,
      range,
      since: shared.since,
      until: shared.until,
      totals: {
        pageviews: Number(totalsRow.pageviews ?? 0),
        visitors: Number(totalsRow.visitors ?? 0),
      },
      daily: dailyRows.map((row) => {
        const item = row as Json;
        return {
          date: String(item.timestamp ?? ""),
          pageviews: Number(item.pageviews ?? 0),
          visitors: Number(item.visitors ?? 0),
        };
      }),
      topPages: toRows(pages.data, "requestPath", 8),
      countries: toRows(countries.data, "country"),
      devices: toRows(devices.data, "deviceType"),
      referrers: toRows(referrers.data, "referrerHostname"),
    };
  } catch (error) {
    return {
      configured: true,
      error: error instanceof Error ? error.message : "Could not load Vercel Analytics.",
    };
  }
}

export function analyticsRange(value: string | string[] | undefined): AnalyticsRange {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return ANALYTICS_RANGES.includes(parsed as AnalyticsRange) ? (parsed as AnalyticsRange) : 30;
}

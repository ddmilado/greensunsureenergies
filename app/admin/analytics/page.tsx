import Link from "next/link";
import {
  ANALYTICS_RANGES,
  analyticsRange,
  getVercelAnalytics,
  type AnalyticsRange,
} from "@/app/lib/vercel-analytics";
import { AdminHeader, Panel } from "../AdminUI";
import { AnalyticsSetup, TrafficChart, TrafficRowList } from "../AnalyticsPanels";

export const metadata = { title: "Admin · Analytics | Green Sunsure" };
export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("en-NG");

function rangeLabel(range: AnalyticsRange) {
  if (range === 7) return "Last 7 days";
  if (range === 90) return "Last 90 days";
  return "Last 30 days";
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const range = analyticsRange(params.range);
  const data = await getVercelAnalytics(range);

  const selector = (
    <div className="flex items-center gap-1 rounded-lg bg-[var(--panel)] p-0.5 ring-1 ring-[var(--line)]">
      {ANALYTICS_RANGES.map((option) => (
        <Link
          key={option}
          href={`/admin/analytics?range=${option}`}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
            option === range
              ? "bg-[var(--surface)] text-white"
              : "text-[var(--ink-600)] hover:bg-[var(--panel-muted)] hover:text-[var(--ink-950)]"
          }`}
        >
          {option}d
        </Link>
      ))}
    </div>
  );

  if (!data.configured) {
    return (
      <div>
        <AdminHeader eyebrow="Insights" title="Analytics" description="Traffic and content performance from Vercel." action={selector} />
        <div className="mt-4">
          <AnalyticsSetup />
        </div>
      </div>
    );
  }

  if (!("range" in data)) {
    return (
      <div>
        <AdminHeader eyebrow="Insights" title="Analytics" description="Traffic and content performance from Vercel." action={selector} />
        <div className="mt-4 grid gap-4">
          <Panel title="Analytics unavailable" hint="The Vercel API rejected the request">
            <div className="p-4">
              <p className="text-[12.5px] leading-5 text-[var(--ink-600)]">{data.error}</p>
              <p className="mt-2 text-[11px] leading-5 text-[var(--ink-300)]">
                Check that the token is valid, has access to this project, and that Web Analytics is enabled.
              </p>
            </div>
          </Panel>
          <AnalyticsSetup />
        </div>
      </div>
    );
  }

  const viewsPerVisitor = data.totals.visitors
    ? (data.totals.pageviews / data.totals.visitors).toFixed(1)
    : "—";
  const busiest = data.daily.reduce(
    (best, point) => (point.pageviews > best.pageviews ? point : best),
    data.daily[0] ?? { date: "", pageviews: 0, visitors: 0 },
  );
  const busiestLabel = busiest.date
    ? new Date(busiest.date).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
    : "—";

  const kpis = [
    { label: "Page views", value: number.format(data.totals.pageviews), hint: rangeLabel(data.range) },
    { label: "Visitors", value: number.format(data.totals.visitors), hint: "Unique visitors" },
    { label: "Views / visitor", value: viewsPerVisitor, hint: "Pages per session" },
    { label: "Busiest day", value: busiestLabel, hint: `${number.format(busiest.pageviews)} views` },
  ];

  return (
    <div>
      <AdminHeader
        eyebrow="Insights"
        title="Analytics"
        description={`${rangeLabel(data.range)} · ${data.since} to ${data.until}`}
        action={selector}
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-600)]">{kpi.label}</p>
            <p className="tnum mt-2 text-2xl font-semibold tracking-[-0.035em] text-[var(--ink-950)]">{kpi.value}</p>
            <p className="mt-0.5 text-[11px] text-[var(--ink-300)]">{kpi.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <Panel
          title="Traffic"
          hint="Page views per day · Vercel Web Analytics (cached 5 min)"
          action={
            <Link
              href="https://vercel.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-semibold text-[var(--brand-blue)] hover:underline"
            >
              Open Vercel ↗
            </Link>
          }
        >
          <div className="p-4">
            <TrafficChart daily={data.daily} className="h-40" />
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Top pages" hint="By page views">
          <TrafficRowList rows={data.topPages} />
        </Panel>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Panel title="Countries" hint="Where visitors are">
            <TrafficRowList rows={data.countries} />
          </Panel>
          <Panel title="Devices & referrers" hint="How people arrive">
            <div className="divide-y divide-[var(--line)]">
              <TrafficRowList title="Devices" rows={data.devices} />
              <TrafficRowList title="Referrers" rows={data.referrers} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

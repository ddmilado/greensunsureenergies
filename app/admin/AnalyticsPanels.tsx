import Link from "next/link";
import type { VercelAnalytics } from "@/app/lib/vercel-analytics";

const number = new Intl.NumberFormat("en-NG");

function dayLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function Visitors({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="tnum whitespace-nowrap text-[10.5px] text-[var(--ink-300)]">
      {number.format(value)} visitors
    </span>
  );
}

export function TrafficChart({
  daily,
  className = "h-28",
}: {
  daily: { date: string; pageviews: number; visitors: number }[];
  className?: string;
}) {
  if (daily.length === 0) {
    return (
      <div className={`${className} grid place-items-center rounded-lg bg-[var(--panel-muted)] text-[11px] text-[var(--ink-300)]`}>
        No traffic recorded in this range yet.
      </div>
    );
  }

  const max = Math.max(...daily.map((point) => point.pageviews), 1);

  return (
    <div>
      <div className={`${className} flex items-end gap-[3px]`} aria-hidden="true">
        {daily.map((point) => {
          const height = Math.max((point.pageviews / max) * 100, 2);
          return (
            <div
              key={point.date}
              className="group relative flex h-full min-w-0 flex-1 items-end"
              title={`${dayLabel(point.date)} — ${number.format(point.pageviews)} views · ${number.format(point.visitors)} visitors`}
            >
              <span
                className="w-full rounded-t-[3px] bg-[var(--brand-green)]/25 transition-colors group-hover:bg-[var(--brand-green)]"
                style={{ height: `${height}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--ink-300)]">
        <span>{dayLabel(daily[0].date)}</span>
        <span>{dayLabel(daily[daily.length - 1].date)}</span>
      </div>
    </div>
  );
}

export function TrafficSummary({ data, href = "/admin/analytics" }: { data: VercelAnalytics; href?: string }) {
  if (!data.configured) {
    return (
      <div className="p-4">
        <p className="text-[13px] text-[var(--ink-600)]">
          Connect Vercel Web Analytics to see page views, visitors, and top pages here.
        </p>
        <Link
          href={href}
          className="mt-2 inline-flex text-[12px] font-semibold text-[var(--brand-blue)] hover:underline"
        >
          View setup steps →
        </Link>
      </div>
    );
  }

  if (!("range" in data)) {
    return (
      <div className="p-4">
        <p className="text-[13px] text-[var(--ink-600)]">Analytics is connected but could not be loaded right now.</p>
        <p className="mt-1 text-[11px] text-[var(--ink-300)]">{data.error}</p>
        <Link href={href} className="mt-2 inline-flex text-[12px] font-semibold text-[var(--brand-blue)] hover:underline">
          Open analytics →
        </Link>
      </div>
    );
  }

  const viewsPerVisitor = data.totals.visitors
    ? (data.totals.pageviews / data.totals.visitors).toFixed(1)
    : "—";

  return (
    <div className="p-4">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-300)]">Views</p>
          <p className="tnum mt-1 text-xl font-semibold tracking-[-0.03em] text-[var(--ink-950)]">
            {number.format(data.totals.pageviews)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-300)]">Visitors</p>
          <p className="tnum mt-1 text-xl font-semibold tracking-[-0.03em] text-[var(--ink-950)]">
            {number.format(data.totals.visitors)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-300)]">Views / visitor</p>
          <p className="tnum mt-1 text-xl font-semibold tracking-[-0.03em] text-[var(--ink-950)]">{viewsPerVisitor}</p>
        </div>
      </div>

      <div className="mt-4">
        <TrafficChart daily={data.daily} />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-2.5 text-[11px] text-[var(--ink-300)]">
        <span>
          {dayLabel(data.since)} – {dayLabel(data.until)}
        </span>
        <Link href={href} className="font-semibold text-[var(--brand-blue)] hover:underline">
          Full report →
        </Link>
      </div>
    </div>
  );
}

export function TrafficRowList({
  title,
  rows,
  empty = "No data yet.",
}: {
  title?: string;
  rows: { label: string; pageviews: number; visitors: number }[];
  empty?: string;
}) {
  return (
    <div className="p-4">
      {title && (
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-300)]">{title}</p>
      )}
      {rows.length === 0 ? (
        <p className={`text-[12px] text-[var(--ink-300)] ${title ? "mt-3" : ""}`}>{empty}</p>
      ) : (
        <ul className={`space-y-2 ${title ? "mt-2.5" : ""}`}>
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 text-[12px]">
              <span className="min-w-0 truncate text-[var(--ink-700)]" title={row.label}>
                {row.label === "/" ? "Home" : row.label}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="tnum font-semibold text-[var(--ink-950)]">{number.format(row.pageviews)}</span>
                <Visitors value={row.visitors} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AnalyticsSetup() {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
      <h2 className="text-[13px] font-semibold text-[var(--ink-950)]">Connect Vercel Web Analytics</h2>
      <p className="mt-1 max-w-xl text-[12px] leading-5 text-[var(--ink-600)]">
        Vercel already collects traffic through <code className="rounded bg-[var(--panel-muted)] px-1 py-0.5 text-[11px]">@vercel/analytics</code>.
        Add a read-only access token and project ID so this dashboard can query it.
      </p>
      <ol className="mt-4 grid gap-2 text-[12px] leading-5 text-[var(--ink-600)]">
        <li>
          <span className="font-semibold text-[var(--ink-950)]">1.</span> Enable Web Analytics for the project in Vercel.
        </li>
        <li>
          <span className="font-semibold text-[var(--ink-950)]">2.</span> Create an access token under Account → Tokens.
        </li>
        <li>
          <span className="font-semibold text-[var(--ink-950)]">3.</span> Set these environment variables, then redeploy:
        </li>
      </ol>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-[var(--surface)] p-3 text-[11px] leading-5 text-white/80">
{`VERCEL_ACCESS_TOKEN=...
VERCEL_PROJECT_ID=prj_...
# Only for team-owned projects:
VERCEL_TEAM_ID=team_...`}
      </pre>
      <p className="mt-3 text-[11px] text-[var(--ink-300)]">
        The token stays on the server — it is only used by the admin dashboard.
      </p>
    </div>
  );
}

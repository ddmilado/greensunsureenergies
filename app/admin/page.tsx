import Link from "next/link";
import { Suspense } from "react";
import { formatNGN } from "@/app/lib/format";
import { adminListProducts, listLeads, listPosts, listProjects, adminListOrders } from "@/app/lib/dal";
import { getVercelAnalytics } from "@/app/lib/vercel-analytics";
import { AdminHeader, StatCard, Panel, LeadPill, type Stat } from "./AdminUI";
import { TrafficSummary } from "./AnalyticsPanels";

export const metadata = { title: "Admin overview | Green Sunsure" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [products, projects, posts, leads, orders] = await Promise.all([
    adminListProducts(),
    listProjects({ limit: 50 }),
    listPosts({ limit: 50 }),
    listLeads(),
    adminListOrders().catch(() => []),
  ]);

  const newLeads = leads.filter((l) => l.status === "new").length;
  const messages = leads.filter((l) => l.kind !== "quote").length;
  const pendingOrders = (orders as any[]).filter((o) => o.status === "pending").length;
  const revenue = (orders as any[])
    .filter((o) => o.status === "paid" || o.status === "delivered" || o.status === "shipped")
    .reduce((a, o) => a + (o.total_kobo ?? 0), 0);
  const paidCount = (orders as any[]).filter((o) => ["paid", "delivered", "shipped"].includes(o.status)).length;
  const liveProducts = products.filter((p: any) => p.active).length;
  const avgOrder = paidCount > 0 ? Math.round(revenue / paidCount) : 0;

  const today = new Date().toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const stats: Stat[] = [
    {
      label: "Revenue",
      value: formatNGN(revenue),
      href: "/admin/orders",
      icon: "revenue",
      hint: `${paidCount} paid order${paidCount === 1 ? "" : "s"} · avg ${formatNGN(avgOrder)}`,
      accent: "lime",
    },
    {
      label: "Pending orders",
      value: pendingOrders,
      href: "/admin/orders",
      icon: "orders",
      hint: pendingOrders > 0 ? "Waiting on payment or follow-up" : "All caught up",
      accent: pendingOrders > 0 ? "amber" : "plain",
    },
    {
      label: "New leads",
      value: newLeads,
      href: "/admin/leads",
      icon: "leads",
      hint: `${leads.length} in the pipeline`,
      accent: newLeads > 0 ? "lime" : "plain",
    },
    {
      label: "Live products",
      value: liveProducts,
      href: "/admin/products",
      icon: "products",
      hint: `${products.length - liveProducts} hidden from the store`,
      accent: "plain",
    },
  ];

  const content = [
    { label: "Projects", value: projects.length, href: "/admin/projects", hint: `${projects.filter((p) => p.featured).length} featured` },
    { label: "Blog posts", value: posts.length, href: "/admin/posts", hint: "Published & drafts" },
    { label: "Messages", value: messages, href: "/admin/messages", hint: "Contact & support" },
    { label: "Categories", value: "→", href: "/admin/others", hint: "Store filters" },
  ];

  const quickActions = [
    { href: "/admin/products/new", label: "Add product" },
    { href: "/admin/projects/new", label: "Publish project" },
    { href: "/admin/posts/new", label: "Write a post" },
    { href: "/admin/leads", label: "Review leads" },
  ];

  return (
    <div>
      <AdminHeader
        eyebrow="Green Sunsure"
        title="Overview"
        description="Store, pipeline, and site performance at a glance."
        action={
          <span className="tnum inline-flex items-center rounded-lg bg-[var(--panel)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-600)] ring-1 ring-[var(--line)]">
            {today}
          </span>
        }
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Panel
          title="Site traffic"
          hint="Last 30 days · Vercel Web Analytics"
          action={
            <Link href="/admin/analytics" className="text-[11px] font-semibold text-[var(--brand-blue)] hover:underline">
              Full report →
            </Link>
          }
        >
          <Suspense
            fallback={
              <div className="grid gap-2 p-4" aria-hidden>
                <div className="h-16 animate-pulse rounded-lg bg-[var(--panel-muted)]" />
                <div className="h-20 animate-pulse rounded-lg bg-[var(--panel-muted)]" />
              </div>
            }
          >
            <TrafficPanel />
          </Suspense>
        </Panel>

        <Panel title="Quick actions" hint="Start something">
          <div className="grid gap-1.5 p-4">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--panel-muted)] px-3 py-2.5 text-[12.5px] font-medium text-[var(--ink-700)] transition hover:border-[var(--brand-green)]/40 hover:bg-[var(--panel)] hover:text-[var(--ink-950)]"
              >
                {action.label}
                <span className="text-[var(--ink-300)] transition group-hover:translate-x-0.5 group-hover:text-[var(--brand-blue)]" aria-hidden>
                  →
                </span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Panel
          title="Latest leads"
          hint="Newest enquiries first"
          action={
            <Link href="/admin/leads" className="text-[11px] font-semibold text-[var(--brand-blue)] hover:underline">
              View all →
            </Link>
          }
        >
          <ul className="divide-y divide-[var(--line)]">
            {leads.slice(0, 5).map((lead) => (
              <li key={lead.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-[var(--ink-950)]">{lead.name ?? "(no name)"}</p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--ink-600)]">
                    <span className="capitalize">{lead.kind}</span>
                    {" · "}
                    {lead.phone ?? lead.email ?? "—"}
                  </p>
                </div>
                <LeadPill status={lead.status} />
              </li>
            ))}
            {leads.length === 0 && (
              <li className="px-4 py-8 text-center text-[12px] text-[var(--ink-600)]">
                No leads yet — contact form submissions land here.
              </li>
            )}
          </ul>
        </Panel>

        <Panel title="Content" hint="Catalog and publishing">
          <ul className="divide-y divide-[var(--line)]">
            {content.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-[var(--panel-muted)]"
                >
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-medium text-[var(--ink-950)]">{item.label}</span>
                    <span className="block text-[11px] text-[var(--ink-300)]">{item.hint}</span>
                  </span>
                  <span className="tnum shrink-0 text-[13px] font-semibold text-[var(--ink-700)]">{item.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

// Streamed separately so a slow (or unconfigured) Vercel API never delays the
// rest of the dashboard.
async function TrafficPanel() {
  const traffic = await getVercelAnalytics(30);
  return <TrafficSummary data={traffic} />;
}

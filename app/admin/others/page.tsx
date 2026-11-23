import Link from "next/link";
import { listCategories } from "@/app/lib/dal";
import { AdminHeader, Panel } from "../AdminUI";

export const metadata = { title: "Admin · Categories | Green Sunsure" };
export const dynamic = "force-dynamic";

const actions = [
  { href: "/admin/products/new", label: "Add product" },
  { href: "/admin/projects/new", label: "Add project" },
  { href: "/admin/posts/new", label: "Add blog post" },
];

export default async function AdminOthersPage() {
  const categories = await listCategories();
  return (
    <div>
      <AdminHeader
        eyebrow="Workspace"
        title="Categories"
        description="Store categories, settings, and quick links."
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Categories" hint="Store filter groups">
          <ul className="divide-y divide-[var(--line)]">
            {categories.map((c: any) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <span className="text-[12.5px] font-medium text-[var(--ink-950)]">{c.name}</span>
                <span className="truncate font-mono text-[10.5px] text-[var(--ink-300)]">{c.slug}</span>
              </li>
            ))}
            {categories.length === 0 && (
              <li className="px-4 py-8 text-center text-[12px] text-[var(--ink-600)]">No categories yet.</li>
            )}
          </ul>
        </Panel>

        <Panel title="Quick actions" hint="Create content">
          <div className="grid gap-1.5 p-4">
            {actions.map((action) => (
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
            <div className="mt-1 rounded-lg bg-[var(--panel-muted)] p-3 text-[11px] leading-5 text-[var(--ink-600)] ring-1 ring-[var(--line)]">
              <p className="font-semibold text-[var(--ink-950)]">Tip</p>
              <p className="mt-0.5">Manage prices and images under Products. Order statuses update in Orders.</p>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

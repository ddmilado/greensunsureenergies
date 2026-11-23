import Link from "next/link";
import { getSessionUser } from "@/app/lib/dal";
import { redirect } from "next/navigation";
import { AdminNav } from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) redirect("/account");

  const initials = (user.fullName ?? user.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-3 pb-12 pt-4 md:flex-row md:gap-6 md:px-6 md:pt-6">
        <aside className="md:w-[216px] md:shrink-0">
          <div className="rounded-2xl bg-[var(--surface)] px-3 py-3.5 text-white md:sticky md:top-6">
            <Link
              href="/account"
              className="flex items-center gap-2.5 rounded-lg bg-white/[0.06] p-2 ring-1 ring-white/10 transition hover:bg-white/[0.1]"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--solar-lime)] text-[11px] font-bold text-[var(--ink-950)]">
                {initials || "A"}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-semibold leading-4">{user.fullName}</span>
                <span className="block truncate text-[10.5px] leading-4 text-white/45">{user.email}</span>
              </span>
              <span className="ml-auto hidden rounded-full bg-[var(--solar-lime)]/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-[var(--solar-lime)] ring-1 ring-[var(--solar-lime)]/40 md:inline-block">
                Admin
              </span>
            </Link>

            <div className="mt-3">
              <AdminNav />
            </div>

            <div className="mt-3 hidden border-t border-white/10 pt-2.5 md:block">
              <Link
                href="/"
                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white/45 transition hover:bg-white/[0.06] hover:text-white"
              >
                View public site
                <span aria-hidden>↗</span>
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-4">{children}</main>
      </div>
    </div>
  );
}

import { listLeads } from "@/app/lib/dal";
import { AdminHeader, AdminEmpty, Panel } from "../AdminUI";

export const metadata = { title: "Admin · Messages | Green Sunsure" };
export const dynamic = "force-dynamic";

const fmt = (v: string) => {
  try {
    return new Date(v).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return v;
  }
};

export default async function AdminMessagesPage() {
  const leads = await listLeads();
  const messages = leads.filter((l) => l.kind === "contact" || l.kind === "support");
  return (
    <div>
      <AdminHeader
        eyebrow="Inbox"
        title="Messages"
        description="Contact and support notes from the website forms."
      />

      <div className="mt-4">
        {messages.length === 0 ? (
          <Panel>
            <AdminEmpty
              title="No messages yet"
              body="General contact-form and support messages will appear here."
            />
          </Panel>
        ) : (
          <div className="grid gap-3">
            {messages.map((lead) => (
              <article
                key={lead.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 transition hover:border-[var(--brand-green)]/30"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-600)]">
                    {lead.kind} · {lead.status}
                  </p>
                  <p className="tnum text-[10.5px] text-[var(--ink-300)]">{fmt(lead.created_at)}</p>
                </div>
                <h2 className="mt-1 text-[13.5px] font-semibold text-[var(--ink-950)]">{lead.name ?? "(no name)"}</h2>
                <p className="text-[12px] text-[var(--ink-600)]">{lead.email ?? lead.phone ?? "—"}</p>
                {lead.message && (
                  <p className="mt-3 whitespace-pre-wrap rounded-lg bg-[var(--panel-muted)] p-3 text-[12.5px] leading-5 text-[var(--ink-700)] ring-1 ring-[var(--line)]">
                    {lead.message}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import MessageActions from "@/components/portal/MessageActions";
import { Mail } from "lucide-react";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, EmptyState, FilterTabs } from "@/components/dash/Table";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function AdminMessages({ searchParams }: { searchParams: { show?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const all = searchParams.show === "all";
  const [rows, open, total] = await Promise.all([
    db.contactMessage.findMany({ where: all ? {} : { handledAt: null }, orderBy: [{ handledAt: "asc" }, { id: "desc" }], take: 100 }),
    db.contactMessage.count({ where: { handledAt: null } }),
    db.contactMessage.count(),
  ]);
  const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
  return (
    <div className="space-y-4">
      <PageHeader title="Messages" description="From the Contact form and shoppers' support requests. Reply by email or phone, then mark it handled." />
      <FilterTabs label="Filter messages" items={[{ key: "open", label: "Unanswered", href: "/admin/messages", count: open, active: !all, alert: true }, { key: "all", label: "All", href: "/admin/messages?show=all", count: total, active: all }]} />
      <ul className="space-y-3">
        {rows.map((m) => (
          <li key={m.id} className={`rounded-2xl border border-dash-line bg-dash-surface p-5 shadow-dash-xs ${m.handledAt ? "opacity-75" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-[13px] font-extrabold text-dash-accent">{m.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0 text-[13px]"><p className="flex flex-wrap items-center gap-2"><b className="text-[14px]">{m.name}</b>{m.handledAt ? <Badge tone="success">Handled</Badge> : <Badge tone="warning">New</Badge>}</p><p className="truncate text-dash-muted"><a href={`mailto:${m.email}`}>{m.email}</a>{m.phone ? <> · {m.phone}</> : null} · {when(m.createdAt)}</p></div>
              </div>
              <MessageActions id={m.id} handled={!!m.handledAt} />
            </div>
            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-dash-subtle/60 p-3 text-[14px] leading-6">{m.message}</p>
          </li>
        ))}
      </ul>
      {rows.length === 0 ? <div className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs"><EmptyState icon={Mail} title={all ? "No messages yet" : "You're all caught up"} text={all ? undefined : "New messages from the Contact form will show up here."} /></div> : null}
    </div>
  );
}

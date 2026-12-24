import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import MessageActions from "@/components/portal/MessageActions";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function AdminMessages() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const rows = await db.contactMessage.findMany({ orderBy: [{ handledAt: "asc" }, { id: "desc" }], take: 100 });
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Messages</h1>
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={`rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 ${m.handledAt ? "opacity-70" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="text-[13px]"><b>{m.name}</b> · <a href={`mailto:${m.email}`}>{m.email}</a>{m.phone ? <> · {m.phone}</> : null}<div className="text-dash-muted">{m.createdAt.toLocaleString("en-GB")}</div></div>
              <MessageActions id={m.id} handled={!!m.handledAt} />
            </div>
            <p className="mt-3 whitespace-pre-wrap text-[14px] leading-6">{m.message}</p>
          </article>
        ))}
        {rows.length === 0 ? <p className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-10 text-center text-dash-muted">No messages yet.</p> : null}
      </div>
    </div>
  );
}

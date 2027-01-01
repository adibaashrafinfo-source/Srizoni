import { MessageSquare } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import PageHeader from "@/components/dash/PageHeader";
import TestSms from "@/components/portal/TestSms";
import { Badge, EmptyState, Pager, pageOf, urlWith } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import { courierSetup } from "@/lib/courier";
import { smsReady } from "@/lib/sms";

export const metadata = { title: "Courier & SMS" };
const PER = 20;
const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });

// Shows only which settings exist, never their values: keys stay in the hosting panel.
export default async function Integrations({ searchParams }: { searchParams: { page?: string } }) {
  await requireAdmin();
  const page = pageOf(searchParams.page);
  const [log, total] = await Promise.all([
    db.smsLog.findMany({ orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.smsLog.count(),
  ]);
  const services = [...courierSetup(), { id: "sms", name: "SMS (sms.net.bd)", env: ["SMS_API_KEY"], missing: smsReady() ? [] : ["SMS_API_KEY"], ready: smsReady() }];
  return (
    <div className="space-y-4">
      <PageHeader title="Courier & SMS" description="Courier booking and order text messages. Add the keys as environment variables in your hosting panel, then restart the site." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {services.map((s) => (
          <li key={s.id} className={`${card} p-4`}>
            <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-extrabold">{s.name}</h2><Badge tone={s.ready ? "success" : "muted"}>{s.ready ? "Set up" : "Not set up"}</Badge></div>
            {s.ready ? <p className="mt-2 text-[13px] text-dash-muted">{s.id === "sms" ? "Shoppers get an SMS when they order and when the parcel moves." : "Appears under “Book courier” for parcels at a hub."}</p>
              : <p className="mt-2 text-[13px] text-dash-muted">Missing: {s.missing.map((k) => <code key={k} className="mr-1.5 inline-block rounded bg-dash-subtle px-1.5 py-0.5 text-[12px] text-dash-ink">{k}</code>)}</p>}
          </li>
        ))}
      </ul>
      <section className={`${card} p-5`} aria-labelledby="sms-log">
        <h2 id="sms-log" className="text-[16px] font-bold">Text messages</h2>
        <div className="mt-3"><TestSms /></div>
        {log.length === 0 ? <EmptyState icon={MessageSquare} title="No messages yet" text="Order messages show up here, sent or not." /> : (
          <ul className="mt-3 divide-y divide-dash-line">
            {log.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-2 py-2.5 text-[13px]">
                <div className="min-w-0 flex-1 basis-64"><p className="font-semibold">{m.phone} <span className="font-normal text-dash-muted">· {when(m.createdAt)}</span></p><p className="text-dash-muted">{m.message}</p>{m.error ? <p className="text-dash-danger">{m.error}</p> : null}</div>
                <Badge tone={m.status === "sent" ? "success" : m.status === "failed" ? "danger" : "muted"}>{m.status === "skipped" ? "Not sent" : m.status === "sent" ? "Sent" : "Failed"}</Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2"><Pager page={page} pages={Math.max(1, Math.ceil(total / PER))} total={total} unit={total === 1 ? "message" : "messages"} href={(p) => urlWith("/admin/integrations", { page: p })} /></div>
      </section>
    </div>
  );
}

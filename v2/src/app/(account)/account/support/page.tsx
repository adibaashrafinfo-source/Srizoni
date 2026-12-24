import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import HelpCenter, { SupportShortcuts } from "@/components/support/HelpCenter";
import { topicOf } from "@/lib/help";

export const metadata = { title: "Help & support" };

export default async function SupportPage({ searchParams }: { searchParams: { topic?: string } }) {
  const user = await requireUser();
  const me = await db.user.findUnique({ where: { id: user.id }, select: { email: true } });
  // The badge on "Contact us" counts messages this shopper sent that nobody has answered yet.
  const open = me ? await db.contactMessage.count({ where: { email: me.email, handledAt: null } }) : 0;
  return (
    <div className="mx-auto max-w-3xl rounded-3xl bg-dash-surface p-4 shadow-sm ring-1 ring-black/5 sm:p-7">
      <h1 className="sr-only">Help &amp; support</h1>
      <HelpCenter initialTopic={topicOf(typeof searchParams.topic === "string" ? searchParams.topic : undefined)} />
      <SupportShortcuts unread={open} />
    </div>
  );
}

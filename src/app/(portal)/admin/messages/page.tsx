import Link from "next/link";
import type { Prisma } from "@prisma/client";
import AdminShell from "@/components/admin/AdminShell";
import MessageActions from "@/components/admin/MessageActions";
import StatusPill from "@/components/portal/StatusPill";
import { Pager, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoAdminMessages } from "@/lib/demo-portal";

/**
 * Admin messages: what visitors sent through the public Contact form, newest first, with
 * filter tabs (All, Open, Handled). Guarded by src/middleware.ts (role ADMIN); the API
 * routes under /api/admin/messages re-check it. Messages are shown as plain text.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/messages";
const PAGE_SIZE = 20;

const FILTERS: { key: string; label: string; where: Prisma.ContactMessageWhereInput }[] = [
  { key: "", label: "All", where: {} },
  { key: "OPEN", label: "Open", where: { handledAt: null } },
  { key: "HANDLED", label: "Handled", where: { handledAt: { not: null } } },
];

function MessageText({ text }: { text: string }) {
  return <p className="message-text">{text}</p>;
}

export default async function AdminMessagesPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  if (isDemoMode) {
    return (
      <AdminShell active="messages" title="Messages">
        <section className="portal-panel">
          <ul className="message-list">
            {demoAdminMessages.map((m) => (
              <li key={m.id} className="message-list__item">
                <div className="message-list__head">
                  <strong>{m.name}</strong>
                  <span className="muted-inline"> · {m.email}{m.phone ? ` · ${m.phone}` : ""} · {m.createdAt.toISOString().slice(0, 10)}</span>
                  <StatusPill status={m.handled ? "APPROVED" : "PENDING"} label={m.handled ? "Handled" : "Open"} />
                </div>
                <MessageText text={m.message} />
              </li>
            ))}
          </ul>
        </section>
      </AdminShell>
    );
  }

  const { page } = readTableParams(searchParams, ["createdAt"] as const, { sort: "createdAt", dir: "desc" });
  const rawFilter = typeof searchParams.filter === "string" ? searchParams.filter : "";
  const filter = FILTERS.find((f) => f.key === rawFilter && f.key !== "") ?? FILTERS[0];

  const [total, messages, counts] = await Promise.all([
    prisma.contactMessage.count({ where: filter.where }),
    prisma.contactMessage.findMany({ where: filter.where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    Promise.all(FILTERS.map((f) => prisma.contactMessage.count({ where: f.where }))),
  ]);
  const params = filter.key === "" ? undefined : { filter: filter.key };

  return (
    <AdminShell active="messages" title="Messages">
      <section className="portal-panel">
        <nav className="filter-tabs" aria-label="Filter messages">
          {FILTERS.map((f, i) => {
            const isActive = f.key === filter.key;
            return (
              <Link
                key={f.key || "all"}
                className={isActive ? "filter-tabs__tab is-active" : "filter-tabs__tab"}
                href={f.key ? `${BASE_PATH}?filter=${f.key}` : BASE_PATH}
                aria-current={isActive ? "page" : undefined}
              >
                {f.label}
                <span className="filter-tabs__count">{counts[i]}</span>
              </Link>
            );
          })}
        </nav>

        {total === 0 ? (
          <p className="portal-panel__empty">No messages here yet.</p>
        ) : (
          <>
            <ul className="message-list">
              {messages.map((m) => (
                <li key={m.id} className="message-list__item">
                  <div className="message-list__head">
                    <strong>{m.name}</strong>
                    <span className="muted-inline">
                      {" "}
                      · <a href={`mailto:${m.email}`}>{m.email}</a>
                      {m.phone ? ` · ${m.phone}` : ""} · {m.createdAt.toISOString().slice(0, 10)}
                    </span>
                    <StatusPill status={m.handledAt ? "APPROVED" : "PENDING"} label={m.handledAt ? "Handled" : "Open"} />
                  </div>
                  <MessageText text={m.message} />
                  <MessageActions messageId={m.id} handled={!!m.handledAt} />
                </li>
              ))}
            </ul>
            <Pager basePath={BASE_PATH} sort="createdAt" dir="desc" page={page} pageSize={PAGE_SIZE} total={total} params={params} />
          </>
        )}
      </section>
    </AdminShell>
  );
}

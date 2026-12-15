import Link from "next/link";
import StatusPill from "@/components/portal/StatusPill";
import type { Prisma } from "@prisma/client";
import AdminShell from "@/components/admin/AdminShell";
import ReviewHideButton from "@/components/admin/ReviewHideButton";
import { Pager, SortHeader, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoAdminReviews } from "@/lib/demo-portal";

/**
 * Admin reviews (UI-12): every customer review, newest first, with a Hide/Show
 * switch. Filter tabs: All, Visible, Hidden, and Low (1-2 stars) which is where
 * unfair or abusive reviews usually are. Guarded by src/middleware.ts (role
 * ADMIN); PATCH /api/admin/reviews/[id] re-checks it.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/reviews";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "rating"] as const;

const FILTERS: { key: string; label: string; where: Prisma.ReviewWhereInput }[] = [
  { key: "", label: "All", where: {} },
  { key: "LOW", label: "1–2 stars", where: { rating: { lte: 2 }, isHidden: false } },
  { key: "VISIBLE", label: "Visible", where: { isHidden: false } },
  { key: "HIDDEN", label: "Hidden", where: { isHidden: true } },
];

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (isDemoMode) {
    return (
      <AdminShell active="reviews" title="Reviews">
        <section className="portal-panel">
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th is-numeric">Posted</th>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th">Customer</th>
                  <th scope="col" className="data-table__th is-numeric">Rating</th>
                  <th scope="col" className="data-table__th">Comment</th>
                  <th scope="col" className="data-table__th">Status</th>
                </tr>
              </thead>
              <tbody>
                {demoAdminReviews.map((r) => (
                  <tr key={r.id}>
                    <td className="is-numeric">{r.createdAt.toISOString().slice(0, 10)}</td>
                    <td>{r.product}</td>
                    <td>{r.customer}</td>
                    <td className="is-numeric">{"★".repeat(r.rating)}<span className="muted-inline">{"★".repeat(5 - r.rating)}</span></td>
                    <td>{r.comment ?? <span className="muted-inline">No comment</span>}</td>
                    <td><StatusPill status={r.hidden ? "PENDING" : "APPROVED"} label={r.hidden ? "Hidden" : "Visible"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </AdminShell>
    );
  }

  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });
  const rawFilter = typeof searchParams.filter === "string" ? searchParams.filter : "";
  const filter = FILTERS.find((f) => f.key === rawFilter && f.key !== "") ?? FILTERS[0];

  const [total, reviews, counts] = await Promise.all([
    prisma.review.count({ where: filter.where }),
    prisma.review.findMany({
      where: filter.where,
      include: {
        product: { select: { title: true, slug: true } },
        customer: { select: { name: true, email: true } },
      },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    Promise.all(FILTERS.map((f) => prisma.review.count({ where: f.where }))),
  ]);

  const params = filter.key === "" ? undefined : { filter: filter.key };
  const header = { basePath: BASE_PATH, sort, dir, params };

  return (
    <AdminShell active="reviews" title="Reviews">
      <section className="portal-panel">
        <nav className="filter-tabs" aria-label="Filter reviews">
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
          <p className="portal-panel__empty">No reviews match this filter.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Posted" column="createdAt" numeric {...header} />
                    <th scope="col" className="data-table__th">Product</th>
                    <th scope="col" className="data-table__th">Customer</th>
                    <SortHeader label="Rating" column="rating" numeric {...header} />
                    <th scope="col" className="data-table__th">Comment</th>
                    <th scope="col" className="data-table__th">Status</th>
                    <th scope="col" className="data-table__th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r.id}>
                      <td className="is-numeric">{r.createdAt.toISOString().slice(0, 10)}</td>
                      <td>
                        <Link className="data-table__link" href={`/product/${r.product.slug}#reviews`}>
                          {r.product.title}
                        </Link>
                      </td>
                      <td>
                        {r.customer.name}
                        <span className="muted-inline"> · {r.customer.email}</span>
                      </td>
                      <td className="is-numeric">{r.rating} ★</td>
                      <td>
                        {r.comment ?? <span className="muted-inline">No comment</span>}
                        {r.editedAt ? <span className="muted-inline"> · edited</span> : null}
                      </td>
                      <td>
                        <StatusPill status={r.isHidden ? "PENDING" : "APPROVED"} label={r.isHidden ? "Hidden" : "Visible"} />
                      </td>
                      <td>
                        <ReviewHideButton reviewId={r.id} isHidden={r.isHidden} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} params={params} />
          </>
        )}
      </section>
    </AdminShell>
  );
}

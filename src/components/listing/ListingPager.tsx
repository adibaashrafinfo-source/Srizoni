import Link from "next/link";

/**
 * Previous / next for listing pages. Plain links (no JS) so it works before
 * hydration. Reuses the .pager classes from globals.css.
 */
export default function ListingPager({
  basePath,
  params,
  page,
  hasPrev,
  hasNext,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  hasPrev: boolean;
  hasNext: boolean;
}) {
  if (!hasPrev && !hasNext) return null;

  const href = (target: number) => {
    const search = new URLSearchParams({ ...params, page: String(target) });
    return `${basePath}?${search.toString()}`;
  };

  return (
    <nav className="pager" aria-label="Pagination">
      <p className="pager__status">Page {page}</p>
      <div className="pager__controls">
        {hasPrev ? (
          <Link className="pager__link" href={href(page - 1)} rel="prev">
            Previous
          </Link>
        ) : (
          <span className="pager__link is-disabled" aria-disabled="true">
            Previous
          </span>
        )}
        {hasNext ? (
          <Link className="pager__link" href={href(page + 1)} rel="next">
            Next
          </Link>
        ) : (
          <span className="pager__link is-disabled" aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}

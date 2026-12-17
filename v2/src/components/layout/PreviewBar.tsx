import Link from "next/link";
import { Eye } from "lucide-react";

/** Shown only in design-preview mode: tells people the data is sample data and lets them open each dashboard. */
export default function PreviewBar() {
  return (
    <div className="bg-srizoni-gold text-[12px] font-semibold text-srizoni-ink">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-1.5">
        <span className="inline-flex items-center gap-1.5"><Eye size={14} />Design preview · sample data · no database</span>
        <span className="flex items-center gap-3">
          <span className="text-srizoni-ink/70">View as:</span>
          <Link href="/" className="text-srizoni-ink underline hover:text-srizoni-ink">Shop</Link>
          <Link href="/account" className="text-srizoni-ink underline hover:text-srizoni-ink">Customer</Link>
          <Link href="/seller" className="text-srizoni-ink underline hover:text-srizoni-ink">Seller</Link>
          <Link href="/admin" className="text-srizoni-ink underline hover:text-srizoni-ink">Admin</Link>
        </span>
      </div>
    </div>
  );
}

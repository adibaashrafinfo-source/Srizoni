import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** The title block at the top of every dashboard page (replaces the old full-width banners). */
export default function PageHeader({ title, description, eyebrow, back, actions }: { title: React.ReactNode; description?: React.ReactNode; eyebrow?: React.ReactNode; back?: { href: string; label: string }; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {back ? <Link href={back.href} className="tap mb-1 inline-flex items-center gap-1 text-[13px] font-semibold text-dash-muted hover:text-dash-accent"><ChevronLeft size={15} aria-hidden="true" />{back.label}</Link> : null}
        {eyebrow ? <p className="text-[13px] font-medium text-dash-muted">{eyebrow}</p> : null}
        <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-dash-ink md:text-[26px]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[14px] text-dash-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

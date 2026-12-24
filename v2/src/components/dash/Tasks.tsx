import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CheckCircle2, ChevronRight } from "lucide-react";

export type Task = { n: number; label: string; href: string; cta: string; icon: LucideIcon; tone?: "warning" | "danger" | "info" };
const TONE = { warning: "bg-dash-warning-soft text-dash-warning", danger: "bg-dash-danger-soft text-dash-danger", info: "bg-dash-info-soft text-dash-info" };

/** "Needs you today": each row opens the page where the job is done. Shows an all-clear state when nothing waits. */
export default function Tasks({ tasks, empty = "You're all caught up. New jobs will show up here." }: { tasks: Task[]; empty?: string }) {
  const open = tasks.filter((t) => t.n > 0);
  if (!open.length) return <div className="flex items-center gap-3 rounded-xl bg-dash-success-soft p-4 text-[13px] text-dash-success"><CheckCircle2 size={20} aria-hidden="true" /><span className="font-semibold">{empty}</span></div>;
  return (
    <ul className="space-y-2">
      {open.map((t) => (
        <li key={t.href + t.label}>
          <Link href={t.href} className="group flex items-center gap-3 rounded-xl border border-dash-line p-3 text-dash-ink transition-colors hover:border-dash-accent/40 hover:bg-dash-subtle hover:text-dash-ink">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONE[t.tone ?? "warning"]}`}><t.icon size={18} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 text-[14px]"><b className="text-[16px]">{t.n}</b> {t.label}</span>
            <span className="hidden text-[13px] font-semibold text-dash-accent sm:inline">{t.cta}</span>
            <ChevronRight size={16} aria-hidden="true" className="text-dash-muted group-hover:text-dash-accent" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

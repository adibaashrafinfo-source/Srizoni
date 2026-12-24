import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { HELP_ARTICLES, articleBySlug } from "@/lib/help";
import Helpful from "@/components/support/Helpful";

export function generateMetadata({ params }: { params: { slug: string } }) {
  return { title: articleBySlug(params.slug)?.title ?? "Help" };
}

export default function HelpArticlePage({ params }: { params: { slug: string } }) {
  const a = articleBySlug(params.slug);
  if (!a) notFound();
  const related = HELP_ARTICLES.filter((x) => x.slug !== a.slug && x.topics.some((t) => a.topics.includes(t) && t !== "recommended")).slice(0, 4);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/account/support" className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Help &amp; support</Link>
      <article className="rounded-3xl bg-dash-surface p-5 shadow-sm ring-1 ring-black/5 sm:p-8">
        <h1 className="text-[24px] font-extrabold leading-tight text-dash-ink">{a.title}</h1>
        {a.steps ? <ol className="mt-5 space-y-3">{a.steps.map((s, i) => <li key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-dash-accent text-[13px] font-extrabold text-dash-on-fill">{i + 1}</span><span>{s}</span></li>)}</ol> : null}
        <div className="mt-5 space-y-3 text-[15px] leading-relaxed text-dash-ink">{a.body.map((p, i) => <p key={i}>{p}</p>)}</div>
        {a.cta ? <Link href={a.cta.href} className="mt-6 inline-block rounded-xl bg-dash-cta px-6 py-3 text-sm font-bold text-dash-on-fill hover:bg-dash-cta-dark hover:text-dash-on-fill">{a.cta.label}</Link> : null}
        <Helpful slug={a.slug} />
      </article>
      {related.length ? (
        <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-dash-ink">Related articles</h2><ul className="divide-y divide-[#eee]">{related.map((r) => <li key={r.slug}><Link href={`/account/support/${r.slug}`} className="block py-3 text-[14px] text-dash-ink">{r.title}</Link></li>)}</ul></section>
      ) : null}
      <p className="text-center text-[13px] text-dash-muted">Still stuck? <Link href="/account/support/contact" className="tap font-semibold">Contact us</Link></p>
    </div>
  );
}

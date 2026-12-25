import InfoNav from "./InfoNav";

/** Policy and help pages: the text, with a menu of the other information pages (beside it on wide screens, below on phones). */
export default function StaticPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
      <article className="min-w-0 rounded-2xl bg-white p-6 md:p-10">
        <h1 className="text-[26px] font-extrabold leading-tight text-srizoni-navy md:text-[30px]">{title}</h1>
        {intro ? <p className="mt-2 max-w-[65ch] text-[16px] leading-7 text-srizoni-muted">{intro}</p> : null}
        <div className="mt-5 max-w-[70ch] space-y-3 text-[15px] leading-7 [&_a]:font-semibold [&_h2]:mt-8 [&_h2]:text-[18px] [&_h2]:font-extrabold [&_h2]:text-srizoni-navy [&_li]:ml-5 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ul]:list-disc [&_ul]:space-y-1.5">{children}</div>
      </article>
      <aside className="lg:sticky lg:top-28"><InfoNav /></aside>
    </div>
  );
}

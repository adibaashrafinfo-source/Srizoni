export default function StaticPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8">
      <h1 className="text-2xl font-extrabold text-srizoni-navy">{title}</h1>
      <div className="mt-4 space-y-3 text-[14px] leading-7 [&_a]:font-semibold [&_h2]:mt-6 [&_h2]:text-[17px] [&_h2]:font-extrabold [&_h2]:text-srizoni-navy [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">{children}</div>
    </article>
  );
}

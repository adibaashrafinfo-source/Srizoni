"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useT } from "./useT";
import { formatPrice } from "@/lib/utils";

type Suggest = { products: { slug: string; title: string; image: string; price: number }[]; categories: { name: string; slug: string }[] };

export default function SearchBox({ compact }: { compact: boolean }) {
  const router = useRouter();
  const t = useT();
  const [q, setQ] = useState("");
  const [data, setData] = useState<Suggest | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setData(null); return; }
    const ctl = new AbortController();
    const id = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: Suggest | null) => { if (d) { setData(d); setOpen(true); } })
        .catch(() => undefined);
    }, 250);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setOpen(false);
    const term = q.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };
  const has = data && (data.products.length > 0 || data.categories.length > 0);

  return (
    <div ref={box} className={`relative min-w-0 flex-1 ${compact ? "max-w-xl" : ""}`}>
      <form onSubmit={submit} role="search" className={`flex items-center overflow-hidden rounded-full bg-white ${compact ? "" : "border-2 border-srizoni-navy"}`}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => has && setOpen(true)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} aria-label="Search products" aria-expanded={open && !!has} autoComplete="off" placeholder={t("Search for anything…")} className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm outline-none placeholder:text-srizoni-faint" />
        <button aria-label="Search" className="m-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-srizoni-orange text-white hover:bg-srizoni-orange-dark"><Search size={16} /></button>
      </form>
      {open && has ? (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-[#eee] bg-white py-2 text-srizoni-ink shadow-xl">
          {data!.categories.map((c) => (
            <Link key={c.slug} href={`/search?category=${c.slug}`} onClick={() => setOpen(false)} className="block px-4 py-2 text-[13px] hover:bg-srizoni-bg">in <b>{c.name}</b></Link>
          ))}
          {data!.products.map((p) => (
            <Link key={p.slug} href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2 hover:bg-srizoni-bg">
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-srizoni-bg"><Image src={p.image} alt="" fill sizes="40px" className="object-cover" unoptimized /></span>
              <span className="min-w-0 flex-1 truncate text-[13px]">{p.title}</span>
              <span className="text-[13px] font-bold text-srizoni-orange">{formatPrice(p.price)}</span>
            </Link>
          ))}
          <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onClick={() => setOpen(false)} className="block border-t border-[#eee] px-4 py-2 text-[13px] font-semibold text-srizoni-navy hover:bg-srizoni-bg">See all results for “{q.trim()}”</Link>
        </div>
      ) : null}
    </div>
  );
}

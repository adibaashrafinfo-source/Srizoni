"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import CategoryIcon from "@/lib/category-icons";
import { formatPrice } from "@/lib/utils";
import type { CategoryData } from "@/types";
import type { MenuCategory } from "@/lib/products";

/**
 * The header's "Categories" menu. Pointing at it opens a panel: categories on the left, the chosen category's
 * sub-categories as round pictures on the right, and below them the best sellers of whatever you point at.
 * It also opens with the keyboard (Enter / arrow keys) and on tap.
 */
export default function MegaMenu({ categories }: { categories: CategoryData[] }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MenuCategory[] | null>(null);
  const [cat, setCat] = useState<number>(categories[0]?.id ?? 0);
  const [sub, setSub] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const box = useRef<HTMLDivElement>(null);
  const loading = useRef(false);

  const load = useCallback(async () => {
    if (data || loading.current) return;
    loading.current = true;
    const r = await fetch("/api/categories/menu").then((x) => (x.ok ? x.json() : null)).catch(() => null) as { categories: MenuCategory[] } | null;
    loading.current = false;
    if (r) setData(r.categories);
  }, [data]);

  // Fetch the menu data once the page is idle, so the very first hover already has everything.
  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const t = idle ? idle(() => load()) : window.setTimeout(load, 1200);
    return () => { if (!idle) clearTimeout(t as number); };
  }, [load]);

  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { setOpen(true); load(); }, 30); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 260); };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);

  const current = data?.find((c) => c.id === cat);
  const activeSub = current?.subs.find((s) => s.id === sub) ?? null;
  const products = activeSub ? activeSub.products : current?.products ?? [];
  // Switching panes waits a moment so sweeping the pointer across the list does not flash every category.
  const intent = useRef<ReturnType<typeof setTimeout>>();
  const pickCat = (id: number) => { clearTimeout(intent.current); intent.current = setTimeout(() => { setCat(id); setSub(null); }, 45); };
  const pickSub = (id: number) => { clearTimeout(intent.current); intent.current = setTimeout(() => setSub(id), 40); };
  const move = (dir: 1 | -1) => { const i = categories.findIndex((c) => c.id === cat); const n = categories[(i + dir + categories.length) % categories.length]; if (n) { setCat(n.id); setSub(null); } };

  return (
    <div ref={box} onMouseMove={() => { if (!open) show(); }} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hide}>
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); load(); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); load(); } }}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="mega-menu"
        className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 font-bold ${open ? "bg-srizoni-ink text-white" : "hover:text-srizoni-orange"}`}
      >
        Categories <ChevronDown size={14} className={open ? "rotate-180" : ""} aria-hidden="true" />
      </button>
      {open ? (
        <div id="mega-menu" className="pointer-events-none absolute inset-x-0 top-full z-50 px-4 pt-1">
          <div onMouseEnter={() => clearTimeout(timer.current)} className="menu-pop pointer-events-auto mx-auto grid max-h-[78vh] max-w-[1100px] grid-cols-[250px_1fr] overflow-hidden rounded-2xl border border-[#eee] bg-white text-srizoni-ink shadow-2xl">
            <ul className="max-h-[78vh] overflow-y-auto border-r border-[#eee] bg-srizoni-bg/60 py-2" aria-label="Categories" onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); move(1); } if (e.key === "ArrowUp") { e.preventDefault(); move(-1); } }}>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/search?category=${c.slug}`} onMouseEnter={() => pickCat(c.id)} onMouseLeave={() => clearTimeout(intent.current)} onFocus={() => { clearTimeout(intent.current); setCat(c.id); setSub(null); }} onClick={() => setOpen(false)} className={`flex items-center justify-between gap-2 px-4 py-2.5 text-[14px] font-semibold ${cat === c.id ? "bg-white text-srizoni-orange" : "text-srizoni-ink hover:bg-white"}`}>
                    <span className="flex items-center gap-2.5"><CategoryIcon name={c.icon} size={17} />{c.name}</span>
                    <ChevronRight size={15} className="text-srizoni-faint" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <div key={cat} className="menu-swap max-h-[78vh] overflow-y-auto p-5">
              {!current ? (
                <div className="grid grid-cols-5 gap-4" aria-busy="true">{Array.from({ length: 10 }, (_, i) => <div key={i} className="space-y-2"><div className="mx-auto h-[72px] w-[72px] animate-pulse rounded-full bg-[#e5e7eb]" /><div className="mx-auto h-3 w-16 animate-pulse rounded bg-[#e5e7eb]" /></div>)}</div>
              ) : (
                <>
                  <Link href={`/search?category=${current.slug}`} onClick={() => setOpen(false)} className="mb-4 inline-flex items-center gap-1 text-[15px] font-extrabold text-srizoni-ink hover:text-srizoni-orange">All {current.name} <ChevronRight size={16} aria-hidden="true" /></Link>
                  {current.subs.length ? (
                    <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-5" aria-label={`${current.name} sub-categories`}>
                      {current.subs.map((s) => (
                        <li key={s.id}>
                          <Link href={`/search?category=${s.slug}`} onMouseEnter={() => pickSub(s.id)} onMouseLeave={() => clearTimeout(intent.current)} onFocus={() => { clearTimeout(intent.current); setSub(s.id); }} onClick={() => setOpen(false)} className="group flex flex-col items-center gap-2 text-center">
                            <span className={`relative h-[76px] w-[76px] overflow-hidden rounded-full bg-srizoni-bg ring-2 transition ${sub === s.id ? "ring-srizoni-orange" : "ring-transparent group-hover:ring-srizoni-orange"}`}>{s.image ? <Image src={s.image} alt="" fill sizes="76px" className="object-cover" unoptimized /> : <span className="grid h-full w-full place-items-center text-srizoni-navy"><CategoryIcon name={current.icon} size={26} /></span>}</span>
                            <span className={`line-clamp-2 text-[12px] font-medium leading-tight ${sub === s.id ? "font-bold text-srizoni-orange" : "text-srizoni-ink"}`}>{s.name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {products.length ? (
                    <section key={activeSub?.id ?? "top"} className="menu-swap mt-6 border-t border-[#eee] pt-4" aria-label={activeSub ? `Best sellers in ${activeSub.name}` : `Best sellers in ${current.name}`} aria-live="polite">
                      <h3 className="mb-3 flex items-center justify-between text-[14px] font-extrabold">{activeSub ? `Popular in ${activeSub.name}` : `Popular in ${current.name}`}<Link href={`/search?category=${(activeSub ?? current).slug}`} onClick={() => setOpen(false)} className="text-[12px] font-semibold">See all</Link></h3>
                      <ul className="grid grid-cols-3 gap-3 lg:grid-cols-6">
                        {products.map((p) => (
                          <li key={p.id}>
                            <Link href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="group block text-srizoni-ink">
                              <span className="relative block aspect-square overflow-hidden rounded-xl bg-srizoni-bg"><Image src={p.image} alt="" fill sizes="150px" decoding="async" className="object-cover transition group-hover:scale-105" unoptimized /></span>
                              <span className="mt-1 line-clamp-2 block text-[12px] leading-tight">{p.title}</span>
                              <span className="block text-[13px] font-extrabold text-srizoni-orange">{formatPrice(p.price)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

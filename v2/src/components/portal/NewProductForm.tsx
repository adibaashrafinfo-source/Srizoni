"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

type Row = { a: string; b: string; c: string; d: string };

export default function NewProductForm({ categories }: { categories: { id: number; label: string }[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState({ title: "", categoryId: String(categories[0]?.id ?? ""), description: "", price: "", originalPrice: "", stockQuantity: "10", badge: "", images: "" });
  const [variants, setVariants] = useState<Row[]>([]);
  const [specs, setSpecs] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const upd = (list: Row[], setList: (r: Row[]) => void, i: number, k: keyof Row, v: string) => setList(list.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body = {
      title: f.title, categoryId: Number(f.categoryId), description: f.description || undefined, price: Number(f.price), originalPrice: Number(f.originalPrice || f.price), stockQuantity: Number(f.stockQuantity), badge: f.badge || undefined,
      imageUrls: f.images.split("\n").map((s) => s.trim()).filter(Boolean),
      variants: variants.filter((v) => v.a && v.b).map((v) => ({ type: v.a, value: v.b, priceAdjustment: Number(v.c || 0), stockQuantity: Number(v.d || 0) })),
      specs: specs.filter((s) => s.a && s.b).map((s) => ({ key: s.a, value: s.b })),
    };
    const res = await fetch("/api/seller/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not save the product", "error");
    show("Product published");
    router.push("/seller/products");
    router.refresh();
  }

  const lab = "mb-1 block text-xs font-semibold text-srizoni-muted";
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6">
      <label className="block"><span className={lab}>Title</span><input className={field} value={f.title} onChange={set("title")} required minLength={5} /></label>
      <label className="block"><span className={lab}>Category</span><select className={field} value={f.categoryId} onChange={set("categoryId")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label><span className={lab}>Sale price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.price} onChange={set("price")} required /></label>
        <label><span className={lab}>Original price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.originalPrice} onChange={set("originalPrice")} placeholder="same as sale price" /></label>
        <label><span className={lab}>Stock</span><input className={field} type="number" min="0" value={f.stockQuantity} onChange={set("stockQuantity")} required /></label>
      </div>
      <label className="block"><span className={lab}>Badge (optional, e.g. Hot, New)</span><input className={field} value={f.badge} onChange={set("badge")} maxLength={50} /></label>
      <label className="block"><span className={lab}>Image links (one per line, https://…, up to 8)</span><textarea className={field} rows={3} value={f.images} onChange={set("images")} required /></label>
      <label className="block"><span className={lab}>Description</span><textarea className={field} rows={4} value={f.description} onChange={set("description")} maxLength={5000} /></label>

      <fieldset className="space-y-2"><legend className={lab}>Variants (type, value, price change, stock)</legend>
        {variants.map((v, i) => <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(["a", "b", "c", "d"] as const).map((k, j) => <input key={k} aria-label={["Variant type", "Variant value", "Price change", "Variant stock"][j]} placeholder={["Color", "Black", "0", "10"][j]} className={field} value={v[k]} onChange={(e) => upd(variants, setVariants, i, k, e.target.value)} />)}</div>)}
        <button type="button" onClick={() => setVariants([...variants, { a: "", b: "", c: "0", d: "10" }])} className="text-[13px] font-semibold">+ Add variant</button>
      </fieldset>
      <fieldset className="space-y-2"><legend className={lab}>Specifications</legend>
        {specs.map((s, i) => <div key={i} className="grid grid-cols-2 gap-2">{(["a", "b"] as const).map((k, j) => <input key={k} aria-label={["Spec name", "Spec value"][j]} placeholder={["Brand", "SoundMax"][j]} className={field} value={s[k]} onChange={(e) => upd(specs, setSpecs, i, k, e.target.value)} />)}</div>)}
        <button type="button" onClick={() => setSpecs([...specs, { a: "", b: "", c: "", d: "" }])} className="text-[13px] font-semibold">+ Add specification</button>
      </fieldset>
      <button disabled={busy} className="rounded-full bg-srizoni-orange px-8 py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Saving…" : "Publish product"}</button>
    </form>
  );
}

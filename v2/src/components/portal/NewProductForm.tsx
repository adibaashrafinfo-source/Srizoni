"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

type Row = { a: string; b: string; c: string; d: string; id?: number };
export type ProductFormInitial = {
  title: string; categoryId: number; description: string; price: number; originalPrice: number; stockQuantity: number; badge: string;
  images: string[]; variants: { id: number; type: string; value: string; priceAdjustment: number; stockQuantity: number }[]; specs: { key: string; value: string }[];
};
type Props = {
  categories: { id: number; label: string }[];
  /** Admin "Add product": choose which shop the product belongs to. */
  sellers?: { id: number; label: string }[];
  /** Edit: the product as it is now. */
  initial?: ProductFormInitial;
  endpoint?: string;
  method?: "POST" | "PUT";
  doneHref?: string;
  submitLabel?: string;
  savedMessage?: string;
};

export default function NewProductForm({ categories, sellers, initial, endpoint = "/api/seller/products", method = "POST", doneHref = "/seller/products", submitLabel = "Publish product", savedMessage = "Product published" }: Props) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState(initial
    ? { title: initial.title, categoryId: String(initial.categoryId), description: initial.description, price: String(initial.price), originalPrice: String(initial.originalPrice), stockQuantity: String(initial.stockQuantity), badge: initial.badge, sellerId: "" }
    : { title: "", categoryId: String(categories[0]?.id ?? ""), description: "", price: "", originalPrice: "", stockQuantity: "10", badge: "", sellerId: String(sellers?.[0]?.id ?? "") });
  const [variants, setVariants] = useState<Row[]>(initial?.variants.map((v) => ({ id: v.id, a: v.type, b: v.value, c: String(v.priceAdjustment), d: String(v.stockQuantity) })) ?? []);
  const [specs, setSpecs] = useState<Row[]>(initial?.specs.map((x) => ({ a: x.key, b: x.value, c: "", d: "" })) ?? []);
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const upd = (list: Row[], setList: (r: Row[]) => void, i: number, k: keyof Row, v: string) => setList(list.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    setUploading(false);
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) return show(data.error ?? "Upload failed", "error");
    setImages((p) => [...p, data.url as string]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (images.length === 0) return show("Add at least one image", "error");
    setBusy(true);
    const body = {
      ...(sellers ? { sellerId: Number(f.sellerId) } : {}),
      title: f.title, categoryId: Number(f.categoryId), description: f.description || undefined, price: Number(f.price), originalPrice: Number(f.originalPrice || f.price), stockQuantity: Number(f.stockQuantity), badge: f.badge || undefined,
      imageUrls: images,
      variants: variants.filter((v) => v.a && v.b).map((v) => ({ ...(v.id ? { id: v.id } : {}), type: v.a, value: v.b, priceAdjustment: Number(v.c || 0), stockQuantity: Number(v.d || 0) })),
      specs: specs.filter((s) => s.a && s.b).map((s) => ({ key: s.a, value: s.b })),
    };
    const res = await fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not save the product", "error");
    show(savedMessage);
    router.push(doneHref);
    router.refresh();
  }

  const lab = "mb-1 block text-xs font-semibold text-dash-muted";
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
      {sellers ? <label className="block"><span className={lab}>Shop</span><select className={field} value={f.sellerId} onChange={set("sellerId")} required>{sellers.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label> : null}
      <label className="block"><span className={lab}>Title</span><input className={field} value={f.title} onChange={set("title")} required minLength={5} /></label>
      <label className="block"><span className={lab}>Category</span><select className={field} value={f.categoryId} onChange={set("categoryId")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label><span className={lab}>Sale price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.price} onChange={set("price")} required /></label>
        <label><span className={lab}>Original price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.originalPrice} onChange={set("originalPrice")} placeholder="same as sale price" /></label>
        <label><span className={lab}>Stock</span><input className={field} type="number" min="0" value={f.stockQuantity} onChange={set("stockQuantity")} required /></label>
      </div>
      <label className="block"><span className={lab}>Badge (optional, e.g. Hot, New)</span><input className={field} value={f.badge} onChange={set("badge")} maxLength={50} /></label>
      <div>
        <span className={lab}>Images (first one is the cover, up to 8, JPEG/PNG/WebP, 2 MB each)</span>
        <div className="flex flex-wrap gap-2">
          {images.map((u) => (
            <div key={u} className="relative h-20 w-20 overflow-hidden rounded-lg border border-[#ddd]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
              <button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((x) => x !== u))} className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-[11px] text-white">×</button>
            </div>
          ))}
          {images.length < 8 ? (
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-[#ccc] text-center text-[11px] font-semibold text-dash-muted hover:border-srizoni-navy">
              {uploading ? "…" : "+ Upload"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={upload} />
            </label>
          ) : null}
        </div>
      </div>
      <label className="block"><span className={lab}>Description</span><textarea className={field} rows={4} value={f.description} onChange={set("description")} maxLength={5000} /></label>

      <fieldset className="space-y-2"><legend className={lab}>Variants (type, value, price change, stock)</legend>
        {variants.map((v, i) => <div key={v.id ?? `n${i}`} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">{(["a", "b", "c", "d"] as const).map((k, j) => <input key={k} aria-label={["Variant type", "Variant value", "Price change", "Variant stock"][j]} placeholder={["Color", "Black", "0", "10"][j]} className={field} value={v[k]} onChange={(e) => upd(variants, setVariants, i, k, e.target.value)} />)}<button type="button" aria-label={`Remove variant ${i + 1}`} onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="px-2 text-lg text-dash-muted hover:text-srizoni-pink">×</button></div>)}
        <button type="button" onClick={() => setVariants([...variants, { a: "", b: "", c: "0", d: "10" }])} className="text-[13px] font-semibold">+ Add variant</button>
      </fieldset>
      <fieldset className="space-y-2"><legend className={lab}>Specifications</legend>
        {specs.map((s, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">{(["a", "b"] as const).map((k, j) => <input key={k} aria-label={["Spec name", "Spec value"][j]} placeholder={["Brand", "SoundMax"][j]} className={field} value={s[k]} onChange={(e) => upd(specs, setSpecs, i, k, e.target.value)} />)}<button type="button" aria-label={`Remove specification ${i + 1}`} onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="px-2 text-lg text-dash-muted hover:text-srizoni-pink">×</button></div>)}
        <button type="button" onClick={() => setSpecs([...specs, { a: "", b: "", c: "", d: "" }])} className="text-[13px] font-semibold">+ Add specification</button>
      </fieldset>
      <button disabled={busy} className="rounded-full bg-srizoni-orange px-8 py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Saving…" : submitLabel}</button>
    </form>
  );
}

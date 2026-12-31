"use client";
import { shrinkImage } from "@/lib/shrink-image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";
import { Camera, Check, ImagePlus, X } from "lucide-react";
import { formatPrice } from "@/lib/utils";

type Row = { a: string; b: string; c: string; d: string; id?: number };
export type ProductFormInitial = {
  title: string; categoryId: number; description: string; price: number; originalPrice: number; stockQuantity: number; badge: string; dhakaOnly?: boolean;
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

// Outside the form component on purpose: a component defined during render would remount its inputs on every keystroke.
function Sec({ n, id, title, sub, done, children }: { n: number; id: string; title: string; sub: string; done: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-dash-line bg-dash-surface p-5 shadow-dash-xs md:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-extrabold ${done ? "bg-dash-success text-dash-on-fill" : "bg-dash-accent-soft text-dash-accent"}`}>{done ? <Check size={16} /> : n}</span>
        <div><h2 id={`${id}-h`} className="text-[16px] font-bold">{title}</h2><p className="text-[13px] text-dash-muted">{sub}</p></div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export default function NewProductForm({ categories, sellers, initial, endpoint = "/api/seller/products", method = "POST", doneHref = "/seller/products", submitLabel = "Publish product", savedMessage = "Product published" }: Props) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState(initial
    ? { title: initial.title, categoryId: String(initial.categoryId), description: initial.description, price: String(initial.price), originalPrice: String(initial.originalPrice), stockQuantity: String(initial.stockQuantity), badge: initial.badge, sellerId: "" }
    : { title: "", categoryId: String(categories[0]?.id ?? ""), description: "", price: "", originalPrice: "", stockQuantity: "10", badge: "", sellerId: String(sellers?.[0]?.id ?? "") });
  const [variants, setVariants] = useState<Row[]>(initial?.variants.map((v) => ({ id: v.id, a: v.type, b: v.value, c: String(v.priceAdjustment), d: String(v.stockQuantity) })) ?? []);
  const [specs, setSpecs] = useState<Row[]>(initial?.specs.map((x) => ({ a: x.key, b: x.value, c: "", d: "" })) ?? []);
  const [busy, setBusy] = useState(false);
  const [dhakaOnly, setDhakaOnly] = useState(initial?.dhakaOnly ?? false);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const field = "h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent";
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const upd = (list: Row[], setList: (r: Row[]) => void, i: number, k: keyof Row, v: string) => setList(list.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", await shrinkImage(file));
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
      title: f.title, categoryId: Number(f.categoryId), description: f.description || undefined, price: Number(f.price), originalPrice: Number(f.originalPrice || f.price), stockQuantity: Number(f.stockQuantity), badge: f.badge || undefined, dhakaOnly,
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

  const lab = "mb-1 block text-[13px] font-semibold text-dash-ink";
  const hint = "mt-1 block text-[12px] text-dash-muted";
  const price = Number(f.price) || 0, was = Number(f.originalPrice || f.price) || 0;
  const off = was > price && price > 0 ? Math.round(((was - price) / was) * 100) : 0;
  const cat = categories.find((c) => String(c.id) === f.categoryId)?.label ?? "";
  // A section is done when what it needs is filled in; the list at the top shows it and jumps there.
  const steps = [
    { id: "pf-details", title: "Details", done: f.title.trim().length >= 5 && !!f.categoryId && (!sellers || !!f.sellerId) },
    { id: "pf-photos", title: "Photos", done: images.length > 0 },
    { id: "pf-price", title: "Price and stock", done: price > 0 && f.stockQuantity !== "" && (!f.originalPrice || was >= price) },
    { id: "pf-extra", title: "Variants and specs", done: true, optional: true },
  ];
  const ready = steps.filter((x) => !x.optional).every((x) => x.done);
  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <ol aria-label="Steps" className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface p-2 shadow-dash-xs">
          {steps.map((x, i) => (
            <li key={x.id} className="shrink-0"><a href={`#${x.id}`} className="relative flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-semibold text-dash-ink hover:bg-dash-subtle hover:text-dash-ink max-sm:h-11">
              <span aria-hidden="true" className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold ${x.done && !x.optional ? "bg-dash-success text-dash-on-fill" : "bg-dash-subtle text-dash-muted"}`}>{x.done && !x.optional ? <Check size={13} /> : i + 1}</span>
              {x.title}<span className="sr-only">{x.optional ? " (optional)" : x.done ? " (done)" : " (to do)"}</span>
            </a></li>
          ))}
        </ol>

        <Sec n={1} done={!steps[0].optional && steps[0].done} id="pf-details" title="Details" sub="What it is and where shoppers find it.">
          {sellers ? <label className="block"><span className={lab}>Shop</span><select className={field} value={f.sellerId} onChange={set("sellerId")} required>{sellers.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label> : null}
          <label className="block"><span className={lab}>Title</span><input className={field} value={f.title} onChange={set("title")} required minLength={5} maxLength={300} placeholder="Wireless Bluetooth Earbuds with Charging Case" /><span className={hint}>Brand, product and the key feature. At least 5 characters.</span></label>
          <label className="block"><span className={lab}>Category</span><select className={field} value={f.categoryId} onChange={set("categoryId")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label className="block"><span className={lab}>Description</span><textarea className={`${field} h-auto py-2.5`} rows={5} value={f.description} onChange={set("description")} maxLength={5000} placeholder="Size, material, what is in the box, warranty…" /><span className={hint}>{f.description.length} / 5000</span></label>
        </Sec>

        <Sec n={2} done={!steps[1].optional && steps[1].done} id="pf-photos" title="Photos" sub="Up to 8 photos, JPEG/PNG/WebP, 2 MB each. The first one is the cover.">
          <div className="flex flex-wrap gap-3">
            {images.map((u, i) => (
              <div key={u} className="relative h-24 w-24 overflow-hidden rounded-xl border border-dash-line bg-dash-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="h-full w-full object-cover" />
                {i === 0 ? <span className="absolute bottom-1 left-1 rounded-md bg-black/75 px-1.5 text-[10px] font-bold text-white">Cover</span> : null}
                <button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((x) => x !== u))} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white hover:bg-black/80"><X size={14} /></button>
              </div>
            ))}
            {images.length < 8 ? (
              <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-dash-line text-center text-[12px] font-semibold text-dash-muted hover:border-dash-accent hover:text-dash-accent focus-within:border-dash-accent">
                <span className="flex flex-col items-center gap-1"><ImagePlus size={20} aria-hidden="true" />{uploading ? "Uploading…" : "+ Upload"}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={upload} />
              </label>
            ) : null}
            {images.length < 8 ? (
              // Phones (and the Srizoni app): open the camera straight away to photograph the product.
              <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-dash-line text-center text-[12px] font-semibold text-dash-muted hover:border-dash-accent hover:text-dash-accent focus-within:border-dash-accent md:hidden">
                <span className="flex flex-col items-center gap-1"><Camera size={20} aria-hidden="true" />{uploading ? "Uploading…" : "Take photo"}</span>
                <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={uploading} onChange={upload} />
              </label>
            ) : null}
          </div>
        </Sec>

        <Sec n={3} done={!steps[2].optional && steps[2].done} id="pf-price" title="Price and stock" sub="Shoppers see the saving when the original price is higher.">
          <div className="grid gap-3 sm:grid-cols-3">
            <label><span className={lab}>Sale price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.price} onChange={set("price")} required /></label>
            <label><span className={lab}>Original price (৳)</span><input className={field} type="number" min="1" step="0.01" value={f.originalPrice} onChange={set("originalPrice")} placeholder="same as sale price" /></label>
            <label><span className={lab}>Stock</span><input className={field} type="number" min="0" value={f.stockQuantity} onChange={set("stockQuantity")} required /></label>
          </div>
          {f.originalPrice && was < price ? <p role="alert" className="rounded-xl bg-dash-danger-soft px-3 py-2 text-[13px] font-semibold text-dash-danger">The original price must be at least the sale price.</p> : null}
          <label className="block"><span className={lab}>Badge (optional, e.g. Hot, New)</span><input className={field} value={f.badge} onChange={set("badge")} maxLength={50} /></label>
          <label className="flex items-start gap-3 rounded-xl border border-dash-line p-3">
            <input type="checkbox" checked={dhakaOnly} onChange={(e) => setDhakaOnly(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
            <span><span className="block text-[13px] font-semibold text-dash-ink">Deliver inside Dhaka city only</span><span className={hint}>For eggs, live fish, chicken and similar fresh food. It can only be ordered to a Dhaka city address and is sent through a Dhaka hub.</span></span>
          </label>
        </Sec>

        <Sec n={4} done={!steps[3].optional && steps[3].done} id="pf-extra" title="Variants and specs" sub="Optional: colours or sizes with their own stock, and the facts shoppers compare.">
          <fieldset className="space-y-2"><legend className={lab}>Variants (type, value, price change, stock)</legend>
            {variants.map((v, i) => <div key={v.id ?? `n${i}`} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">{(["a", "b", "c", "d"] as const).map((k, j) => <input key={k} aria-label={["Variant type", "Variant value", "Price change", "Variant stock"][j]} placeholder={["Color", "Black", "0", "10"][j]} className={field} value={v[k]} onChange={(e) => upd(variants, setVariants, i, k, e.target.value)} />)}<button type="button" aria-label={`Remove variant ${i + 1}`} onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-xl text-dash-muted hover:bg-dash-danger-soft hover:text-dash-danger"><X size={16} /></button></div>)}
            <button type="button" onClick={() => setVariants([...variants, { a: "", b: "", c: "0", d: "10" }])} className="h-10 rounded-xl px-3 text-[13px] font-semibold text-dash-accent hover:bg-dash-accent-soft">+ Add variant</button>
          </fieldset>
          <fieldset className="space-y-2"><legend className={lab}>Specifications</legend>
            {specs.map((x, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">{(["a", "b"] as const).map((k, j) => <input key={k} aria-label={["Spec name", "Spec value"][j]} placeholder={["Brand", "SoundMax"][j]} className={field} value={x[k]} onChange={(e) => upd(specs, setSpecs, i, k, e.target.value)} />)}<button type="button" aria-label={`Remove specification ${i + 1}`} onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-xl text-dash-muted hover:bg-dash-danger-soft hover:text-dash-danger"><X size={16} /></button></div>)}
            <button type="button" onClick={() => setSpecs([...specs, { a: "", b: "", c: "", d: "" }])} className="h-10 rounded-xl px-3 text-[13px] font-semibold text-dash-accent hover:bg-dash-accent-soft">+ Add specification</button>
          </fieldset>
        </Sec>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dash-line bg-dash-surface/95 p-3 shadow-dash-lg backdrop-blur">
          <p className="text-[13px] text-dash-muted">{ready ? "Everything needed is filled in." : `${steps.filter((x) => !x.optional && x.done).length} of 3 required steps done`}</p>
          <button disabled={busy} className="inline-flex h-11 items-center rounded-xl bg-dash-cta px-8 text-[14px] font-bold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-60">{busy ? "Saving…" : submitLabel}</button>
        </div>
      </div>

      <aside aria-label="Preview" className="hidden xl:block">
        <div className="sticky top-24 space-y-3">
          <p className="text-[13px] font-semibold text-dash-muted">How shoppers will see it</p>
          <div className="overflow-hidden rounded-2xl border border-dash-line bg-dash-surface shadow-dash-sm">
            <div className="relative aspect-square bg-dash-subtle">
              {images[0] ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={images[0]} alt="" className="h-full w-full object-cover" />) : <span className="grid h-full place-items-center text-[13px] text-dash-muted">Cover photo</span>}
              {off ? <span className="absolute left-2 top-2 rounded-lg bg-dash-cta px-2 py-0.5 text-[12px] font-extrabold text-dash-on-fill">-{off}%</span> : null}
              {f.badge ? <span className="absolute right-2 top-2 rounded-lg bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">{f.badge}</span> : null}
            </div>
            <div className="space-y-1 p-3">
              <p className="line-clamp-2 min-h-[40px] text-[14px] font-medium">{f.title || "Your product title"}</p>
              <p className="flex items-baseline gap-2"><b className="text-[18px] text-dash-cta">{price ? formatPrice(price) : "৳—"}</b>{off ? <span className="text-[12px] text-dash-muted line-through">{formatPrice(was)}</span> : null}</p>
              <p className="text-[12px] text-dash-muted">{cat}</p>
              <p className={`text-[12px] font-semibold ${Number(f.stockQuantity) === 0 ? "text-dash-danger" : Number(f.stockQuantity) <= 5 ? "text-dash-warning" : "text-dash-success"}`}>{f.stockQuantity === "" ? "" : Number(f.stockQuantity) === 0 ? "Out of stock" : Number(f.stockQuantity) <= 5 ? `Only ${f.stockQuantity} left` : "In stock"}</p>
            </div>
          </div>
          {variants.some((v) => v.a && v.b) ? <p className="text-[12px] text-dash-muted">Options: {variants.filter((v) => v.a && v.b).map((v) => v.b).join(", ")}</p> : null}
        </div>
      </aside>
    </form>
  );
}

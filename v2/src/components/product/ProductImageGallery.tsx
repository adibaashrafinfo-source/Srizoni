"use client";
import { useState } from "react";
import ProductImage from "@/components/ui/ProductImage";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ProductImageGallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const list = images.length ? images : ["/images/products/placeholder.svg"];
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="flex gap-2 overflow-x-auto md:max-h-[560px] md:flex-col md:overflow-y-auto no-scrollbar" role="tablist" aria-label="Product images">
        {list.map((src, idx) => (
          <button key={src} role="tab" aria-selected={idx === i} onClick={() => setI(idx)} onMouseEnter={() => setI(idx)} className={`relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-md border-2 bg-srizoni-bg ${idx === i ? "border-srizoni-ink" : "border-transparent hover:border-[#ccc]"}`}>
            <ProductImage src={src} alt={`${title} view ${idx + 1}`} sizes="64px" className="object-cover" />
          </button>
        ))}
      </div>
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-lg bg-srizoni-bg"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
      >
        <ProductImage src={list[i]} alt={title} sizes="(min-width:1024px) 40vw, 100vw" className="object-cover transition-transform duration-150" style={zoom ? { transform: "scale(2)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined} priority />
        {list.length > 1 ? (
          <>
            <button type="button" aria-label="Previous image" onClick={() => setI((i - 1 + list.length) % list.length)} className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-srizoni-ink shadow hover:bg-white"><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Next image" onClick={() => setI((i + 1) % list.length)} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-srizoni-ink shadow hover:bg-white"><ChevronRight size={18} /></button>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-bold text-white">{i + 1} / {list.length}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}

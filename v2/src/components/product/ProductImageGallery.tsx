"use client";
import { useState } from "react";
import Image from "next/image";

export default function ProductImageGallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const list = images.length ? images : ["/images/products/placeholder.svg"];
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="flex gap-2 md:flex-col" role="tablist" aria-label="Product images">
        {list.map((src, idx) => (
          <button key={src} role="tab" aria-selected={idx === i} onClick={() => setI(idx)} onMouseEnter={() => setI(idx)} className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 bg-srizoni-bg ${idx === i ? "border-srizoni-orange" : "border-transparent"}`}>
            <Image src={src} alt={`${title} view ${idx + 1}`} fill sizes="64px" className="object-cover" unoptimized />
          </button>
        ))}
      </div>
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-xl bg-srizoni-bg"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
      >
        <Image src={list[i]} alt={title} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover transition-transform duration-150" style={zoom ? { transform: "scale(2)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined} priority unoptimized />
      </div>
    </div>
  );
}

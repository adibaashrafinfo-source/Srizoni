"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { HeroSlideItem } from "@/lib/site-config";

/**
 * Hero banner carousel — layout-spec.md section 2.1 (3–5 slides, auto-rotate).
 * Slides come from the admin storefront editor (HeroSlide table). With no
 * active slides the section is not rendered at all.
 *
 * Tone note: slides lean on black/charcoal/tint surfaces, never a full-bleed
 * orange fill — layout-spec.md's "Color usage rule" keeps orange as accent.
 */

const ROTATE_MS = 6000;

export default function HeroCarousel({ slides }: { slides: HeroSlideItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((next: number) => {
    setIndex(((next % slides.length) + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [paused, slides.length]);

  // Respect users who have asked for reduced motion: stop auto-rotation.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setPaused(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  if (slides.length === 0) return null;
  const slide = slides[index] ?? slides[0];

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={`hero__slide hero__slide--${slide.tone}`}>
        <p className="hero__eyebrow">{slide.eyebrow}</p>
        <h2 className="hero__headline">{slide.headline}</h2>
        <p className="hero__body">{slide.body}</p>
        <Link href={slide.href} className="btn btn--primary">
          {slide.ctaLabel}
        </Link>
      </div>

      <button
        type="button"
        className="hero__arrow hero__arrow--prev"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
      >
        ‹
      </button>
      <button
        type="button"
        className="hero__arrow hero__arrow--next"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
      >
        ›
      </button>

      <div className="hero__dots" role="tablist" aria-label="Choose slide">
        {slides.map((s, i) => (
          <button
            key={s.id ?? `slide-${i}`}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={s.headline}
            className={`hero__dot${i === index ? " hero__dot--active" : ""}`}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}

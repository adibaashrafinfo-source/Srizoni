/**
 * Generates a branded demo image (SVG) per product and angle: public/images/products/<slug>-<n>.svg.
 * Deterministic (same input, same file), works offline, and is committed to the repo because the
 * production server does not serve files added to public/ after it started.
 *
 *   npx tsx scripts/generate-product-images.ts
 */
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { PRODUCTS } from "../prisma/data/catalog";
import { slugify } from "../src/lib/slug";
import { iconFor } from "./product-icons";

const OUT = path.join(__dirname, "..", "public", "images", "products");
mkdirSync(OUT, { recursive: true });

// [light, mid, deep] per category
const PALETTE: Record<string, [string, string, string]> = {
  electronics: ["#eaf1ff", "#bcd2fb", "#1B3A7D"],
  fashion: ["#fff0f7", "#fbc4de", "#be185d"],
  "home-garden": ["#eefcf2", "#b7efc8", "#15803d"],
  beauty: ["#fff4e8", "#fed2a6", "#c2410c"],
  sports: ["#fff0f0", "#fdc4c4", "#b91c1c"],
  kids: ["#fffbe6", "#fdee9a", "#a16207"],
  kitchen: ["#eaf7ff", "#b5e1fb", "#0369a1"],
  automotive: ["#f1f3f5", "#cdd3da", "#374151"],
  pets: ["#f4f0ff", "#d5c8fb", "#6d28d9"],
  office: ["#e8fbf7", "#a9eee0", "#0f766e"],
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const W = "#ffffff";
const SHADE = "rgba(15,23,42,0.12)";

/** Simple object drawings on a 400x400 canvas, centred at (200,200). `a` = accent colour. */
const ICONS: Record<string, ((a: string) => string)[]> = {
  electronics: [
    (a) => `<rect x="140" y="70" width="120" height="250" rx="22" fill="${W}" stroke="${a}" stroke-width="6"/><rect x="152" y="96" width="96" height="190" rx="8" fill="${a}" opacity=".16"/><circle cx="200" cy="304" r="7" fill="${a}"/><rect x="180" y="80" width="40" height="6" rx="3" fill="${a}"/>`,
    (a) => `<rect x="170" y="60" width="60" height="70" rx="10" fill="${a}" opacity=".55"/><rect x="170" y="270" width="60" height="70" rx="10" fill="${a}" opacity=".55"/><circle cx="200" cy="200" r="86" fill="${W}" stroke="${a}" stroke-width="8"/><circle cx="200" cy="200" r="66" fill="${a}" opacity=".14"/><path d="M200 150v52l30 18" stroke="${a}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
    (a) => `<path d="M95 215a105 105 0 0 1 210 0" fill="none" stroke="${a}" stroke-width="16" stroke-linecap="round"/><rect x="80" y="205" width="48" height="90" rx="20" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="272" y="205" width="48" height="90" rx="20" fill="${W}" stroke="${a}" stroke-width="7"/>`,
    (a) => `<rect x="115" y="110" width="170" height="190" rx="26" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="140" y="140" width="120" height="16" rx="8" fill="${a}" opacity=".3"/><rect x="140" y="170" width="84" height="16" rx="8" fill="${a}" opacity=".3"/><circle cx="200" cy="252" r="16" fill="${a}"/>`,
  ],
  fashion: [
    (a) => `<path d="M140 90l-62 42 30 48 30-18v138h124V162l30 18 30-48-62-42c-8 22-30 34-54 34s-46-12-54-34z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>`,
    (a) => `<rect x="100" y="155" width="200" height="150" rx="24" fill="${W}" stroke="${a}" stroke-width="7"/><path d="M150 155v-24a50 50 0 0 1 100 0v24" fill="none" stroke="${a}" stroke-width="12" stroke-linecap="round"/><circle cx="200" cy="228" r="14" fill="${a}"/>`,
    (a) => `<path d="M170 70h60l22 70-22 20 40 170H130l40-170-22-20z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><path d="M165 158h70" stroke="${a}" stroke-width="7"/>`,
  ],
  "home-garden": [
    (a) => `<path d="M200 70l110 90v140H90V160z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><rect x="170" y="215" width="60" height="85" rx="6" fill="${a}" opacity=".3"/>`,
    (a) => `<path d="M130 120h140l30 60H100z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><rect x="190" y="180" width="20" height="120" fill="${a}"/><rect x="150" y="298" width="100" height="14" rx="7" fill="${a}"/>`,
    (a) => `<path d="M120 230h160l-18 80H138z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><path d="M200 230c0-60-40-80-70-88 4 44 24 78 70 88zM200 230c0-60 40-80 70-88-4 44-24 78-70 88z" fill="${a}" opacity=".5"/>`,
  ],
  beauty: [
    (a) => `<rect x="165" y="60" width="70" height="46" rx="12" fill="${a}"/><rect x="185" y="100" width="30" height="40" fill="${W}" stroke="${a}" stroke-width="6"/><rect x="140" y="138" width="120" height="170" rx="30" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="160" y="190" width="80" height="60" rx="10" fill="${a}" opacity=".2"/>`,
    (a) => `<rect x="150" y="170" width="100" height="140" rx="14" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="170" y="100" width="60" height="76" rx="8" fill="${a}"/><path d="M170 100l30-40 30 40z" fill="${a}"/>`,
    (a) => `<ellipse cx="200" cy="170" rx="95" ry="30" fill="${a}" opacity=".5"/><path d="M105 170v100c0 22 42 38 95 38s95-16 95-38V170" fill="${W}" stroke="${a}" stroke-width="7"/><ellipse cx="200" cy="170" rx="95" ry="30" fill="none" stroke="${a}" stroke-width="7"/>`,
  ],
  sports: [
    (a) => `<rect x="60" y="180" width="40" height="40" rx="8" fill="${a}"/><rect x="100" y="165" width="30" height="70" rx="8" fill="${a}"/><rect x="130" y="192" width="140" height="16" fill="${W}" stroke="${a}" stroke-width="5"/><rect x="270" y="165" width="30" height="70" rx="8" fill="${a}"/><rect x="300" y="180" width="40" height="40" rx="8" fill="${a}"/>`,
    (a) => `<rect x="110" y="120" width="180" height="170" rx="16" fill="${W}" stroke="${a}" stroke-width="7"/><path d="M110 170h180M110 220h180" stroke="${a}" stroke-width="6" opacity=".5"/><circle cx="290" cy="205" r="26" fill="${a}" opacity=".7"/>`,
    (a) => `<circle cx="200" cy="200" r="100" fill="${W}" stroke="${a}" stroke-width="8"/><path d="M100 200h200M200 100c-40 40-40 160 0 200M200 100c40 40 40 160 0 200" fill="none" stroke="${a}" stroke-width="6"/>`,
  ],
  kids: [
    (a) => `<circle cx="140" cy="110" r="32" fill="${a}" opacity=".7"/><circle cx="260" cy="110" r="32" fill="${a}" opacity=".7"/><circle cx="200" cy="190" r="86" fill="${W}" stroke="${a}" stroke-width="7"/><circle cx="170" cy="180" r="9" fill="${a}"/><circle cx="230" cy="180" r="9" fill="${a}"/><ellipse cx="200" cy="215" rx="26" ry="18" fill="${a}" opacity=".35"/><rect x="150" y="270" width="100" height="70" rx="30" fill="${W}" stroke="${a}" stroke-width="7"/>`,
    (a) => `<rect x="110" y="190" width="90" height="90" rx="10" fill="${a}"/><rect x="200" y="190" width="90" height="90" rx="10" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="155" y="100" width="90" height="90" rx="10" fill="${W}" stroke="${a}" stroke-width="7"/>`,
    (a) => `<rect x="120" y="110" width="160" height="200" rx="40" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="150" y="190" width="100" height="70" rx="14" fill="${a}" opacity=".25"/><path d="M160 110a40 40 0 0 1 80 0" fill="none" stroke="${a}" stroke-width="9"/>`,
  ],
  kitchen: [
    (a) => `<rect x="100" y="170" width="200" height="130" rx="18" fill="${W}" stroke="${a}" stroke-width="7"/><path d="M95 170h210" stroke="${a}" stroke-width="9"/><circle cx="200" cy="140" r="14" fill="${a}"/><rect x="60" y="195" width="40" height="14" rx="7" fill="${a}"/><rect x="300" y="195" width="40" height="14" rx="7" fill="${a}"/>`,
    (a) => `<path d="M120 130h160l-14 170H134z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><path d="M280 160c40 0 40 90 0 90" fill="none" stroke="${a}" stroke-width="12"/><path d="M160 80c-12 14 12 22 0 38M200 70c-12 14 12 22 0 46" stroke="${a}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>`,
    (a) => `<circle cx="200" cy="200" r="110" fill="${W}" stroke="${a}" stroke-width="8"/><circle cx="200" cy="200" r="70" fill="none" stroke="${a}" stroke-width="6" opacity=".5"/>`,
  ],
  automotive: [
    (a) => `<path d="M70 230l26-70c6-14 18-22 32-22h144c14 0 26 8 32 22l26 70v50H70z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><circle cx="130" cy="290" r="30" fill="${a}"/><circle cx="270" cy="290" r="30" fill="${a}"/><path d="M118 165h164" stroke="${a}" stroke-width="6" opacity=".5"/>`,
    (a) => `<circle cx="200" cy="200" r="110" fill="${a}"/><circle cx="200" cy="200" r="64" fill="${W}"/><circle cx="200" cy="200" r="16" fill="${a}"/>`,
    (a) => `<rect x="110" y="140" width="180" height="150" rx="26" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="140" y="110" width="120" height="40" rx="14" fill="${a}" opacity=".6"/>`,
  ],
  pets: [
    (a) => `<ellipse cx="200" cy="260" rx="62" ry="52" fill="${a}"/><ellipse cx="115" cy="190" rx="26" ry="36" fill="${a}"/><ellipse cx="160" cy="130" rx="26" ry="36" fill="${a}"/><ellipse cx="240" cy="130" rx="26" ry="36" fill="${a}"/><ellipse cx="285" cy="190" rx="26" ry="36" fill="${a}"/>`,
    (a) => `<path d="M95 190h210l-24 110H119z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="200" cy="190" rx="105" ry="24" fill="${a}" opacity=".35"/><circle cx="170" cy="190" r="8" fill="${a}"/><circle cx="215" cy="196" r="8" fill="${a}"/>`,
    (a) => `<circle cx="200" cy="190" r="100" fill="${W}" stroke="${a}" stroke-width="7"/><path d="M130 110l20 40M270 110l-20 40" stroke="${a}" stroke-width="10" stroke-linecap="round"/><circle cx="168" cy="185" r="10" fill="${a}"/><circle cx="232" cy="185" r="10" fill="${a}"/><path d="M185 225q15 14 30 0" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/>`,
  ],
  office: [
    (a) => `<rect x="105" y="110" width="190" height="130" rx="12" fill="${W}" stroke="${a}" stroke-width="7"/><rect x="125" y="130" width="150" height="90" rx="4" fill="${a}" opacity=".2"/><path d="M70 252h260l-20 28H90z" fill="${a}"/>`,
    (a) => `<rect x="125" y="80" width="150" height="240" rx="14" fill="${W}" stroke="${a}" stroke-width="7"/><path d="M155 130h90M155 165h90M155 200h60" stroke="${a}" stroke-width="7" opacity=".5" stroke-linecap="round"/><rect x="108" y="110" width="26" height="14" rx="7" fill="${a}"/><rect x="108" y="170" width="26" height="14" rx="7" fill="${a}"/><rect x="108" y="230" width="26" height="14" rx="7" fill="${a}"/>`,
    (a) => `<path d="M110 300l24-14 150-150 28 28-150 150z" fill="${W}" stroke="${a}" stroke-width="7" stroke-linejoin="round"/><path d="M284 136l22-22a20 20 0 0 1 28 28l-22 22z" fill="${a}"/>`,
  ],
};

function svg(slug: string, cat: string, n: number, title: string): string {
  const [light, mid, deep] = PALETTE[cat] ?? PALETTE.electronics;
  const icons = ICONS[cat] ?? ICONS.electronics;
  const h = hash(`${slug}:${n}`);
  const specific = iconFor(title);
  const icon = (specific ?? icons[(hash(slug) + n) % icons.length])(deep);
  const angle = [135, 160, 110, 200][n % 4];
  const rot = ((h % 9) - 4) * 2.2;
  const scale = (0.86 + ((h >> 4) % 14) / 100).toFixed(2);
  const bubbles = [0, 1, 2]
    .map((i) => `<circle cx="${(h >> (i * 5)) % 700 + 50}" cy="${(h >> (i * 4 + 2)) % 700 + 50}" r="${60 + ((h >> (i * 3)) % 90)}" fill="${mid}" opacity="${0.28 + i * 0.07}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
<defs><linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient></defs>
<rect width="800" height="800" fill="url(#g)"/>${bubbles}
<ellipse cx="400" cy="690" rx="${210 * Number(scale)}" ry="22" fill="${SHADE}"/>
<g transform="translate(400 400) rotate(${rot}) scale(${(Number(scale) * 2.05).toFixed(2)}) translate(-200 -200)">${icon}</g>
</svg>
`;
}

let count = 0;
for (const p of PRODUCTS) {
  const slug = slugify(p.title);
  for (let n = 0; n < 4; n++) {
    writeFileSync(path.join(OUT, `${slug}-${n + 1}.svg`), svg(slug, p.cat, n, p.title));
    count++;
  }
}
console.log(`wrote ${count} images for ${PRODUCTS.length} products`);

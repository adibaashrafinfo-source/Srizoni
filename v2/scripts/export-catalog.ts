/** Writes the demo catalogue as JSON (slug, title, category, colours) for scripts/ai_product_images.py. */
import { writeFileSync } from "fs";
import path from "path";
import { CATEGORIES, PRODUCTS } from "../prisma/data/catalog";
import { slugify } from "../src/lib/slug";

const cat = new Map(CATEGORIES.map((c) => [c.slug, c]));
const rows = PRODUCTS.map((p) => ({
  slug: slugify(p.title), title: p.title, category: cat.get(p.cat)?.name ?? p.cat, sub: p.sub !== undefined ? cat.get(p.cat)?.subs[p.sub] ?? null : null,
  colors: p.colors ?? [], specs: p.specs ?? [],
}));
writeFileSync(process.argv[2] ?? path.join(__dirname, "catalog.json"), JSON.stringify(rows, null, 1));
console.log(rows.length, "products");

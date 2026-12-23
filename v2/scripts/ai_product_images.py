#!/usr/bin/env python3
"""
Makes realistic AI product photos for the demo catalogue (4 per product) and saves them as WebP:
public/images/products/<slug>-<n>.webp

For each product the first image is generated from a text prompt; images 2-4 are edits of that first image, so all
four show the SAME product (same colour and design) from different angles. Resumable: products that already have
all four files are skipped.

  npx tsx scripts/export-catalog.ts scripts/catalog.json     # once, writes the product list
  OPENAI_API_KEY=... python3 scripts/ai_product_images.py     # needs Pillow:  pip install pillow
  options: --only <slug> --quality low|medium|high --workers 4 --out <dir> --catalog <file>

Only product titles and colours are sent to the image service. These are placeholders for the DEMO catalogue:
real sellers upload photos of their real products.
"""
import argparse, base64, concurrent.futures as cf, io, json, os, sys, time, urllib.error, urllib.request, uuid
from pathlib import Path
from PIL import Image

MODEL = os.environ.get("IMAGE_MODEL", "gpt-image-2")
KEY = os.environ.get("OPENAI_API_KEY", "dummy")  # in the managed environment the proxy adds the real key
STYLE = "Professional e-commerce product photo, clean light-grey seamless studio background, soft natural shadow, sharp focus, realistic, no text, no logos, no watermark, no people."
GUIDE = {
    "Fashion": "Show the garment or accessory alone, neatly presented (folded, on a hanger or on an invisible mannequin), no model.",
    "Kids": "Show the item alone, no children or babies in the picture.",
    "Beauty": "Show the product with its retail box or packaging beside it.",
    "Pets": "Show the product alone, no animals in the picture.",
}
SHOTS = [
    None,  # 1: generated from the text prompt
    "seen from a different angle (side or back view) so its design is clear",
    "in a close-up macro detail shot of its material and its key feature",
    "laid out neatly with its packaging and any included accessories, a simple in-use style arrangement without any person",
]

def post(url, body, headers, tries=5):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, data=body, headers=headers)
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code in (429, 500, 502, 503) and attempt < tries - 1:
                time.sleep(8 * (attempt + 1)); continue
            raise RuntimeError(f"HTTP {e.code}: {msg}")
        except (urllib.error.URLError, TimeoutError):
            if attempt < tries - 1: time.sleep(8 * (attempt + 1)); continue
            raise

def generate(prompt, quality):
    body = json.dumps({"model": MODEL, "prompt": prompt, "size": "1024x1024", "quality": quality, "n": 1}).encode()
    d = post("https://api.openai.com/v1/images/generations", body, {"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
    return base64.b64decode(d["data"][0]["b64_json"])

def edit(ref_png, prompt, quality):
    b = uuid.uuid4().hex; parts = []
    for k, v in {"model": MODEL, "prompt": prompt, "size": "1024x1024", "quality": quality, "n": "1"}.items():
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image"; filename="ref.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + ref_png + b"\r\n")
    parts.append(f"--{b}--\r\n".encode())
    d = post("https://api.openai.com/v1/images/edits", b"".join(parts), {"Content-Type": f"multipart/form-data; boundary={b}", "Authorization": f"Bearer {KEY}"})
    return base64.b64decode(d["data"][0]["b64_json"])

def save_webp(png, path):
    im = Image.open(io.BytesIO(png)).convert("RGB").resize((900, 900), Image.LANCZOS)
    im.save(path, "WEBP", quality=80, method=6)

def make(p, out, quality):
    slug = p["slug"]; files = [out / f"{slug}-{n}.webp" for n in (1, 2, 3, 4)]
    if all(f.exists() for f in files): return slug, "skipped"
    color = p["colors"][0] if p["colors"] else ""
    subject = f'{p["title"]}{f", {color} color" if color else ""}'
    guide = GUIDE.get(p["category"], "")
    hero = generate(f"{subject}. A single product, centered, front three-quarter view. {guide} {STYLE}", quality)
    save_webp(hero, files[0])
    keep = f"The exact same product, same design{f' and same {color} color' if color else ' and colors'}, never a different model."
    def one(i):
        png = edit(hero, f"{keep} Show it {SHOTS[i]}. {guide} {STYLE}", quality)
        save_webp(png, files[i])
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(one, (1, 2, 3)))
    return slug, "done"

def main():
    ap = argparse.ArgumentParser()
    here = Path(__file__).resolve().parent
    ap.add_argument("--catalog", default=str(here / "catalog.json")); ap.add_argument("--out", default=str(here.parent / "public" / "images" / "products"))
    ap.add_argument("--only"); ap.add_argument("--quality", default="medium"); ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args(); out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    items = [p for p in json.load(open(a.catalog)) if not a.only or p["slug"] == a.only]
    failed = []
    with cf.ThreadPoolExecutor(a.workers) as ex:
        futs = {ex.submit(make, p, out, a.quality): p["slug"] for p in items}
        for i, f in enumerate(cf.as_completed(futs), 1):
            try: slug, st = f.result(); print(f"[{i}/{len(items)}] {slug}: {st}", flush=True)
            except Exception as e: failed.append(futs[f]); print(f"[{i}/{len(items)}] {futs[f]}: FAILED {e}", flush=True)
    # The site reads this list to know which products have AI photos (the others keep their drawn illustration).
    done = sorted({f.name.rsplit("-", 1)[0] for f in out.glob("*-1.webp")} & {f.name.rsplit("-", 1)[0] for f in out.glob("*-4.webp")})
    manifest = here.parent / "src" / "lib" / "ai-product-images.json"
    manifest.write_text(json.dumps(done, indent=1) + "\n")
    print(f"manifest: {len(done)} products with AI photos")
    print("failed:", failed or "none")
    sys.exit(1 if failed else 0)

if __name__ == "__main__": main()

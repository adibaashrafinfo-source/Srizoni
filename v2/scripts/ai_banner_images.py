#!/usr/bin/env python3
"""
Home banner artwork: wide graphic banners with AI-generated models (not real people), saved as WebP to
public/images/banners/<name>.webp. The left part is kept empty because the headline and button are real HTML
text on top (editable in /admin/site). Existing files are skipped; delete one to make it again.

  OPENAI_API_KEY=... python3 scripts/ai_banner_images.py     # needs Pillow
Browsers cache /images/ for a week, so give changed artwork a NEW name.
"""
import base64, concurrent.futures as cf, io, json
from pathlib import Path
from PIL import Image
from ai_product_images import KEY, MODEL, post

BASE = ("Wide e-commerce website hero banner artwork, modern graphic design with bold geometric shapes, soft glows and subtle halftone accents. "
        "The LEFT 55 percent is a clean, simple, darker gradient background with no objects and no people, reserved for headline text. "
        "The subject is entirely in the RIGHT 40 percent, photorealistic fashion-campaign photography, framed from the waist up with clear headroom above the head. "
        "Fully clothed adults in tasteful everyday clothing. Absolutely no text, no letters, no numbers, no logos, no brand marks, no watermark. ")
BANNERS = {
    "deals": "A young Bangladeshi woman and man, smiling, holding plain colourful shopping bags, the man with headphones around his neck. Background: rich burnt orange to deep magenta.",
    "women-fashion": "A young Bangladeshi woman model in an elegant modern mustard and teal salwar kameez with dupatta, small handbag, confident smile. Background: deep magenta to warm orange.",
    "men-fashion": "A young Bangladeshi man model in a smart denim jacket over a white t-shirt, adjusting sunglasses, relaxed confident pose. Background: deep navy to royal blue.",
    "electronics": "A young Bangladeshi woman wearing modern wireless over-ear headphones, happily holding a smartphone, floating plain tech devices around her. Background: deep navy to electric blue.",
    "gadgets": "A young Bangladeshi man looking at a smartwatch on his wrist, wireless earbuds in his ears, a few floating plain gadgets around him. Background: deep emerald green to dark teal blue.",
}

def make(name, out):
    path = out / f"{name}.webp"
    if path.exists(): return name, "skipped"
    body = json.dumps({"model": MODEL, "prompt": BASE + BANNERS[name], "size": "2304x768", "quality": "medium", "n": 1}).encode()
    d = post("https://api.openai.com/v1/images/generations", body, {"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
    im = Image.open(io.BytesIO(base64.b64decode(d["data"][0]["b64_json"]))).convert("RGB")
    im.resize((1920, 640), Image.LANCZOS).save(path, "WEBP", quality=82, method=6)
    return name, f"done {path.stat().st_size // 1024} KB, {d.get('usage', {}).get('output_tokens')} output tokens"

if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "public" / "images" / "banners"
    out.mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(5) as ex:
        for name, st in ex.map(lambda n: make(n, out), BANNERS): print(name, st)

#!/usr/bin/env python3
"""
Photos for the seller page (/sell): AI-generated scenes with fictional people, saved as WebP in public/images/sell/
as <name>.webp (full width) and <name>-640.webp (phones). Existing files are skipped; delete one to make it again.

  OPENAI_API_KEY=... python3 scripts/ai_sell_images.py     # needs Pillow
Browsers cache /images/ for a week, so give changed artwork a NEW name.
"""
import base64, concurrent.futures as cf, io, json
from pathlib import Path
from PIL import Image
from ai_product_images import KEY, MODEL, post

BASE = ("Premium editorial photograph for a Bangladeshi online marketplace. Natural soft window light, warm orange and deep navy accents, "
        "shallow depth of field, photorealistic, candid and genuine, fully clothed adults in tasteful everyday Bangladeshi clothing. "
        "Absolutely no text, no letters, no numbers, no logos, no brand marks, no watermark; any screen shows only soft abstract blocks. ")
WIDE, TALL = "1536x1024", "1024x1536"
SHOTS = {
    "hero-seller": (WIDE, "A cheerful young Bangladeshi woman small-business owner standing in her bright home studio shop, taping a cardboard parcel, shelves of folded clothes and boxes behind her."),
    "add-products": (WIDE, "Close view of a Bangladeshi man photographing a handbag on a small tabletop with his smartphone, simple white backdrop, a laptop beside it."),
    "manage-orders": (WIDE, "A Bangladeshi woman checking orders on a laptop at a wooden work table surrounded by neatly stacked brown parcels."),
    "get-paid": (WIDE, "A Bangladeshi shop owner smiling while looking at his smartphone behind the counter of a small tidy gadget shop."),
    "seller-fashion": (TALL, "A Bangladeshi woman boutique owner arranging colourful sarees and kurtis on a rack in her small boutique."),
    "seller-gadget": (TALL, "A Bangladeshi man in a small electronics shop holding wireless headphones, shelves of plain gadget boxes behind him."),
    "seller-home": (TALL, "A Bangladeshi woman with handmade clay pottery, woven baskets and home decor in a sunny workshop."),
    "seller-food": (TALL, "A Bangladeshi young man arranging kitchenware and ceramic dinner sets on shelves in his small store."),
    "handover": (WIDE, "A Bangladeshi woman handing a sealed plain cardboard parcel to a delivery rider at her doorway, a motorbike with a plain delivery box behind."),
}

def make(name, out):
    path = out / f"{name}.webp"
    if path.exists(): return name, "skipped"
    size, scene = SHOTS[name]
    body = json.dumps({"model": MODEL, "prompt": BASE + scene, "size": size, "quality": "medium", "n": 1}).encode()
    d = post("https://api.openai.com/v1/images/generations", body, {"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
    im = Image.open(io.BytesIO(base64.b64decode(d["data"][0]["b64_json"]))).convert("RGB")
    full = 1200 if size == WIDE else 720
    for w, p in ((full, path), (640 if size == WIDE else 400, out / f"{name}-640.webp")):
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(p, "WEBP", quality=80, method=6)
    return name, f"done {path.stat().st_size // 1024} KB"

if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "public" / "images" / "sell"
    out.mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(5) as ex:
        for name, st in ex.map(lambda n: make(n, out), SHOTS): print(name, st, flush=True)

"""Small copies of the AI product photos, so phones do not download 900px pictures for a thumbnail.

Run after adding or changing public/images/products/*.webp:  python3 scripts/product_image_sizes.py
Writes w200/ and w450/ next to the originals; components/ui/ProductImage.tsx offers them to the browser.
"""
from pathlib import Path
from PIL import Image

SRC = Path(__file__).resolve().parent.parent / "public/images/products"
for width, quality in ((200, 78), (450, 80)):
    out = SRC / f"w{width}"
    out.mkdir(exist_ok=True)
    for f in sorted(SRC.glob("*.webp")):
        with Image.open(f) as im:
            im.convert("RGB").resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(out / f.name, quality=quality, method=6)
    print(out.name, sum(p.stat().st_size for p in out.glob("*.webp")) // 1024, "KB")

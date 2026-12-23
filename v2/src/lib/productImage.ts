import aiPhotos from "./ai-product-images.json";

/**
 * Demo product pictures. Products listed in ai-product-images.json have realistic AI-generated photos
 * (scripts/ai_product_images.py, WebP); the rest keep their drawn illustration (SVG). Both are committed
 * files, so the site works offline and nothing depends on a third-party image host. Real seller uploads replace them later.
 */
const HAS_PHOTOS = new Set<string>(aiPhotos);

export function getProductImage(slug: string, n = 1): string {
  return `/images/products/${slug}-${n}.${HAS_PHOTOS.has(slug) ? "webp" : "svg"}`;
}

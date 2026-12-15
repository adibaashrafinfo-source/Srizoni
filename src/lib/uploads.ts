import path from "node:path";
import { randomBytes } from "node:crypto";

/**
 * Product photo uploads.
 *
 * Files are written to UPLOAD_DIR (default: ./uploads-data next to the app, which a zip
 * upload never touches) and served by src/app/uploads/files/[name]/route.ts. They are not
 * put under public/: the production server only serves files that were in public/ when it
 * started, so a photo added later would 404 until the next restart.
 *
 * What is accepted: JPEG, PNG and WebP, found by the file's own first bytes (never by its
 * name or the type the browser claims). SVG and everything else is refused: an SVG can
 * carry script.
 */

export const UPLOAD_URL_PREFIX = "/uploads/files/";
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** Stored names are 32 hex characters + extension: nothing else is ever read from disk. */
export const UPLOAD_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export type ImageKind = { ext: "jpg" | "png" | "webp"; mime: "image/jpeg" | "image/png" | "image/webp" };

export const MIME_BY_EXT: Record<ImageKind["ext"], ImageKind["mime"]> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Which image type these bytes are, or null if it is not a JPEG, PNG or WebP. */
export function sniffImage(b: Uint8Array): ImageKind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return { ext: "png", mime: "image/png" };
  if (
    b.length >= 12 &&
    String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" &&
    String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export function uploadDir(env: NodeJS.ProcessEnv = process.env): string {
  const configured = (env.UPLOAD_DIR ?? "").trim();
  return configured ? path.resolve(configured) : path.join(process.cwd(), "uploads-data");
}

export function newUploadName(ext: ImageKind["ext"]): string {
  return `${randomBytes(16).toString("hex")}.${ext}`;
}

export function uploadUrl(name: string): string {
  return `${UPLOAD_URL_PREFIX}${name}`;
}

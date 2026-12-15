import { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MIME_BY_EXT, UPLOAD_NAME_RE, uploadDir, type ImageKind } from "@/lib/uploads";

// GET /uploads/files/<name>: serves a photo saved by POST /api/uploads.
// Only names of the exact shape we generate are read, so a request can never reach another file.
export async function GET(_req: NextRequest, { params }: { params: { name: string } }) {
  if (!UPLOAD_NAME_RE.test(params.name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(uploadDir(), params.name));
    const ext = params.name.split(".").pop() as ImageKind["ext"];
    return new Response(bytes, {
      headers: {
        "Content-Type": MIME_BY_EXT[ext],
        "Content-Length": String(bytes.length),
        "X-Content-Type-Options": "nosniff",
        // The name is random and the file never changes.
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

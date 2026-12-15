export const dynamic = "force-dynamic";
import { readFile } from "fs/promises";
import path from "path";
import { UPLOAD_DIR, UPLOAD_NAME, sniffImage } from "@/lib/uploads";

// Not under public/: a production Next server does not serve files added to public/ after it started.
export async function GET(_req: Request, { params }: { params: { name: string } }) {
  if (!UPLOAD_NAME.test(params.name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(UPLOAD_DIR, params.name));
    const kind = sniffImage(bytes);
    if (!kind) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": kind.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

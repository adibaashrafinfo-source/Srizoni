export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { authOptions } from "@/lib/auth";
import { apiSeller } from "@/lib/guard";
import { MAX_UPLOAD_BYTES, UPLOAD_DIR, sniffImage } from "@/lib/uploads";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const allowed = session?.user?.role === "admin" || (await apiSeller()) !== null;
  if (!allowed) return NextResponse.json({ error: "Approved sellers and admins only" }, { status: 403 });

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 4096) return NextResponse.json({ error: "Image is too large (max 2 MB)" }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Image is too large (max 2 MB)" }, { status: 413 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return NextResponse.json({ error: "Only JPEG, PNG or WebP images are allowed" }, { status: 415 });

  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}.${kind.ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), bytes, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/files/${name}` }, { status: 201 });
}

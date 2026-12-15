import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin";
import { getSessionVendor } from "@/lib/vendor";
import { isDemoMode } from "@/lib/demo";
import { limit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, newUploadName, sniffImage, uploadDir, uploadUrl } from "@/lib/uploads";

// POST /api/uploads   multipart/form-data with one field, "file"
// For approved vendors and admins (product photos). One photo per request; the form sends
// several one after another. Accepts JPEG, PNG and WebP up to 5 MB, decided from the file's
// own bytes. The stored name is random; the answer is { url } to put in the product's images.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: "Preview only: photo upload works once the database is connected." }, { status: 503 });

  const { admin } = await requireAdmin();
  const { vendor } = admin ? { vendor: null } : await getSessionVendor();
  if (!admin && !vendor) {
    const session = await getServerSession(authOptions);
    return session?.user
      ? NextResponse.json({ error: "Only approved stores and admins can upload photos." }, { status: 403 })
      : NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  const who = admin ? admin.id : vendor!.userId;
  const limited = limit(req, "upload", who);
  if (limited) return limited;

  // Refuse an oversized body before reading it.
  const length = Number(req.headers.get("content-length"));
  if (!Number.isFinite(length) || length <= 0) return NextResponse.json({ error: "Send the photo as a normal file upload." }, { status: 411 });
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return NextResponse.json({ error: "That photo is too big. The limit is 5 MB." }, { status: 413 });

  let file: FormDataEntryValue | null = null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return NextResponse.json({ error: "Send the photo as a normal file upload." }, { status: 400 });
  }
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: "That file is empty." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "That photo is too big. The limit is 5 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return NextResponse.json({ error: "Only JPEG, PNG or WebP photos can be uploaded." }, { status: 415 });

  const dir = uploadDir();
  const name = newUploadName(kind.ext);
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes, { flag: "wx" });
  } catch (err) {
    console.error("upload failed:", err instanceof Error ? err.message : "unknown error");
    return NextResponse.json({ error: "Could not save the photo. Try again." }, { status: 500 });
  }
  return NextResponse.json({ url: uploadUrl(name) }, { status: 201 });
}

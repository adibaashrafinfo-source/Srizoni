/**
 * Makes a chosen photo smaller in the browser before it is uploaded: at most `max` pixels on its long side, saved as
 * WebP. Phone photos are 3 to 8 MB; shoppers would otherwise download that for every product card (and the server
 * refuses anything over 2 MB). If the browser cannot do it, the original goes up and the server decides.
 */
export async function shrinkImage(file: File, max = 1200): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 200 * 1024) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    // Safari cannot write WebP and hands back a PNG instead; the size check below then decides.
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/webp", 0.85));
    return blob && blob.size < file.size ? new File([blob], "photo", { type: blob.type }) : file;
  } catch {
    return file;
  }
}

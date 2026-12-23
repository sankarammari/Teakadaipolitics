import { createClient } from "@/lib/supabase/client";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const LIMIT = 5 * 1024 * 1024;
const MAX_WIDTH = 2000;

/** Phone photos are often over the 5 MB limit; bring them down to web size first. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    if (bitmap.width <= MAX_WIDTH && file.size <= 1024 * 1024) return file;
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.86));
    return small && small.size < file.size ? small : file;
  } catch {
    return file;
  }
}

/** Uploads to the public "media" bucket as the signed-in user and returns the picture's URL. */
export async function uploadImage(file: File, name: string): Promise<{ url: string } | { error: string }> {
  if (!TYPES.includes(file.type)) return { error: "JPG, PNG, WebP, AVIF படங்கள் மட்டும்." };
  const image = await shrink(file);
  if (image.size > LIMIT) return { error: "படம் 5 MB-க்குள் இருக்க வேண்டும்." };
  const ext = image.type.split("/")[1].replace("jpeg", "jpg");
  const path = `articles/${name || "article"}-${Date.now()}.${ext}`;
  try {
    const media = createClient().storage.from("media");
    const { error } = await media.upload(path, image, { cacheControl: "31536000", upsert: false, contentType: image.type });
    if (error) return { error: `படம் பதிவேற்ற முடியவில்லை: ${error.message}` };
    return { url: media.getPublicUrl(path).data.publicUrl };
  } catch (e) {
    return { error: `படம் பதிவேற்ற முடியவில்லை: ${(e as Error).message}` };
  }
}

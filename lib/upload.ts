// Client-side helpers for uploads: images are converted to WebP and resized in the browser before upload;
// every file type has a strict size limit (checked here and again on the server).
export type UploadKind = "logo" | "cover" | "pdf";
export const LIMITS = {
  /** Largest image we accept from the person's computer (before compression). */
  imageInputMB: 15,
  /** After WebP compression. */
  logoMB: 0.3, coverMB: 1,
  pdfMB: 5,
} as const;
const MB = 1024 * 1024;
const DIMS: Record<"logo" | "cover", number> = { logo: 480, cover: 1400 };

/** Resize (keeping proportions) and encode as WebP, lowering quality until it fits the limit. */
export async function toWebp(file: File, kind: "logo" | "cover"): Promise<Blob> {
  if (!/^image\/(png|jpe?g|webp|gif|bmp)$/i.test(file.type)) throw new Error("Choose a PNG, JPG or WebP image.");
  if (file.size > LIMITS.imageInputMB * MB) throw new Error(`Images must be under ${LIMITS.imageInputMB} MB.`);
  const bmp = await createImageBitmap(file);
  const max = DIMS[kind];
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!; ctx.imageSmoothingQuality = "high"; ctx.drawImage(bmp, 0, 0, w, h);
  const limit = (kind === "logo" ? LIMITS.logoMB : LIMITS.coverMB) * MB;
  for (const q of [0.86, 0.78, 0.68, 0.56, 0.45]) {
    const blob: Blob | null = await new Promise(r => canvas.toBlob(r, "image/webp", q));
    if (!blob || blob.type !== "image/webp") throw new Error("This browser can't create WebP images. Try Chrome, Edge or Firefox.");
    if (blob.size <= limit) return blob;
  }
  throw new Error("This image is too detailed to compress under the limit. Try a simpler or smaller image.");
}

export function checkPdf(file: File) {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) throw new Error("Choose a PDF file.");
  if (file.size > LIMITS.pdfMB * MB) throw new Error(`PDFs must be ${LIMITS.pdfMB} MB or smaller (this one is ${(file.size / MB).toFixed(1)} MB). Try "Reduce file size" or "Save as smaller PDF" before uploading.`);
}

/** Upload to storage. The server checks permission and limits, then gives a one-time upload link. */
export async function upload(kind: UploadKind, file: File, scope?: { orgId?: string }): Promise<string> {
  let body: Blob; let type: string; let name = file.name;
  if (kind === "pdf") { checkPdf(file); body = file; type = "application/pdf"; }
  else { body = await toWebp(file, kind); type = "image/webp"; name = name.replace(/\.[a-z0-9]+$/i, "") + ".webp"; }
  const r = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, size: body.size, type, name, orgId: scope?.orgId }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Upload not allowed.");
  const put = await fetch(j.uploadUrl, { method: "PUT", headers: { "Content-Type": type, "x-upsert": "false" }, body });
  if (!put.ok) throw new Error("Upload failed. Please try again.");
  return j.publicUrl as string;
}
export const fmtMB = (bytes: number) => bytes < MB ? `${Math.round(bytes / 1024)} KB` : `${(bytes / MB).toFixed(1)} MB`;

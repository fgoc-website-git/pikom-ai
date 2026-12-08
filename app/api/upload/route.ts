import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { load } from "@/lib/server/db";
import { sessionUserId } from "@/lib/server/auth";
import { meFrom } from "@/lib/server/view";
import { isStaff, isSuper, fullAccess, canEditCompany } from "@/lib/engine";
export const dynamic = "force-dynamic";

const MB = 1024 * 1024;
/** Strict limits, enforced here and by the storage bucket. Images arrive already compressed to WebP. */
const RULES = {
  logo: { types: ["image/webp"], max: 0.3 * MB },
  cover: { types: ["image/webp"], max: 1 * MB },
  pdf: { types: ["application/pdf"], max: 5 * MB },
} as const;
type Kind = keyof typeof RULES;
const BUCKET = "ax-files";
const SB = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
let bucketReady = false;

async function ensureBucket() {
  if (bucketReady) return;
  const h = { Authorization: `Bearer ${KEY}`, apikey: KEY, "Content-Type": "application/json" };
  const spec = { public: true, file_size_limit: 5 * MB, allowed_mime_types: ["image/webp", "application/pdf"] };
  const r = await fetch(`${SB}/storage/v1/bucket`, { method: "POST", headers: h, body: JSON.stringify({ id: BUCKET, name: BUCKET, ...spec }) });
  if (!r.ok) await fetch(`${SB}/storage/v1/bucket/${BUCKET}`, { method: "PUT", headers: h, body: JSON.stringify({ id: BUCKET, ...spec }) });
  bucketReady = true;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const kind = b.kind as Kind; const rule = RULES[kind];
  if (!rule) return NextResponse.json({ error: "Unknown upload type." }, { status: 400 });
  const size = Number(b.size), type = String(b.type || "");
  if (!rule.types.includes(type as never)) return NextResponse.json({ error: kind === "pdf" ? "Only PDF files can be uploaded here." : "Images must be converted to WebP first." }, { status: 400 });
  if (!(size > 0) || size > rule.max) return NextResponse.json({ error: `File is too large. The limit is ${rule.max / MB} MB.` }, { status: 413 });
  const db = await load(); const me = meFrom(db, await sessionUserId());
  if (!me) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const orgId = typeof b.orgId === "string" ? b.orgId : "";
  const allowed = kind === "logo" ? (isSuper(me) || (!!orgId && canEditCompany(me, orgId))) : kind === "cover" ? isStaff(me) : fullAccess(me);
  if (!allowed) return NextResponse.json({ error: "Your account can't upload this." }, { status: 403 });
  const safe = String(b.name || "file").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "").slice(-60) || "file";
  const key = `${kind}/${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}-${safe}`;

  if (SB && KEY) {
    try {
      await ensureBucket();
      const r = await fetch(`${SB}/storage/v1/object/upload/sign/${BUCKET}/${key}`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, "Content-Type": "application/json" }, body: "{}" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.message || r.statusText);
      return NextResponse.json({ uploadUrl: `${SB}/storage/v1${j.url}`, publicUrl: `${SB}/storage/v1/object/public/${BUCKET}/${key}` });
    } catch (e) {
      console.error("upload sign", e);
      return NextResponse.json({ error: "File storage isn't available right now. Please try again later." }, { status: 503 });
    }
  }
  // Local development without storage: files go to public/uploads.
  if (process.env.NODE_ENV === "production" && !process.env.AX_LOCAL_UPLOADS) return NextResponse.json({ error: "File storage isn't set up." }, { status: 503 });
  return NextResponse.json({ uploadUrl: `/api/upload?key=${encodeURIComponent(key)}&max=${rule.max}`, publicUrl: `/uploads/${key}` });
}

/** Local-development upload target only (used when no storage is configured). */
export async function PUT(req: Request) {
  if (SB && KEY) return NextResponse.json({ error: "Not available." }, { status: 404 });
  if (process.env.NODE_ENV === "production" && !process.env.AX_LOCAL_UPLOADS) return NextResponse.json({ error: "Not available." }, { status: 404 });
  const u = new URL(req.url); const key = u.searchParams.get("key") || ""; const max = Number(u.searchParams.get("max") || 0);
  if (!/^(logo|cover|pdf)\/\d{4}-\d{2}\/[a-z0-9.-]+$/.test(key)) return NextResponse.json({ error: "Bad key" }, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > Math.min(max || 5 * MB, 5 * MB)) return NextResponse.json({ error: "Too large" }, { status: 413 });
  const file = path.join(process.cwd(), "public", "uploads", key);
  await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, buf);
  return NextResponse.json({ ok: true });
}

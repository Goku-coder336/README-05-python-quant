import crypto from "node:crypto";
import sharp from "sharp";
import { one, pool, q } from "./db";
import { deleteObject, publicUrl, putObject, signedUrl } from "./storage";

export const MAX_BYTES = 8 * 1024 * 1024;        // per original file
export const MAX_PER_OWNER = { vendor: 12, service: 10, equipment: 10 } as const;
const MAX_SIDE = 1600;

export type OwnerKind = keyof typeof MAX_PER_OWNER;
export type Photo = { id: string; url: string; width: number; height: number; alt: string };

// Only real JPEG, PNG, WebP or HEIC images, checked by their first bytes, not the file name.
function sniff(b: Buffer) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  if (b.subarray(4, 8).toString("ascii") === "ftyp" && /heic|heix|mif1|msf1/.test(b.subarray(8, 12).toString("ascii"))) return "heic";
  return null;
}

/** The vendor that owns the thing, if the signed-in user owns that vendor. */
async function ownerVendor(kind: OwnerKind, ownerId: string, userId: string) {
  const sql = kind === "vendor" ? `select v.id from vendors v where v.id = $1 and v.owner_id = $2`
    : kind === "service" ? `select v.id from services s join vendors v on v.id = s.vendor_id where s.id = $1 and v.owner_id = $2`
    : `select v.id from equipment e join vendors v on v.id = e.vendor_id where e.id = $1 and v.owner_id = $2`;
  return (await one<{ id: string }>(sql, [ownerId, userId]))?.id ?? null;
}

/** Checks, re-encodes and stores one image, then records it. Returns an error message, or null when saved. */
async function storeImage(vendorId: string, kind: string, ownerId: string, f: File, uploadedBy: string | null, priv = false): Promise<string | null> {
  if (f.size > MAX_BYTES) return `${f.name}: larger than 8 MB.`;
  const raw = Buffer.from(await f.arrayBuffer());
  if (!sniff(raw)) return `${f.name}: not a JPEG, PNG, WebP or HEIC photo.`;
  try {
    // Re-encode: fixes rotation, resizes, and drops all metadata (including GPS location).
    const { data, info } = await sharp(raw, { limitInputPixels: 60_000_000 }).rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const key = `${priv ? "evidence/" : ""}${vendorId}/${kind}/${crypto.randomUUID()}.webp`;
    await putObject(key, data, "image/webp", { private: priv });
    await pool.query(`insert into media (vendor_id, owner_kind, owner_id, storage_key, width, height, bytes, uploaded_by, sort)
      values ($1,$2,$3,$4,$5,$6,$7,$8, coalesce((select max(sort)+1 from media where owner_kind=$2 and owner_id=$3),0))`, [vendorId, kind, ownerId, key, info.width, info.height, data.length, uploadedBy]);
    return null;
  } catch { return `${f.name}: could not read this image.`; }
}

export async function uploadPhotos(userId: string, kind: OwnerKind, ownerId: string, files: File[]): Promise<{ added: number; errors: string[] }> {
  const vendorId = await ownerVendor(kind, ownerId, userId);
  if (!vendorId) return { added: 0, errors: ["You can only add photos to your own business."] };
  const count = (await one<{ n: number }>(`select count(*)::int as n from media where owner_kind = $1 and owner_id = $2`, [kind, ownerId]))!.n;
  const room = MAX_PER_OWNER[kind] - count;
  const errors: string[] = []; let added = 0;
  if (room <= 0) return { added, errors: [`You already have ${MAX_PER_OWNER[kind]} photos here. Delete one to add another.`] };
  for (const f of files.slice(0, room)) {
    const r = await storeImage(vendorId, kind, ownerId, f, null);
    if (r) errors.push(r); else added++;
  }
  if (files.length > room) errors.push(`Only ${room} more photo${room === 1 ? "" : "s"} fit here, so the rest were skipped.`);
  return { added, errors };
}

export async function deletePhoto(userId: string, mediaId: string) {
  const row = await one<{ key: string }>(`delete from media m using vendors v where m.id = $1 and v.id = m.vendor_id and v.owner_id = $2 and m.owner_kind not in ('handover','return') returning m.storage_key as key`, [mediaId, userId]);
  if (row) await deleteObject(row.key);
  return !!row;
}

export async function makeCover(userId: string, mediaId: string) {
  await pool.query(`update media m set sort = -1 from vendors v where m.id = $1 and v.id = m.vendor_id and v.owner_id = $2 and m.owner_kind not in ('handover','return')`, [mediaId, userId]);
  await pool.query(`with o as (select m.owner_kind, m.owner_id from media m where m.id = $1)
    update media x set sort = r.rn from (select id, row_number() over (order by sort, created_at) - 1 as rn from media where (owner_kind, owner_id) = (select owner_kind, owner_id from o)) r where x.id = r.id`, [mediaId]);
}

const toPhoto = (r: { id: string; key: string; width: number; height: number; alt: string }): Photo => ({ id: r.id, url: publicUrl(r.key), width: r.width, height: r.height, alt: r.alt });

export async function photosFor(kind: OwnerKind, ownerId: string): Promise<Photo[]> {
  return (await q<{ id: string; key: string; width: number; height: number; alt: string }>(
    `select id, storage_key as key, width, height, alt from media where owner_kind = $1 and owner_id = $2 order by sort, created_at`, [kind, ownerId])).map(toPhoto);
}

/** First photo for each listing, for cards. */
export async function coversFor(items: { kind: "service" | "equipment"; id: string }[]): Promise<Map<string, Photo>> {
  if (!items.length) return new Map();
  const rows = await q<{ id: string; key: string; width: number; height: number; alt: string; owner_id: string }>(
    `select distinct on (owner_id) id, storage_key as key, width, height, alt, owner_id from media
     where (owner_kind, owner_id) in (select * from unnest($1::text[], $2::text[])) order by owner_id, sort, created_at`,
    [items.map(i => i.kind), items.map(i => i.id)]);
  return new Map(rows.map(r => [r.owner_id, toPhoto(r)]));
}

// ---------- gear handover and return ----------
export type Stage = "handover" | "return";
export const MAX_PER_STAGE = 10;
export type EvidencePhoto = Photo & { by: "vendor" | "customer"; at: string };

/** Gear bookings that are confirmed or done: the vendor's owner or the customer may add photos. */
async function evidenceAccess(bookingId: string, userId: string) {
  return one<{ vendorId: string; role: "vendor" | "customer" }>(`select b.vendor_id as "vendorId", case when v.owner_id = $2 then 'vendor' else 'customer' end as role
    from bookings b join vendors v on v.id = b.vendor_id
    where b.id = $1 and b.item_kind = 'equipment' and b.status in ('accepted','completed') and (v.owner_id = $2 or b.customer_id = $2)`, [bookingId, userId]);
}

export async function uploadEvidence(userId: string, bookingId: string, stage: Stage, files: File[]): Promise<{ added: number; errors: string[] }> {
  const a = await evidenceAccess(bookingId, userId);
  if (!a) return { added: 0, errors: ["Photos can be added once the rental is confirmed, by the customer or the gear owner."] };
  const count = (await one<{ n: number }>(`select count(*)::int as n from media where owner_kind = $1 and owner_id = $2`, [stage, bookingId]))!.n;
  const room = MAX_PER_STAGE - count; const errors: string[] = []; let added = 0;
  if (room <= 0) return { added, errors: [`${MAX_PER_STAGE} ${stage} photos is the limit.`] };
  for (const f of files.slice(0, room)) { const r = await storeImage(a.vendorId, stage, bookingId, f, userId, true); if (r) errors.push(r); else added++; }
  if (files.length > room) errors.push(`Only ${room} more photo${room === 1 ? "" : "s"} fit, so the rest were skipped.`);
  return { added, errors };
}

/** Only call after the caller has checked the viewer is the booking's customer or vendor (canViewBooking). */
export async function evidenceFor(bookingId: string): Promise<Record<Stage, EvidencePhoto[]>> {
  const rows = await q<{ id: string; key: string; width: number; height: number; alt: string; owner_kind: Stage; by: "vendor" | "customer"; at: string }>(
    `select m.id, m.storage_key as key, m.width, m.height, m.alt, m.owner_kind,
       case when m.uploaded_by = v.owner_id then 'vendor' else 'customer' end as by, to_char(m.created_at at time zone 'Asia/Kolkata', 'DD Mon YYYY, HH24:MI') as at
     from media m join vendors v on v.id = m.vendor_id where m.owner_kind in ('handover','return') and m.owner_id = $1 order by m.created_at`, [bookingId]);
  const out: Record<Stage, EvidencePhoto[]> = { handover: [], return: [] };
  for (const r of rows) out[r.owner_kind].push({ ...toPhoto(r), url: await signedUrl(r.key), by: r.by, at: r.at });
  return out;
}

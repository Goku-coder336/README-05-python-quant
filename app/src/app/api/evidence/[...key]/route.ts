import { currentUser } from "@/lib/auth";
import { canViewBooking } from "@/lib/data";
import { one } from "@/lib/db";
import { readLocal } from "@/lib/storage";

// Development only: serves private handover and return photos from .uploads-private/.
// In production the app hands out short-lived Supabase signed links instead.
const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!/^evidence\/[\w-]+\/(handover|return)\/[\w-]+\.webp$/.test(key)) return notFound();
  const user = await currentUser(); if (!user) return notFound();
  const m = await one<{ bookingId: string }>(`select owner_id as "bookingId" from media where storage_key = $1 and owner_kind in ('handover','return')`, [key]);
  if (!m || !(await canViewBooking(m.bookingId, user.id))) return notFound();
  const body = await readLocal(key, { private: true });
  if (!body) return notFound();
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

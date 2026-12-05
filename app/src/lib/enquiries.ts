import { timingSafeEqual } from "node:crypto";
import { one, pool, q } from "./db";

export type Enquiry = { id: string; source: string; callerName: string | null; callerPhone: string | null; eventType: string | null; eventDate: string | null;
  city: string | null; question: string; urgent: boolean; language: string | null; conversationId: string | null; status: "new" | "called_back" | "closed"; createdAt: string };
export type EnquiryInput = { callerName: string; callerPhone: string; eventType?: string; eventDate?: string; city?: string; question: string; urgent?: boolean; language?: string; conversationId?: string };

const COLS = `id, source, caller_name as "callerName", caller_phone as "callerPhone", event_type as "eventType", to_char(event_date,'YYYY-MM-DD') as "eventDate",
  city, question, urgent, language, conversation_id as "conversationId", status, created_at as "createdAt"`;

/** True only when VOICE_WEBHOOK_SECRET is set and the header matches (timing-safe). */
export function voiceKeyOk(req: Request) {
  const secret = process.env.VOICE_WEBHOOK_SECRET; const got = req.headers.get("x-utsella-voice-key");
  if (!secret || !got) return false;
  const a = Buffer.from(got), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createEnquiry(i: EnquiryInput) {
  const r = (await one<{ id: string }>(`insert into enquiries (caller_name, caller_phone, event_type, event_date, city, question, urgent, language, conversation_id)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`, [i.callerName, i.callerPhone, i.eventType ?? null, i.eventDate ?? null, i.city ?? null, i.question, !!i.urgent, i.language ?? null, i.conversationId ?? null]))!;
  return r.id;
}
export const listEnquiries = () => q<Enquiry>(`select ${COLS} from enquiries order by created_at desc limit 200`);
export async function setEnquiryStatus(id: string, status: "called_back" | "closed") {
  await pool.query(`update enquiries set status = $2 where id = $1`, [id, status]);
}

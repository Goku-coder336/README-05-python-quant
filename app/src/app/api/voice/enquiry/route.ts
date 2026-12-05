import { NextResponse } from "next/server";
import { z } from "zod";
import { createEnquiry, voiceKeyOk } from "@/lib/enquiries";
import { pool } from "@/lib/db";
import { processOutbox } from "@/lib/notify";
import { limited } from "@/lib/ratelimit";

const Body = z.object({
  caller_name: z.string().trim().min(1).max(120), caller_phone: z.string().trim().min(3).max(40),
  event_type: z.string().trim().max(80).optional(), event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), city: z.string().trim().max(80).optional(),
  question: z.string().trim().min(1).max(2000), urgent: z.boolean().optional(), language: z.string().trim().max(40).optional(), conversation_id: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  if (!voiceKeyOk(req)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (await limited("voice-enquiry", 60, 3600_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const d = p.data;
  if (d.event_date && Number.isNaN(Date.parse(d.event_date))) return NextResponse.json({ error: "Invalid event_date" }, { status: 400 });
  const id = await createEnquiry({ callerName: d.caller_name, callerPhone: d.caller_phone, eventType: d.event_type, eventDate: d.event_date, city: d.city,
    question: d.question, urgent: d.urgent, language: d.language, conversationId: d.conversation_id });
  const to = process.env.ADMIN_EMAIL;
  if (to) {
    const APP = process.env.APP_URL ?? "http://localhost:3000";
    const body = `${d.urgent ? "URGENT. " : ""}New call enquiry (${id.slice(0, 8)}).\n\nCaller: ${d.caller_name}, ${d.caller_phone}\nEvent: ${d.event_type ?? "not given"}${d.event_date ? ` on ${d.event_date}` : ""}\nCity: ${d.city ?? "not given"}\nLanguage: ${d.language ?? "not given"}\n\nQuestion: ${d.question}\n\nReview it here: ${APP}/admin/enquiries\n\nUtsella`;
    await pool.query(`insert into notifications (to_address, subject, body, kind, booking_id) values ($1,$2,$3,'enquiry.voice',null)`, [to, d.urgent ? "Urgent call enquiry" : "New call enquiry", body]);
    void processOutbox().catch(() => {});
  }
  return NextResponse.json({ ok: true, reference: id.slice(0, 8) });
}

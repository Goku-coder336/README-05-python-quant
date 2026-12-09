import { NextResponse } from "next/server";
import { z } from "zod";
import { aiConfigured, runAssistant } from "@/lib/ai";
import { limited } from "@/lib/ratelimit";

const Body = z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) })).min(1).max(20) })
  .refine(b => b.messages[b.messages.length - 1].role === "user", "Last message must be from the user");

export async function POST(req: Request) {
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (await limited("assistant", 30, 3600_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  return NextResponse.json({ reply: await runAssistant(p.data.messages) });
}

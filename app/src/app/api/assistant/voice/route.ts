import { NextResponse } from "next/server";
import { limited } from "@/lib/ratelimit";

const MAX = 3 * 1024 * 1024;

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (await limited("assistant-voice", 30, 3600_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") ?? form?.get("audio");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Audio file needed" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Audio is too large (3 MB at most)" }, { status: 413 });
  if (!file.type.startsWith("audio/")) return NextResponse.json({ error: "Audio files only" }, { status: 415 });
  const out = new FormData();
  out.append("model_id", "scribe_v1");
  out.append("file", file, file.name || "speech");
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: out }).catch(() => null);
  if (!r || !r.ok) return NextResponse.json({ error: "Could not turn the audio into text" }, { status: 502 });
  const j = await r.json().catch(() => null) as { text?: string; language_code?: string } | null;
  return NextResponse.json({ text: (j?.text ?? "").trim(), language_code: j?.language_code ?? null });
}

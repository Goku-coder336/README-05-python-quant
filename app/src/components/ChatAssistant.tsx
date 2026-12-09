"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
const MAX_SECONDS = 60;
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>)]+)|(\/(?:s|e|quotes\/new)(?:\/[\w-]+)?)/g;

/** Turns markdown links, plain URLs and Utsella paths into links. Everything else stays plain text. */
function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = []; let last = 0; let k = 0;
  const href = (u: string) => { try { const x = new URL(u, "http://x"); if (u.startsWith("/")) return u; return x.protocol === "http:" || x.protocol === "https:" ? u : null; } catch { return null; } };
  for (const m of text.matchAll(LINK)) {
    out.push(text.slice(last, m.index));
    const label = m[1] ?? m[3] ?? m[4]; const url = m[2] ?? m[3] ?? m[4]; const h = href(url);
    if (!h) out.push(m[0]);
    else if (h.startsWith("/")) out.push(<Link key={k++} href={h} className="underline">{label}</Link>);
    else out.push(<a key={k++} href={h} target="_blank" rel="noopener noreferrer" className="underline">{label}</a>);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out.map((n, i) => <Fragment key={i}>{n}</Fragment>)}</>;
}

export function ChatAssistant() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rec, setRec] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs, busy]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); recorder.current?.stream.getTracks().forEach(t => t.stop()); }, []);

  async function send() {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...msgs, { role: "user" as const, content }];
    setMsgs(next); setText(""); setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next.slice(-20) }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.reply) setMsgs([...next, { role: "assistant", content: j.reply }]);
      else setErr(r.status === 429 ? "Too many questions for now. Please try again later." : "The assistant could not answer. Please try again.");
    } catch { setErr("The assistant could not answer. Please check your connection and try again."); }
    setBusy(false);
  }

  async function toggleMic() {
    if (rec) { recorder.current?.stop(); return; }
    setErr("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setErr("Voice input is not available in this browser. You can type instead."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        if (timer.current) clearTimeout(timer.current);
        stream.getTracks().forEach(t => t.stop()); setRec(false);
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        if (!blob.size) return;
        setTranscribing(true);
        try {
          const fd = new FormData(); fd.append("file", blob, "speech");
          const r = await fetch("/api/assistant/voice", { method: "POST", body: fd });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.text) setText(t => (t ? t + " " : "") + j.text);
          else setErr(r.ok ? "I could not hear anything. Please try again." : r.status === 413 ? "That recording is too long. Please keep it under a minute." : "Voice input did not work. You can type instead.");
        } catch { setErr("Voice input did not work. You can type instead."); }
        setTranscribing(false);
      };
      recorder.current = mr; mr.start(); setRec(true);
      timer.current = setTimeout(() => { if (mr.state === "recording") mr.stop(); }, MAX_SECONDS * 1000);
    } catch { setErr("Microphone access was blocked. You can type instead."); }
  }

  return (
    <div className="card mt-4 p-4 md:p-6">
      <div className="space-y-3" aria-live="polite">
        {msgs.length === 0 && <p className="text-muted">Tell me about your event: what, when, where, how many guests and your budget.</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-brown text-brown-on" : "border border-line"}`}>{m.role === "assistant" ? <Rich text={m.content} /> : m.content}</p>
          </div>
        ))}
        {busy && <p className="text-sm text-muted">Thinking...</p>}
        <div ref={end} />
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      <div className="mt-4 flex items-end gap-2">
        <label htmlFor="chat-box" className="sr-only">Your message</label>
        <textarea id="chat-box" className="input h-auto min-h-[3rem] flex-1 py-3" rows={2} maxLength={2000} value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button type="button" className={rec ? "btn-primary" : "btn-line"} onClick={toggleMic} disabled={transcribing || busy} aria-pressed={rec} aria-label={rec ? "Stop recording" : "Speak your question"}>
          {rec ? "Listening… Stop" : transcribing ? "Working…" : "Mic"}
        </button>
        <button type="button" className="btn-primary" disabled={busy || !text.trim()} onClick={send}>Send</button>
      </div>
      <p className="mt-3 text-xs text-muted">Ask in any language, by typing or voice. Answers use only listings on Utsella. Voice is turned into text by our speech provider.</p>
    </div>
  );
}

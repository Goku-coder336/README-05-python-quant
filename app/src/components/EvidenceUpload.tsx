"use client";
import { useActionState, useEffect, useRef } from "react";
import { uploadEvidenceAction, type PhotoState } from "@/app/actions";
export function EvidenceUpload({ bookingId, stage }: { bookingId: string; stage: "handover" | "return" }) {
  const [state, action, pending] = useActionState<PhotoState, FormData>(uploadEvidenceAction, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const id = `ev-${stage}`;
  return (
    <form ref={ref} action={action} className="mt-3 grid gap-2">
      <input type="hidden" name="bookingId" value={bookingId} /><input type="hidden" name="stage" value={stage} />
      <label htmlFor={id} className="text-sm font-medium">Add {stage} photos</label>
      <input id={id} name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/heic" capture="environment" multiple className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-latte file:px-4 file:py-2 file:text-ink" />
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-success">{state.ok}</p>}
      <button className="btn-line w-fit !py-2" disabled={pending}>{pending ? "Uploading…" : "Upload"}</button>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { submitQuoteAction, type FormState } from "@/app/actions";

export type MyQuote = { totalMinor: number; included: string; notIncluded: string; dateFree: boolean; note: string } | null;
export function QuoteForm({ requestId, vendorId, handle, currency, existing }: { requestId: string; vendorId: string; handle: string; currency: string; existing: MyQuote }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitQuoteAction, {});
  const f = state.fields ?? {}; const id = `q-${requestId}`;
  return (
    <form action={action} className="mt-4 grid gap-3" noValidate>
      <input type="hidden" name="requestId" value={requestId} /><input type="hidden" name="vendorId" value={vendorId} /><input type="hidden" name="handle" value={handle} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor={`${id}-t`}>Total price ({currency})</label><input className="input" id={`${id}-t`} name="total" type="number" min="1" inputMode="decimal" defaultValue={f.total ?? (existing ? existing.totalMinor / 100 : "")} required /></div>
        <div><label className="label" htmlFor={`${id}-d`}>Free on the date?</label>
          <select className="input" id={`${id}-d`} name="dateFree" defaultValue={f.dateFree ?? (existing ? (existing.dateFree ? "yes" : "no") : "yes")}><option value="yes">Yes</option><option value="no">No</option></select></div>
      </div>
      <div><label className="label" htmlFor={`${id}-i`}>What is included</label><textarea className="input h-20 py-2 text-sm" id={`${id}-i`} name="included" maxLength={1000} defaultValue={f.included ?? existing?.included ?? ""} required /></div>
      <div><label className="label" htmlFor={`${id}-n`}>What is not included <span className="font-normal text-muted">(optional)</span></label><textarea className="input h-16 py-2 text-sm" id={`${id}-n`} name="notIncluded" maxLength={1000} defaultValue={f.notIncluded ?? existing?.notIncluded ?? ""} /></div>
      <div><label className="label" htmlFor={`${id}-o`}>Note to the customer <span className="font-normal text-muted">(optional)</span></label><input className="input" id={`${id}-o`} name="note" maxLength={500} defaultValue={f.note ?? existing?.note ?? ""} /></div>
      {state.error && <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm text-danger">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-xl bg-sage px-4 py-3 text-sm text-success">Quote saved. The customer has been told.</p>}
      <button className="btn-primary w-fit !py-2" disabled={pending}>{pending ? "Saving..." : existing ? "Update quote" : "Send quote"}</button>
    </form>
  );
}

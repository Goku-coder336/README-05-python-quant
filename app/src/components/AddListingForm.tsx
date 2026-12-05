"use client";
import { useActionState, useState, useEffect, useRef } from "react";
import { STYLES } from "@/lib/format";
import { addListing, updateListingAction, type FormState } from "@/app/actions";

type Cat = { id: string; name: string; kind: "service" | "equipment" };
export type ListingInitial = { kind: "service" | "equipment"; id: string; categoryId: string; title: string; description: string; price: number;
  deposit?: number; units?: number; needsOperator?: boolean; handover?: "pickup" | "delivery" | "both"; deliveryFee?: number; setupIncluded?: boolean;
  maxGuests?: number | null; styles?: string[]; included?: string };
export function AddListingForm({ handle, categories, currency, initial }: { handle: string; categories: Cat[]; currency: string; initial?: ListingInitial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(initial ? updateListingAction : addListing, {});
  const [catId, setCatId] = useState(initial?.categoryId ?? ""); const kind = categories.find(c => c.id === catId)?.kind;
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok && !initial) { ref.current?.reset(); setCatId(""); } }, [state]);
  const done = state.ok && !initial;
  return (
    <form ref={ref} action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="handle" value={handle} />
      {initial && <><input type="hidden" name="kind" value={initial.kind} /><input type="hidden" name="id" value={initial.id} /></>}
      {initial && <input type="hidden" name="categoryId" value={initial.categoryId} />}
      <div><label className="label" htmlFor="categoryId">What are you listing?</label>
        <select className="input" id="categoryId" name="categoryId" value={catId} onChange={e => setCatId(e.target.value)} disabled={!!initial} required>
          <option value="">Choose a category</option>
          <optgroup label="Services">{categories.filter(c => c.kind === "service").map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
          <optgroup label="Gear for rent">{categories.filter(c => c.kind === "equipment").map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
        </select></div>
      <div><label className="label" htmlFor="title">Title</label><input className="input" id="title" name="title" defaultValue={initial?.title} placeholder={kind === "equipment" ? "Compact PA kit for 80 guests" : "Bridal look with saree draping"} required /></div>
      <div><label className="label" htmlFor="description">Description</label><textarea className="input h-24 py-3" id="description" name="description" defaultValue={initial?.description} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="price">{kind === "equipment" ? "Day rate" : "Price"} ({currency})</label><input className="input" id="price" name="price" defaultValue={initial?.price} type="number" min="1" inputMode="decimal" required /></div>
        {kind === "equipment"
          ? <div><label className="label" htmlFor="deposit">Deposit ({currency})</label><input className="input" id="deposit" name="deposit" defaultValue={initial?.deposit} type="number" min="0" inputMode="decimal" /></div>
          : <div><label className="label" htmlFor="maxGuests">Max guests <span className="font-normal text-muted">(optional)</span></label><input className="input" id="maxGuests" name="maxGuests" defaultValue={initial?.maxGuests ?? undefined} type="number" min="1" /></div>}
      </div>
      {kind === "equipment" ? (
        <div className="grid grid-cols-2 items-end gap-3">
          <div><label className="label" htmlFor="units">How many units?</label><input className="input" id="units" name="units" type="number" min="1" max="50" defaultValue={initial?.units ?? 1} /></div>
          <label className="flex h-12 items-center gap-2 text-sm"><input type="checkbox" name="needsOperator" defaultChecked={initial?.needsOperator} className="h-4 w-4 accent-[var(--brown)]" />Comes with a technician</label>
        </div>
      ) : null}
      {kind === "equipment" ? (
        <div className="grid gap-3">
          <div><label className="label" htmlFor="handover">How the customer gets it</label>
            <select className="input" id="handover" name="handover" defaultValue={initial?.handover ?? "pickup"}><option value="pickup">Customer collects</option><option value="delivery">We deliver</option><option value="both">Either</option></select></div>
          <div><label className="label" htmlFor="deliveryFee">Delivery fee ({currency}) <span className="font-normal text-muted">(0 for free delivery)</span></label><input className="input" id="deliveryFee" name="deliveryFee" type="number" min="0" inputMode="decimal" defaultValue={initial?.deliveryFee ?? 0} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="setupIncluded" defaultChecked={initial?.setupIncluded} className="h-4 w-4 accent-[var(--brown)]" />We set it up at the venue</label>
        </div>
      ) : (<>
        <fieldset><legend className="label">Style <span className="font-normal text-muted">(up to 4, helps customers find you)</span></legend>
          <div className="mt-1 flex flex-wrap gap-2">{Object.entries(STYLES).map(([k, v]) => <label key={k} className="chip cursor-pointer has-[:checked]:bg-latte has-[:checked]:text-brown has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="checkbox" name="styles" value={k} defaultChecked={initial?.styles?.includes(k)} className="sr-only" />{v}</label>)}</div></fieldset>
        <div><label className="label" htmlFor="included">What is included <span className="font-normal text-muted">(comma separated)</span></label><input className="input" id="included" name="included" defaultValue={initial?.included} placeholder="Trial session, hair styling, draping" /></div>
      </>)}
      {state.error && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm text-danger">{state.error}</p>}
      {done && <p role="status" className="rounded-2xl bg-sage px-4 py-3 text-sm text-success">Listing published. It now shows in your city.</p>}
      <button className="btn-primary" disabled={pending}>{initial ? (pending ? "Saving…" : "Save changes") : pending ? "Publishing…" : "Publish listing"}</button>
    </form>
  );
}

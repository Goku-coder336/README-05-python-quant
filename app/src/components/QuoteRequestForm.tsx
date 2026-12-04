"use client";
import { useActionState } from "react";
import { createQuoteRequestAction, type FormState } from "@/app/actions";

type Opt = { id: string; name: string };
export function QuoteRequestForm({ cities, services, gear, types, today }: { cities: Opt[]; services: Opt[]; gear: Opt[]; types: Opt[]; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createQuoteRequestAction, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="cityId">City</label>
          <select className="input" id="cityId" name="cityId" defaultValue={f.cityId ?? ""} required><option value="">Choose a city</option>{cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="categoryId">What do you need?</label>
          <select className="input" id="categoryId" name="categoryId" defaultValue={f.categoryId ?? ""} required><option value="">Choose a category</option>
            <optgroup label="Services">{services.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
            <optgroup label="Gear for rent">{gear.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup></select></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="eventTypeId">Type of event <span className="font-normal text-muted">(optional)</span></label>
          <select className="input" id="eventTypeId" name="eventTypeId" defaultValue={f.eventTypeId ?? ""}><option value="">Not sure or other</option>{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div><label className="label" htmlFor="eventDate">Event date</label><input className="input" id="eventDate" name="eventDate" type="date" min={today} defaultValue={f.eventDate ?? ""} required /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="guests">Guests <span className="font-normal text-muted">(optional)</span></label><input className="input" id="guests" name="guests" type="number" min="1" max="20000" defaultValue={f.guests ?? ""} /></div>
        <div><label className="label" htmlFor="venueArea">Venue area <span className="font-normal text-muted">(optional)</span></label><input className="input" id="venueArea" name="venueArea" maxLength={80} placeholder="For example Fort Kochi" defaultValue={f.venueArea ?? ""} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="budgetMin">Budget from <span className="font-normal text-muted">(optional)</span></label><input className="input" id="budgetMin" name="budgetMin" type="number" min="0" inputMode="decimal" defaultValue={f.budgetMin ?? ""} /></div>
        <div><label className="label" htmlFor="budgetMax">Budget up to <span className="font-normal text-muted">(optional)</span></label><input className="input" id="budgetMax" name="budgetMax" type="number" min="0" inputMode="decimal" defaultValue={f.budgetMax ?? ""} /></div>
      </div>
      <div><label className="label" htmlFor="details">Details</label>
        <textarea className="input h-32 py-3" id="details" name="details" minLength={10} maxLength={1000} defaultValue={f.details ?? ""} required aria-describedby="dh" />
        <p id="dh" className="mt-1 text-xs text-muted">What you need, timings, anything vendors must know</p></div>
      {state.error && <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm text-danger">{state.error}</p>}
      <button className="btn-primary w-fit" disabled={pending}>{pending ? "Sending..." : "Ask for quotes"}</button>
    </form>
  );
}

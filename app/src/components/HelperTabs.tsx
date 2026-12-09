"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ChatAssistant } from "@/components/ChatAssistant";
import { helperAsk, helperPlan, type HelperAnswer } from "@/app/actions";

type Opt = { id: string; name: string };
const QUESTIONS = [
  { id: "cheapest", label: "Cheapest options" }, { id: "budget", label: "Options under my budget" }, { id: "free", label: "Who is free on a date" },
  { id: "small", label: "Small or intimate events" }, { id: "tradition", label: "Options for a tradition" }, { id: "rated", label: "Highest rated" },
  { id: "delivery", label: "Gear delivered to me" }, { id: "setup", label: "Gear with setup included" }, { id: "categories", label: "Which categories are here" },
  { id: "how", label: "How booking and payment work" },
] as const;

function Cards({ a }: { a: HelperAnswer }) {
  return (
    <div className="mt-4 space-y-3" aria-live="polite">
      {a.error && <p role="alert" className="text-sm text-red-700">{a.error}</p>}
      {a.text && <p className="card p-4">{a.text}</p>}
      {a.cards.map(c => (
        <div key={c.key} className="card p-4">
          <p className="font-medium">{c.name}</p>
          <p className="text-sm text-muted">{c.vendor} · {c.category}</p>
          <p className="mt-1">{c.price}{c.rating && <span className="text-muted"> · Rating {c.rating}</span>}</p>
          <p className="mt-1 text-sm text-muted">{c.why}</p>
          <Link href={c.href} className="btn-line mt-3 inline-block">View and book</Link>
        </div>
      ))}
    </div>
  );
}

export function HelperTabs({ cities, categories, traditions, today, aiEnabled }: { cities: Opt[]; categories: Opt[]; traditions: Opt[]; today: string; aiEnabled: boolean }) {
  const [tab, setTab] = useState<"ask" | "plan">("ask");
  const kochi = cities.find(c => c.name === "Kochi")?.id ?? cities[0]?.id ?? "";
  const [cityId, setCityId] = useState(kochi);
  const [categoryId, setCategoryId] = useState("");
  const [budget, setBudget] = useState("");
  const [day, setDay] = useState("");
  const [tradition, setTradition] = useState("");
  const [ans, setAns] = useState<HelperAnswer | null>(null);
  const [pending, start] = useTransition();
  const [step, setStep] = useState(1);

  const ask = (q: string) => start(async () => setAns(await helperAsk({ q, cityId, categoryId: categoryId || undefined, budget: budget || undefined, date: day || undefined, traditionId: tradition || undefined })));
  const plan = () => start(async () => setAns(await helperPlan({ categoryId, date: day, cityId, budget })));
  const switchTab = (t: "ask" | "plan") => { setTab(t); setAns(null); setStep(1); };
  const citySel = (
    <div><label className="label" htmlFor="h-city">City</label>
      <select id="h-city" className="input" value={cityId} onChange={e => setCityId(e.target.value)}>{cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
  );

  return (
    <div className="mt-8">
      <div className="flex gap-2" role="tablist">
        <button role="tab" aria-selected={tab === "ask"} className={tab === "ask" ? "chip chip-on" : "chip"} onClick={() => switchTab("ask")}>Ask a question</button>
        <button role="tab" aria-selected={tab === "plan"} className={tab === "plan" ? "chip chip-on" : "chip"} onClick={() => switchTab("plan")}>Plan with the helper</button>
      </div>

      {tab === "ask" && aiEnabled ? <ChatAssistant /> : tab === "ask" ? (
        <div className="card mt-4 p-4 md:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {citySel}
            <div><label className="label" htmlFor="h-cat">Category (optional)</label>
              <select id="h-cat" className="input" value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">Any category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="h-bud">Budget in rupees</label><input id="h-bud" className="input" type="number" min={1} inputMode="numeric" value={budget} onChange={e => setBudget(e.target.value)} /></div>
            <div><label className="label" htmlFor="h-date">Date</label><input id="h-date" className="input" type="date" min={today} value={day} onChange={e => setDay(e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="h-trad">Tradition</label>
              <select id="h-trad" className="input" value={tradition} onChange={e => setTradition(e.target.value)}><option value="">Choose a tradition</option>{traditions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">{QUESTIONS.map(q => <button key={q.id} type="button" disabled={pending} className="chip" onClick={() => ask(q.id)}>{q.label}</button>)}</div>
          {pending && <p className="mt-4 text-sm text-muted">Looking at the listings...</p>}
          {ans && <Cards a={ans} />}
          <p className="mt-6 text-xs text-muted">Answers come only from listings on Utsella. Seed prices and ratings are examples.</p>
        </div>
      ) : (
        <div className="card mt-4 p-4 md:p-6">
          <p className="eyebrow">Step {step} of 4</p>
          <div className="mt-3">
            {step === 1 && <div><label className="label" htmlFor="p-cat">Event type</label>
              <select id="p-cat" className="input" value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">Choose a category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>}
            {step === 2 && <div><label className="label" htmlFor="p-date">Date</label><input id="p-date" className="input" type="date" min={today} value={day} onChange={e => setDay(e.target.value)} /></div>}
            {step === 3 && citySel}
            {step === 4 && <div><label className="label" htmlFor="p-bud">Budget in rupees</label><input id="p-bud" className="input" type="number" min={1} inputMode="numeric" value={budget} onChange={e => setBudget(e.target.value)} /></div>}
          </div>
          <div className="mt-4 flex gap-2">
            {step > 1 && <button type="button" className="btn-line" onClick={() => setStep(step - 1)}>Back</button>}
            {step < 4
              ? <button type="button" className="btn-primary" disabled={(step === 1 && !categoryId) || (step === 2 && !day)} onClick={() => setStep(step + 1)}>Next</button>
              : <button type="button" className="btn-primary" disabled={pending || !budget} onClick={plan}>Find options</button>}
          </div>
          {pending && <p className="mt-4 text-sm text-muted">Looking at the listings...</p>}
          {ans && !pending && (
            <>
              {ans.cards.length > 0 && <p className="mt-4 text-sm font-medium">You choose. Utsella never books for you.</p>}
              <Cards a={ans} />
              {ans.quotesLink && <p className="mt-4 text-sm">{ans.cards.length ? "For a bigger budget, vendors can quote for you. " : ""}<Link href="/quotes/new" className="underline">Get quotes from vendors</Link></p>}
            </>
          )}
          <p className="mt-6 text-xs text-muted">Answers come only from listings on Utsella. Seed prices and ratings are examples.</p>
        </div>
      )}
    </div>
  );
}

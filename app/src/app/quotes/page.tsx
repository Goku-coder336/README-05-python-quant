import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { myRequests } from "@/lib/quotes";
import { niceDate } from "@/lib/format";
export const metadata = { title: "My quote requests" };
const pill = { open: "bg-caramel text-caramel-on", chosen: "bg-sage text-success", closed: "bg-latte text-muted" } as const;
export default async function Quotes() {
  const u = await currentUser(); if (!u) redirect("/signin?next=/quotes");
  const rs = await myRequests(u.id);
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 md:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Quotes</p><h1 className="mt-3 font-display text-4xl md:text-5xl">My quote requests</h1></div><Link href="/quotes/new" className="btn-primary">Ask for quotes</Link></div>
      {rs.length === 0 ? (
        <div className="card mt-10 p-10 text-center"><h2 className="font-display text-2xl">No requests yet</h2><p className="mx-auto mt-2 max-w-md text-muted">Vendors in your city reply in the same format, so you can compare like for like. You choose.</p><Link href="/quotes/new" className="btn-primary mt-6">Ask for quotes</Link></div>
      ) : (
        <ul className="mt-10 grid gap-4">{rs.map(r => (
          <li key={r.id}><Link href={`/quotes/${r.id}`} className="card block p-6 transition hover:-translate-y-0.5 hover:border-brown">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-muted">{r.cityName}</p><h2 className="mt-1 font-display text-2xl">{r.categoryName}</h2></div><span className={`badge ${pill[r.status]}`}>{r.status}</span></div>
            <p className="mt-1 text-sm text-muted">{niceDate(r.eventDate)} · {r.quoteCount} quote{r.quoteCount === 1 ? "" : "s"}</p>
          </Link></li>))}</ul>
      )}
    </div>
  );
}

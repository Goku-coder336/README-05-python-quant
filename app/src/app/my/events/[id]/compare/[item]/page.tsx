import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { compareFor, type CompareRow } from "@/lib/planner";
import { coversFor } from "@/lib/media";
import { money, niceDate, handoverText } from "@/lib/format";
import { CheckCircle, SealCheck, XCircle } from "@phosphor-icons/react/dist/ssr";

export const metadata = { title: "Compare options" };
const unit = { event: "per event", day: "per day", hour: "per hour", person: "per guest" } as Record<string, string>;

export default async function Compare({ params }: { params: Promise<{ id: string; item: string }> }) {
  const { id, item } = await params;
  const user = await currentUser(); if (!user) redirect(`/signin?next=/my/events/${id}/compare/${item}`);
  const c = await compareFor(item, user.id); if (!c || c.eventId !== id) notFound();
  const covers = await coversFor(c.rows.map(r => ({ kind: r.itemKind, id: r.itemId })));
  const cheapest = Math.min(...c.rows.map(r => r.priceMinor));
  const cell = "border-t border-line p-4 align-top";
  const rows: [string, (r: CompareRow) => React.ReactNode][] = [
    ["Price", r => <><span className="font-semibold">{money(r.priceMinor, r.currency)}</span> <span className="text-muted">{unit[r.priceUnit] ?? ""}</span>{r.priceMinor === cheapest && c.rows.length > 1 && <span className="badge ml-1 bg-sage text-success">Lowest</span>}</>],
    [c.eventDate ? `Free on ${niceDate(c.eventDate)}` : "Free on your date", r => r.free === null ? <span className="text-muted">Add a date to your event to check</span> : r.free ? <span className="flex items-center gap-1 text-success"><CheckCircle size={18} weight="fill" aria-hidden />Free</span> : <span className="flex items-center gap-1 text-danger"><XCircle size={18} weight="fill" aria-hidden />Not free</span>],
    ["Advance to confirm", r => r.itemKind === "service" && r.advancePct !== null ? `${r.advancePct}% (${money(Math.round(r.priceMinor * r.advancePct / 100), r.currency)})` : <span className="text-muted">Agreed with the owner</span>],
    ["Refundable deposit", r => r.itemKind === "equipment" ? (r.depositMinor ? money(r.depositMinor, r.currency) : "None") : <span className="text-muted">Not needed</span>],
    ["Delivery and setup", r => r.itemKind === "equipment" && r.handover ? <>{handoverText(r.handover, r.deliveryFeeMinor, r.currency)}{r.setupIncluded && <span className="block">Set up at the venue</span>}</> : <span className="text-muted">Not applicable</span>],
    ["Guests", r => r.maxGuests ? <>Up to {r.maxGuests}{c.guests && c.guests > r.maxGuests && <span className="block text-danger">Your event has {c.guests}</span>}</> : <span className="text-muted">Not stated</span>],
    ["Rating", r => r.ratingCount ? `${r.ratingAvg.toFixed(1)} of 5 (${r.ratingCount} review${r.ratingCount === 1 ? "" : "s"})` : <span className="text-muted">No reviews yet</span>],
    ["Verified by Utsella", r => r.verified ? <span className="flex items-center gap-1 text-success"><SealCheck size={18} weight="fill" aria-hidden />Yes</span> : <span className="text-muted">Not yet</span>],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/my/events" className="hover:underline">My events</Link> / <Link href={`/my/events/${id}`} className="hover:underline">{c.eventTitle}</Link> / Compare</nav>
      <h1 className="mt-3 font-display text-4xl">Compare: {c.label}</h1>
      {c.rows.length < 2 ? (
        <div className="card mt-8 p-10 text-center"><p className="font-medium">Shortlist at least two options to compare them.</p><Link href={`/my/events/${id}`} className="btn-primary mt-6 inline-flex">Back to your plan</Link></div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-line bg-paper">
          <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-sm">
            <caption className="sr-only">Shortlisted options for {c.label}, cheapest first</caption>
            <thead><tr><th scope="col" className="w-44 p-4"><span className="sr-only">Detail</span></th>{c.rows.map(r => { const cv = covers.get(r.itemId); return (
              <th key={r.itemId} scope="col" className="p-4 align-top font-normal">
                {cv ? <img src={cv.url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" /> : <div className="aspect-[4/3] w-full rounded-xl bg-latte" aria-hidden />}
                <Link href={`/${r.itemKind === "service" ? "s" : "e"}/${r.itemId}?for=${item}`} className="mt-3 block font-medium hover:underline">{r.title}</Link>
                <Link href={`/v/${r.handle}`} className="text-muted hover:underline">{r.vendor}</Link>
              </th>); })}</tr></thead>
            <tbody>
              {rows.map(([k, f]) => <tr key={k}><th scope="row" className={`${cell} font-medium text-muted`}>{k}</th>{c.rows.map(r => <td key={r.itemId} className={cell}>{f(r)}</td>)}</tr>)}
              <tr><th scope="row" className={cell}><span className="sr-only">Book</span></th>{c.rows.map(r => <td key={r.itemId} className={cell}>
                {c.status === "booked" ? <span className="text-muted">Already booked</span> : <Link href={`/${r.itemKind === "service" ? "s" : "e"}/${r.itemId}?for=${item}`} className="btn-primary !py-2">Request booking</Link>}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-muted">Prices are set by each vendor. Ratings come only from customers with a real booking.</p>
    </div>
  );
}

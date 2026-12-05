import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { requestForOwner, type QuoteWithVendor } from "@/lib/quotes";
import { money, niceDate } from "@/lib/format";
import { chooseQuoteAction } from "@/app/actions";
import { CheckCircle, SealCheck, XCircle } from "@phosphor-icons/react/dist/ssr";

export const metadata = { title: "Your quotes" };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser(); if (!user) redirect(`/signin?next=/quotes/${id}`);
  const res = await requestForOwner(id, user.id); if (!res) notFound();
  const { request: r, quotes } = res;
  const chosen = quotes.find(q => q.id === r.chosenQuoteId);
  const cheapest = quotes.length ? Math.min(...quotes.map(q => q.totalMinor)) : 0;
  const cell = "border-t border-line p-4 align-top";
  const rows: [string, (q: QuoteWithVendor) => React.ReactNode][] = [
    ["Total", q => <><span className="font-semibold">{money(q.totalMinor, r.currency)}</span>{q.totalMinor === cheapest && quotes.length > 1 && <span className="badge ml-1 bg-sage text-success">Lowest</span>}</>],
    ["Included", q => <span className="whitespace-pre-line">{q.included}</span>],
    ["Not included", q => q.notIncluded ? <span className="whitespace-pre-line">{q.notIncluded}</span> : <span className="text-muted">Nothing stated</span>],
    [`Free on ${niceDate(r.eventDate)}`, q => q.dateFree ? <span className="flex items-center gap-1 text-success"><CheckCircle size={18} weight="fill" aria-hidden />Free</span> : <span className="flex items-center gap-1 text-danger"><XCircle size={18} weight="fill" aria-hidden />Not free</span>],
    ["Rating", q => q.ratingCount ? `${q.ratingAvg.toFixed(1)} of 5 (${q.ratingCount} review${q.ratingCount === 1 ? "" : "s"})` : <span className="text-muted">No reviews yet</span>],
    ["Verified by Utsella", q => q.verified ? <span className="flex items-center gap-1 text-success"><SealCheck size={18} weight="fill" aria-hidden />Yes</span> : <span className="text-muted">Not yet</span>],
    ["Note", q => q.note || <span className="text-muted">None</span>],
  ];
  const budget = r.budgetMinMinor !== null && r.budgetMaxMinor !== null ? `${money(r.budgetMinMinor, r.currency)} to ${money(r.budgetMaxMinor, r.currency)}` : r.budgetMaxMinor !== null ? `Up to ${money(r.budgetMaxMinor, r.currency)}` : r.budgetMinMinor !== null ? `From ${money(r.budgetMinMinor, r.currency)}` : null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/quotes" className="hover:underline">My quote requests</Link> / {r.categoryName}</nav>
      <h1 className="mt-3 font-display text-4xl">{r.categoryName} in {r.cityName}</h1>
      <div className="card mt-6 p-6">
        <p className="text-sm text-muted">{niceDate(r.eventDate)}{r.eventTypeName && ` · ${r.eventTypeName}`}{r.guests && ` · ${r.guests} guests`}{r.venueArea && ` · ${r.venueArea}`}{budget && ` · ${budget}`}</p>
        <p className="mt-3 whitespace-pre-line">{r.details}</p>
      </div>
      {r.status === "chosen" && chosen && <p role="status" className="mt-6 rounded-2xl bg-sage px-5 py-4 text-success">You chose {chosen.businessName}. They have been told. Your contact details stay private until booking and payment through Utsella open.</p>}
      {quotes.length === 0 ? (
        <div className="card mt-8 p-10 text-center"><p className="font-medium">No quotes yet. Vendors in your city have been told.</p></div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-line bg-paper">
          <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-sm">
            <caption className="sr-only">Quotes for {r.categoryName}, cheapest first</caption>
            <thead><tr><th scope="col" className="w-44 p-4"><span className="sr-only">Detail</span></th>{quotes.map(q => (
              <th key={q.id} scope="col" className="p-4 align-top font-normal">
                {q.coverUrl ? <img src={q.coverUrl} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" /> : <div className="aspect-[4/3] w-full rounded-xl bg-latte" aria-hidden />}
                <Link href={`/v/${q.handle}`} className="mt-3 block font-medium hover:underline">{q.businessName}</Link>
              </th>))}</tr></thead>
            <tbody>
              {rows.map(([k, f]) => <tr key={k}><th scope="row" className={`${cell} font-medium text-muted`}>{k}</th>{quotes.map(q => <td key={q.id} className={cell}>{f(q)}</td>)}</tr>)}
              <tr><th scope="row" className={cell}><span className="sr-only">Choose</span></th>{quotes.map(q => <td key={q.id} className={cell}>
                {r.status === "open" ? <form action={chooseQuoteAction}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="quoteId" value={q.id} /><button className="btn-primary !py-2">Choose this quote</button></form>
                  : q.id === r.chosenQuoteId ? <span className="font-medium text-success">Chosen</span> : null}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-muted">Prices are set by each vendor. Utsella does not choose for you. Payment is not handled here yet: agree it directly with the vendor.</p>
    </div>
  );
}

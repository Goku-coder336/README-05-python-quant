import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { canViewBooking } from "@/lib/data";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { booking, vendorById } from "@/lib/data";
import { money, niceDate } from "@/lib/format";
import { evidenceFor } from "@/lib/media";
import { EvidenceUpload } from "@/components/EvidenceUpload";

const label = { requested: "Waiting for the vendor", accepted: "Confirmed by the vendor", declined: "Declined by the vendor", cancelled: "Cancelled", completed: "Completed" } as const;

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const user = await currentUser(); if (!user) redirect(`/signin?next=/bookings/${id}`);
  const b = await booking(id); if (!b || !(await canViewBooking(id, user.id))) notFound();
  const isCustomer = b.customerId === user.id;
  const v = (await vendorById(b.vendorId))!;
  const isGear = b.itemKind === "equipment"; const canAdd = isGear && (b.status === "accepted" || b.status === "completed") && (isCustomer || v.ownerId === user.id);
  const ev = isGear ? await evidenceFor(b.id) : null;
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <CheckCircle size={48} weight="fill" className={b.status === "declined" || b.status === "cancelled" ? "text-muted" : "text-success"} aria-hidden />
      <h1 className="mt-4 font-display text-4xl">{b.status === "requested" ? `Request sent to ${v.businessName}` : b.status === "accepted" ? `${v.businessName} confirmed` : label[b.status]}</h1>
      <p className="mt-3 text-muted">{b.status === "requested" ? "We have emailed them. You will get an email as soon as they reply." : b.status === "accepted" ? "Online payment of the advance arrives soon. For now, agree the advance directly with the vendor." : "Nothing was charged."}</p>
      <dl className="card mt-8 divide-y divide-line">
        {[["Status", label[b.status]], ["Item", b.itemTitle], ["Dates", b.startsOn === b.endsOn ? niceDate(b.startsOn) : `${niceDate(b.startsOn)} to ${niceDate(b.endsOn)}`], ["Price", money(b.subtotalMinor, b.currency)], ["Tax", money(b.taxMinor, b.currency)], ...(b.depositMinor ? [["Refundable deposit", money(b.depositMinor, b.currency)]] : [])].map(([k, val]) => (
          <div key={k} className="flex justify-between gap-4 p-4 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{val}</dd></div>
        ))}
      </dl>
      {ev && <section className="card mt-8 p-6" aria-labelledby="ev">
        <h2 id="ev" className="font-display text-2xl">Handover and return photos</h2>
        <p className="mt-1 text-sm text-muted">Photograph the gear when it changes hands: every item, any marks, and serial numbers. Both of you can add photos; nobody can delete them, so they settle the deposit fairly.</p>
        {!canAdd && <p className="mt-3 text-sm text-muted">Photos can be added once the rental is confirmed.</p>}
        {(["handover", "return"] as const).map(st => <div key={st} className="mt-6">
          <h3 className="font-medium">{st === "handover" ? "At handover" : "At return"} <span className="text-sm font-normal text-muted">({ev[st].length})</span></h3>
          {ev[st].length > 0 && <ul className="mt-2 grid grid-cols-3 gap-2">{ev[st].map(p => <li key={p.id}><a href={p.url} target="_blank" rel="noopener"><img src={p.url} alt={`${st === "handover" ? "Handover" : "Return"} photo added by the ${p.by} on ${p.at}`} width={p.width} height={p.height} className="aspect-square w-full rounded-lg object-cover" loading="lazy" /></a><p className="mt-1 text-xs text-muted">{p.by === "vendor" ? "Owner" : "Customer"} · {p.at}</p></li>)}</ul>}
          {canAdd && <EvidenceUpload bookingId={b.id} stage={st} />}
        </div>)}
      </section>}
      <p className="mt-4 text-xs text-muted">Reference {b.id}</p>
      <div className="mt-8 flex flex-wrap gap-3">{isCustomer && <Link href="/my/bookings" className="btn-primary">All my bookings</Link>}{isCustomer && b.status === "accepted" && <a className="btn-line" href={`https://wa.me/${v.phone.replace("+", "")}`}>Message on WhatsApp</a>}<Link href={`/v/${v.handle}`} className="btn-line">{v.businessName}</Link></div>
    </div>
  );
}

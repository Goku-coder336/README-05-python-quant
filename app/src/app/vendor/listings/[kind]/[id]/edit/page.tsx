import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { categories, countries, ownedListing, region, vendorByHandle } from "@/lib/data";
import { AddListingForm } from "@/components/AddListingForm";

export const metadata = { title: "Edit listing" };

export default async function EditListing({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { id, ...rest } = await params; const kind = rest.kind as "service" | "equipment";
  if (rest.kind !== "service" && rest.kind !== "equipment") notFound();
  const user = await currentUser(); if (!user) redirect(`/signin?next=/vendor/listings/${kind}/${id}/edit`);
  const l = await ownedListing(kind, id, user.id); if (!l) notFound();
  const v = await vendorByHandle(l.handle); if (!v) notFound();
  const city = (await region(v.baseRegionId))!; const cur = (await countries()).find(c => c.code === city.countryCode)!.currency;
  const cats = (await categories()).map(c => ({ id: c.id, name: c.name, kind: c.kind }));
  const initial = "dayRateMinor" in l
    ? { kind, id, categoryId: l.categoryId, title: l.title, description: l.description, price: l.dayRateMinor / 100, deposit: l.depositMinor / 100, units: l.units, needsOperator: l.needsOperator, handover: l.handover, deliveryFee: l.deliveryFeeMinor / 100, setupIncluded: l.setupIncluded }
    : { kind, id, categoryId: l.categoryId, title: l.title, description: l.description, price: l.priceMinor / 100, maxGuests: l.maxGuests, styles: l.styles, included: l.included.join(", ") };
  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:py-14">
      <Link href={`/vendor/${l.handle}`} className="text-sm underline">Back to dashboard</Link>
      <h1 className="mt-4 font-display text-3xl">Edit listing</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Photos are managed on your dashboard. The category cannot be changed.</p>
      <div className="card p-6"><AddListingForm handle={l.handle} categories={cats} currency={cur} initial={initial} /></div>
    </div>
  );
}

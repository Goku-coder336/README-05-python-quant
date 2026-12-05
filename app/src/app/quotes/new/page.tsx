import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { categories, cities } from "@/lib/data";
import { eventTypes } from "@/lib/planner";
import { QuoteRequestForm } from "@/components/QuoteRequestForm";
export const metadata = { title: "Ask for quotes" };
export default async function NewQuote() {
  if (!(await currentUser())) redirect("/signin?next=/quotes/new");
  const [cs, cats, types] = await Promise.all([cities(), categories(), eventTypes()]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-20">
      <p className="eyebrow">Quotes</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">Ask for quotes</h1>
      <p className="mt-3 text-lg text-muted">Vendors in your city reply in the same format, so you can compare like for like. You choose.</p>
      <div className="card mt-8 p-6 md:p-8"><QuoteRequestForm cities={cs.filter(c => c.active).map(c => ({ id: c.id, name: c.name }))}
        services={cats.filter(c => c.kind === "service").map(c => ({ id: c.id, name: c.name }))} gear={cats.filter(c => c.kind === "equipment").map(c => ({ id: c.id, name: c.name }))}
        types={types.map(t => ({ id: t.id, name: t.name }))} today={new Date().toISOString().slice(0, 10)} /></div>
    </div>
  );
}

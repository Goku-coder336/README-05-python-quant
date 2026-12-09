import { categories, cities, traditions } from "@/lib/data";
import { HelperTabs } from "@/components/HelperTabs";
export const metadata = { title: "Helper" };
export const dynamic = "force-dynamic";
export default async function Assistant() {
  const [cs, cats, trs] = await Promise.all([cities(), categories(), traditions()]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-20">
      <p className="eyebrow">Helper</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">Helper</h1>
      <p className="mt-3 text-lg text-muted">Ask a question or plan an event. You choose. Utsella never books for you.</p>
      <HelperTabs cities={cs.filter(c => c.active).map(c => ({ id: c.id, name: c.name }))} categories={cats.map(c => ({ id: c.id, name: c.name }))}
        traditions={trs.map(t => ({ id: t.id, name: t.name }))} today={new Date().toISOString().slice(0, 10)} aiEnabled={!!process.env.ANTHROPIC_API_KEY} />
    </div>
  );
}

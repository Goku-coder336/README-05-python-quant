import { categories, listings } from "@/lib/data";
import { q } from "@/lib/db";
import { money } from "@/lib/format";

export type SearchInput = { city?: string | null; category?: string | null; date?: string | null; max_budget_rupees?: number | null };
export type SearchResult = { name: string; vendor: string; kind: "service" | "equipment"; price_text: string; rating: number | null; link: string };

/** Up to 5 live listings for a city (default Kochi), optional category text, free date and maximum budget. */
export async function searchListings(d: SearchInput): Promise<SearchResult[]> {
  const slug = (d.city ?? "kochi").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const region = (await q<{ id: string }>(`select id from regions where kind = 'city' and slug = $1 limit 1`, [slug]))[0];
  if (!region) return [];
  let categoryId: string | undefined;
  if (d.category) {
    const w = d.category.toLowerCase();
    const cats = await categories();
    const cat = cats.find(c => c.name.toLowerCase() === w) ?? cats.find(c => c.name.toLowerCase().includes(w) || w.includes(c.name.toLowerCase()));
    if (!cat) return [];
    categoryId = cat.id;
  }
  const all = await listings({ cityId: region.id, categoryId, freeOn: d.date ?? undefined, maxPriceMinor: d.max_budget_rupees ? Math.round(d.max_budget_rupees * 100) : undefined });
  const APP = process.env.APP_URL ?? "http://localhost:3000";
  return all.slice(0, 5).map(l => l.kind === "service"
    ? { name: l.item.title, vendor: l.vendor.businessName, kind: "service" as const, price_text: money(l.item.priceMinor, l.item.currency), rating: l.vendor.ratingAvg, link: `${APP}/s/${l.item.id}` }
    : { name: l.item.title, vendor: l.vendor.businessName, kind: "equipment" as const, price_text: money(l.item.dayRateMinor, l.item.currency), rating: l.vendor.ratingAvg, link: `${APP}/e/${l.item.id}` });
}

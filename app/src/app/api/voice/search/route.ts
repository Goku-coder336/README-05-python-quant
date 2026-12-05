import { NextResponse } from "next/server";
import { z } from "zod";
import { categories, listings } from "@/lib/data";
import { voiceKeyOk } from "@/lib/enquiries";
import { q } from "@/lib/db";
import { money } from "@/lib/format";
import { limited } from "@/lib/ratelimit";

const Body = z.object({ city: z.string().trim().max(80).optional(), category: z.string().trim().max(80).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), max_budget_rupees: z.number().positive().max(1e9).optional() });
const NONE = { results: [], note: "No listings match" };

export async function POST(req: Request) {
  if (!voiceKeyOk(req)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (await limited("voice-search", 120, 3600_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const d = p.data;
  const slug = (d.city ?? "kochi").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const region = (await q<{ id: string }>(`select id from regions where kind = 'city' and slug = $1 limit 1`, [slug]))[0];
  if (!region) return NextResponse.json(NONE);
  let categoryId: string | undefined;
  if (d.category) {
    const w = d.category.toLowerCase();
    const cat = (await categories()).find(c => c.name.toLowerCase() === w) ?? (await categories()).find(c => c.name.toLowerCase().includes(w) || w.includes(c.name.toLowerCase()));
    if (!cat) return NextResponse.json(NONE);
    categoryId = cat.id;
  }
  const all = await listings({ cityId: region.id, categoryId, freeOn: d.date, maxPriceMinor: d.max_budget_rupees ? Math.round(d.max_budget_rupees * 100) : undefined });
  const APP = process.env.APP_URL ?? "http://localhost:3000";
  const results = all.slice(0, 5).map(l => l.kind === "service"
    ? { name: l.item.title, vendor: l.vendor.businessName, price_text: money(l.item.priceMinor, l.item.currency), rating: l.vendor.ratingAvg, link: `${APP}/s/${l.item.id}` }
    : { name: l.item.title, vendor: l.vendor.businessName, price_text: money(l.item.dayRateMinor, l.item.currency), rating: l.vendor.ratingAvg, link: `${APP}/e/${l.item.id}` });
  if (!results.length) return NextResponse.json(NONE);
  return NextResponse.json({ results, note: "Prices are from listings on Utsella; seed prices are examples." });
}

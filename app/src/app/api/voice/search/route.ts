import { NextResponse } from "next/server";
import { z } from "zod";
import { voiceKeyOk } from "@/lib/enquiries";
import { searchListings } from "@/lib/listingSearch";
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
  const results = await searchListings(p.data);
  if (!results.length) return NextResponse.json(NONE);
  return NextResponse.json({ results, note: "Prices are from listings on Utsella; seed prices are examples." });
}

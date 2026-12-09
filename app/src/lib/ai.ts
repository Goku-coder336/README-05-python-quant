import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { categories } from "@/lib/data";
import { q } from "@/lib/db";
import { searchListings } from "@/lib/listingSearch";

export type ChatMsg = { role: "user" | "assistant"; content: string };
export const aiConfigured = () => !!process.env.ANTHROPIC_API_KEY;

const SYSTEM = `You are Utsella's event assistant for Kochi, Kerala. Help the customer plan any event (weddings, birthdays, pujas, conferences, launches) and put together a plan that fits their needs, date, place, guests and budget. Reply in the language the customer writes in (for example Malayalam, Hindi, Tamil, Arabic or English).
Ask at most 2 short questions when key details are missing. Then give: a short summary of what they want; a checklist of what they need; a suggested budget split clearly labelled "suggestion"; and matching real listings from search_listings with their links.
Only mention vendors, prices, ratings and dates returned by tools; never invent any. If nothing matches, say so and suggest "Get quotes" at /quotes/new.
Never book, take payment, hold dates or promise refunds or discounts; the customer chooses and books on the listing page. End plans with "Is this right? Shall I adjust anything?".
Politely decline topics unrelated to events. Keep replies short and scannable. Do not ask for card, bank or ID details.`;

const nullable = (type: string, description: string) => ({ type: [type, "null"], description });
const tools: Anthropic.Beta.BetaTool[] = [
  { name: "search_listings", strict: true, description: "Search live Utsella listings. Returns up to 5 results with name, vendor, kind, price_text, rating and link. Use null for anything the customer has not said.",
    input_schema: { type: "object", additionalProperties: false, required: ["city", "category", "date", "max_budget_rupees"], properties: {
      city: nullable("string", "City name, for example Kochi. Null means Kochi."), category: nullable("string", "Category name text, for example Photography or Catering."),
      date: nullable("string", "Date the vendor must be free, YYYY-MM-DD."), max_budget_rupees: nullable("number", "Maximum price in rupees.") } } },
  { name: "list_categories", strict: true, description: "List the vendor and equipment category names available in a city.",
    input_schema: { type: "object", additionalProperties: false, required: ["city"], properties: { city: nullable("string", "City name. Null means Kochi.") } } },
  { name: "event_checklist", strict: true, description: "Get Utsella's standard checklist (items and suggested budget share per cent) for the closest event type, for example wedding, birthday, puja or conference.",
    input_schema: { type: "object", additionalProperties: false, required: ["event_type"], properties: { event_type: { type: "string", description: "Event type in plain English." } } } },
];

const SearchIn = z.object({ city: z.string().nullable(), category: z.string().nullable(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(), max_budget_rupees: z.number().positive().max(1e9).nullable() });
const CatIn = z.object({ city: z.string().nullable() });
const ChecklistIn = z.object({ event_type: z.string().trim().min(1).max(100) });

async function eventChecklist(text: string) {
  const types = await q<{ id: string; name: string }>(`select id, name from event_types where active`);
  const w = text.toLowerCase();
  const words = w.split(/[^a-z0-9]+/).filter(x => x.length > 2);
  const score = (n: string) => { const l = n.toLowerCase(); return (l === w ? 100 : 0) + (l.includes(w) || w.includes(l) ? 10 : 0) + words.filter(x => l.includes(x)).length; };
  const best = types.map(t => ({ t, s: score(t.name) })).sort((a, b) => b.s - a.s)[0];
  const et = best && best.s > 0 ? best.t : types.find(t => t.id === "et-other");
  if (!et) return { event_type: null, items: [], note: "No matching event type" };
  const items = await q<{ label: string; category: string; sub_event: string; budget_share: number }>(
    `select i.label, k.name as category, i.sub_event, i.budget_share from event_template_items i join categories k on k.id = i.category_id
     where i.template_id = (select id from event_templates where event_type_id = $1 order by (tradition_id is null) desc, (size_tier = 'standard') desc limit 1) order by i.sort`, [et.id]);
  return { event_type: et.name, items, note: "budget_share is a rough per cent of the budget, a suggestion only." };
}

async function runTool(name: string, input: unknown): Promise<unknown> {
  if (name === "search_listings") {
    const r = await searchListings(SearchIn.parse(input));
    return r.length ? { results: r, note: "Prices are from listings on Utsella; seed prices are examples." } : { results: [], note: "No listings match" };
  }
  if (name === "list_categories") {
    CatIn.parse(input);
    return { categories: (await categories()).map(c => ({ name: c.name, kind: c.kind })) };
  }
  if (name === "event_checklist") return eventChecklist(ChecklistIn.parse(input).event_type);
  throw new Error(`Unknown tool ${name}`);
}

const REFUSAL = "Sorry, I can't help with that. I can help you plan an event and find vendors on Utsella.";
const BUSY = "The assistant is busy right now. Please try again in a minute.";
const FAIL = "Sorry, the assistant could not answer just now. Please try again, or use Get quotes at /quotes/new.";
const textOf = (content: Anthropic.Beta.BetaContentBlock[]) => content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map(b => b.text).join("\n").trim();

export async function runAssistant(history: ChatMsg[]): Promise<string> {
  const client = new Anthropic();
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map(m => ({ role: m.role, content: m.content }));
  try {
    for (let i = 0; i < 6; i++) {
      const res = await client.beta.messages.create({
        model: process.env.ASSISTANT_MODEL || "claude-opus-5-5", max_tokens: 8000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        output_config: { effort: "low" }, system: SYSTEM, tools, messages,
      });
      if (res.stop_reason === "refusal") return REFUSAL;
      if (res.stop_reason !== "tool_use") {
        const t = textOf(res.content);
        if (res.stop_reason === "max_tokens") return (t ? t + "\n\n" : "") + "(The answer was cut short. Ask me to continue.)";
        return t || FAIL;
      }
      messages.push({ role: "assistant", content: res.content });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const b of res.content) {
        if (b.type !== "tool_use") continue;
        try { results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(await runTool(b.name, b.input)) }); }
        catch (e) { results.push({ type: "tool_result", tool_use_id: b.id, is_error: true, content: e instanceof Error ? e.message.slice(0, 300) : "Tool failed" }); }
      }
      messages.push({ role: "user", content: results });
    }
    return FAIL;
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return BUSY;
    if (e instanceof Anthropic.APIError) { console.error("assistant api error", e.status, e.message); return FAIL; }
    throw e;
  }
}

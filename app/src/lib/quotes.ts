import { one, pool, q } from "./db";
import { money, niceDate } from "./format";
import { photosFor } from "./media";
import { processOutbox } from "./notify";

// Quote requests: a customer asks once, matching vendors reply in one format, the customer chooses.
// Utsella never picks. Authorisation is checked here on every call.

const APP = () => process.env.APP_URL ?? "http://localhost:3000";
const today = () => new Date().toISOString().slice(0, 10);

export type QuoteRequest = { id: string; ownerId: string; cityId: string; cityName: string; categoryId: string; categoryName: string; eventTypeName: string | null;
  eventDate: string; guests: number | null; venueArea: string; budgetMinMinor: number | null; budgetMaxMinor: number | null; currency: string; details: string;
  status: "open" | "chosen" | "closed"; chosenQuoteId: string | null; createdAt: string };
export type Quote = { id: string; requestId: string; vendorId: string; totalMinor: number; included: string; notIncluded: string; dateFree: boolean; note: string; createdAt: string };
export type QuoteWithVendor = Quote & { businessName: string; handle: string; verified: boolean; ratingAvg: number; ratingCount: number; coverUrl: string | null };

const REQ = `r.id, r.owner_id as "ownerId", r.city_id as "cityId", rg.name as "cityName", r.category_id as "categoryId", c.name as "categoryName", et.name as "eventTypeName",
  r.event_date as "eventDate", r.guests, r.venue_area as "venueArea", r.budget_min_minor as "budgetMinMinor", r.budget_max_minor as "budgetMaxMinor", r.currency, r.details,
  r.status, r.chosen_quote_id as "chosenQuoteId", r.created_at as "createdAt"`;
const REQ_FROM = `from quote_requests r join regions rg on rg.id = r.city_id join categories c on c.id = r.category_id left join event_types et on et.id = r.event_type_id`;
const QUOTE = `id, request_id as "requestId", vendor_id as "vendorId", total_minor as "totalMinor", included, not_included as "notIncluded", date_free as "dateFree", note, created_at as "createdAt"`;

/** SQL fragment: vendor $1 serves the request city and has a live service or gear item in the request category. */
const MATCH = `r.city_id = any (v.serves_region_ids) and (
  exists (select 1 from services s where s.vendor_id = v.id and s.status = 'live' and s.category_id = r.category_id)
  or exists (select 1 from equipment e where e.vendor_id = v.id and e.status = 'live' and e.category_id = r.category_id))`;

export type RequestInput = { cityId: string; categoryId: string; eventTypeId: string | null; eventDate: string; guests: number | null; venueArea: string;
  budgetMinMinor: number | null; budgetMaxMinor: number | null; details: string };

export async function createRequest(userId: string, i: RequestInput): Promise<string | null> {
  const cur = await one<{ currency: string }>(`select co.currency from regions rg join countries co on co.code = rg.country_code where rg.id = $1 and rg.kind = 'city' and rg.active`, [i.cityId]);
  if (!cur) return null;
  const row = await one<{ id: string }>(`insert into quote_requests (owner_id, city_id, category_id, event_type_id, event_date, guests, venue_area, budget_min_minor, budget_max_minor, currency, details)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
    [userId, i.cityId, i.categoryId, i.eventTypeId, i.eventDate, i.guests, i.venueArea, i.budgetMinMinor, i.budgetMaxMinor, cur.currency, i.details]);
  if (!row) return null;
  await notifyNewRequest(row.id);
  void processOutbox().catch(() => {});
  return row.id;
}

export type MyRequest = QuoteRequest & { quoteCount: number };
export const myRequests = (userId: string) => q<MyRequest>(`select ${REQ}, (select count(*)::int from quotes qt where qt.request_id = r.id) as "quoteCount" ${REQ_FROM}
  where r.owner_id = $1 order by r.created_at desc`, [userId]);

/** The request and its quotes, cheapest first. Null unless the user owns the request. */
export async function requestForOwner(id: string, userId: string) {
  const request = await one<QuoteRequest>(`select ${REQ} ${REQ_FROM} where r.id = $1 and r.owner_id = $2`, [id, userId]); if (!request) return null;
  const rows = await q<Omit<QuoteWithVendor, "coverUrl">>(`select ${QUOTE.split(",").map(c => "qt." + c.trim()).join(", ")}, v.business_name as "businessName", v.handle, v.verification = 'verified' as verified,
      v.rating_avg as "ratingAvg", v.rating_count as "ratingCount"
    from quotes qt join vendors v on v.id = qt.vendor_id where qt.request_id = $1 and length(qt.included) >= 10 order by qt.total_minor, qt.created_at`, [id]);
  const quotes: QuoteWithVendor[] = await Promise.all(rows.map(async r => ({ ...r, coverUrl: (await photosFor("vendor", r.vendorId))[0]?.url ?? null })));
  return { request, quotes };
}

export type VendorRequest = QuoteRequest & { myQuote: Quote | null };
export const openRequestsForVendor = (vendorId: string) => q<VendorRequest>(`select ${REQ},
    (select row_to_json(x) from (select ${QUOTE} from quotes qt where qt.request_id = r.id and qt.vendor_id = v.id) x) as "myQuote"
  ${REQ_FROM} join vendors v on v.id = $1
  where r.status = 'open' and r.event_date >= $2 and ${MATCH} order by r.event_date, r.created_at`, [vendorId, today()]);

export type QuoteInput = { totalMinor: number; included: string; notIncluded: string; dateFree: boolean; note: string };

export async function submitQuote(userId: string, requestId: string, vendorId: string, i: QuoteInput): Promise<string | null> {
  const ok = await one(`select 1 from quote_requests r join vendors v on v.id = $2 and v.owner_id = $3
    where r.id = $1 and r.status = 'open' and r.event_date >= $4 and ${MATCH}`, [requestId, vendorId, userId, today()]);
  if (!ok) return "This request is closed or does not match your listings.";
  const r = await one<{ id: string; fresh: boolean }>(`insert into quotes (request_id, vendor_id, total_minor, included, not_included, date_free, note) values ($1,$2,$3,$4,$5,$6,$7)
    on conflict (request_id, vendor_id) do update set total_minor = excluded.total_minor, included = excluded.included, not_included = excluded.not_included, date_free = excluded.date_free, note = excluded.note
    returning id, (xmax = 0) as fresh`, [requestId, vendorId, i.totalMinor, i.included, i.notIncluded, i.dateFree, i.note]);
  if (r?.fresh) { await notifyQuote(r.id); void processOutbox().catch(() => {}); }
  return null;
}

export async function chooseQuote(userId: string, requestId: string, quoteId: string): Promise<boolean> {
  const done = await one<{ id: string }>(`update quote_requests r set status = 'chosen', chosen_quote_id = $3 where r.id = $1 and r.owner_id = $2 and r.status = 'open'
    and exists (select 1 from quotes qt where qt.id = $3 and qt.request_id = r.id) returning r.id`, [requestId, userId, quoteId]);
  if (!done) return false;
  await notifyChosen(quoteId); void processOutbox().catch(() => {});
  return true;
}

// ---------- email (outbox, no booking id) ----------
const queue = (to: string | null, subject: string, body: string, kind: string) =>
  to ? pool.query(`insert into notifications (to_address, subject, body, kind, booking_id) values ($1,$2,$3,$4,null)`, [to, subject, body, kind]) : Promise.resolve();

async function notifyNewRequest(requestId: string) {
  const r = await one<QuoteRequest>(`select ${REQ} ${REQ_FROM} where r.id = $1`, [requestId]); if (!r) return;
  const owners = await q<{ email: string; handle: string }>(`select distinct on (u.email) u.email, v.handle from quote_requests r join vendors v on ${MATCH} join users u on u.id = v.owner_id where r.id = $1`, [requestId]);
  for (const o of owners) await queue(o.email, `Quote request: ${r.categoryName} in ${r.cityName} on ${niceDate(r.eventDate)}`,
    `A customer in ${r.cityName} is asking for quotes for ${r.categoryName} on ${niceDate(r.eventDate)}${r.guests ? ` for ${r.guests} guests` : ""}.\n\n"${r.details}"\n\nSend your quote from your dashboard: ${APP()}/vendor/${o.handle}\nThe customer compares quotes and chooses. Utsella does not pick.\n\nUtsella`, "quote.request");
}

async function notifyQuote(quoteId: string) {
  const r = await one<{ to: string | null; id: string; vendor: string; total: number; currency: string; category: string }>(`select u.email as to, r.id, v.business_name as vendor, qt.total_minor as total, r.currency, c.name as category
    from quotes qt join quote_requests r on r.id = qt.request_id join vendors v on v.id = qt.vendor_id join categories c on c.id = r.category_id join users u on u.id = r.owner_id where qt.id = $1`, [quoteId]);
  if (r) await queue(r.to, `New quote from ${r.vendor}`, `${r.vendor} sent a quote of ${money(r.total, r.currency)} for ${r.category}.\n\nCompare all your quotes and choose: ${APP()}/quotes/${r.id}\n\nUtsella`, "quote.received");
}

async function notifyChosen(quoteId: string) {
  const r = await one<{ to: string | null; handle: string; customer: string | null; email: string; category: string; date: string }>(`select vu.email as to, v.handle, cu.name as customer, cu.email, c.name as category, r.event_date as date
    from quotes qt join quote_requests r on r.id = qt.request_id join vendors v on v.id = qt.vendor_id left join users vu on vu.id = v.owner_id join users cu on cu.id = r.owner_id join categories c on c.id = r.category_id where qt.id = $1`, [quoteId]);
  if (r) await queue(r.to, `Your quote was chosen for ${niceDate(r.date)}`, `${r.customer || "The customer"} chose your quote for ${r.category} on ${niceDate(r.date)}. Please contact them to confirm the details: ${r.email}.\n\nDashboard: ${APP()}/vendor/${r.handle}\n\nUtsella`, "quote.chosen");
}

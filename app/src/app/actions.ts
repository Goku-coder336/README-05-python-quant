"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import * as data from "@/lib/data";
import * as planner from "@/lib/planner";
import * as media from "@/lib/media";
import { notifyBooking, notifyReview } from "@/lib/notify";
import * as reviews from "@/lib/reviews";
import * as quotes from "@/lib/quotes";
import { currentUser, deleteAccount, requestCode, signOut, verifyCode } from "@/lib/auth";
import { limited } from "@/lib/ratelimit";
import { isStyle } from "@/lib/format";

export type FormState = { error?: string; fields?: Record<string, string>; step?: "code"; ok?: boolean };

const fieldsOf = (f: FormData) => Object.fromEntries([...f.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");
const phone = z.string().trim().regex(/^\+?[0-9 ]{8,16}$/, "Enter a phone number with country code, for example +91 98470 12345.").transform(s => s.replace(/\s/g, ""));
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/account");
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Check the form and try again.";

// ---------- sign in ----------
export async function sendCode(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  if (await limited("code", 10, 3600_000)) return { error: "Too many attempts from this connection. Try again later.", fields };
  const r = await requestCode(String(f.get("email") ?? ""));
  return r.ok ? { step: "code", fields } : { error: r.error, fields };
}

export async function checkCode(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  if (await limited("verify", 30, 3600_000)) return { error: "Too many attempts. Try again later.", fields, step: "code" };
  const r = await verifyCode(String(f.get("email") ?? ""), String(f.get("code") ?? ""));
  if (!r.ok) return { error: r.error, fields, step: "code" };
  redirect(safeNext(String(f.get("next") ?? "/account")));
}

export async function signOutAction(f: FormData) { await signOut(f.get("everywhere") === "1"); redirect("/"); }

export async function deleteAccountAction(f: FormData) {
  const u = await currentUser(); if (!u) redirect("/signin");
  if (String(f.get("confirm") ?? "").trim().toLowerCase() !== u.email) redirect("/account?delete=mismatch");
  await deleteAccount(u.id); redirect("/?deleted=1");
}

// ---------- customer ----------
const BookingInput = z.object({
  kind: z.enum(["service", "equipment"]), itemId: z.string().min(1).max(40),
  startsOn: date, endsOn: z.union([date, z.literal("")]).optional(),
  name: z.string().trim().min(2, "Enter your name.").max(80), phone, note: z.string().max(500).optional().default(""),
  eventItemId: z.string().max(40).optional().default(""),
});

export async function requestBooking(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  if (await limited("booking", 20, 3600_000)) return { error: "Too many requests. Try again later.", fields };
  const p = BookingInput.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  const today = new Date().toISOString().slice(0, 10);
  if (p.data.startsOn < today) return { error: "That date has passed. Choose a future date.", fields };
  const user = await currentUser();
  if (!user) return { error: "Sign in to send a booking request, so we can tell you when the vendor replies.", fields };
  // Only link the booking to a checklist item the signed-in customer owns.
  const eventItemId = p.data.eventItemId ? (await planner.ownedItemForBooking(p.data.eventItemId, user.id))?.id ?? null : null;
  const r = await data.createBooking({ eventItemId, itemKind: p.data.kind, itemId: p.data.itemId, startsOn: p.data.startsOn, endsOn: p.data.endsOn || p.data.startsOn, customerName: p.data.name, customerPhone: p.data.phone, note: p.data.note, customerId: user.id });
  if (!r.ok) return { error: r.error, fields };
  await notifyBooking(r.booking.id, ["booking.requested.vendor", "booking.requested.customer"]);
  redirect(`/bookings/${r.booking.id}`);
}

// ---------- vendor ----------
const VendorInput = z.object({
  businessName: z.string().trim().min(2, "Enter your business name.").max(80),
  phone: phone.refine(() => true, "Enter a WhatsApp number with country code."),
  cityId: z.string().min(1, "Choose your city."), bio: z.string().max(400).optional().default(""),
});

export async function joinAsVendor(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) redirect("/signin?next=/vendor/join");
  const p = VendorInput.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  if (!(await data.region(p.data.cityId))) return { error: "Choose your city.", fields };
  const valid = new Set((await data.traditions()).map(t => t.id));
  const v = await data.createVendor(user.id, { ...p.data, traditionIds: f.getAll("traditionIds").map(String).filter(t => valid.has(t)) });
  redirect(`/vendor/${v.handle}?welcome=1`);
}

const ListingInput = z.object({
  handle: z.string().min(1), categoryId: z.string().min(1, "Choose a category."),
  title: z.string().trim().min(3, "Give the listing a title.").max(100), description: z.string().max(2000).optional().default(""),
  price: z.coerce.number({ error: "Enter a price above zero." }).positive("Enter a price above zero.").max(100_000_000),
  deposit: z.coerce.number().min(0).max(100_000_000).optional().default(0),
  maxGuests: z.union([z.literal(""), z.coerce.number().int().min(1).max(100000)]).optional(),
  units: z.coerce.number().int().min(1).max(50).optional().default(1),
  included: z.string().max(500).optional().default(""),
  handover: z.enum(["pickup", "delivery", "both"]).optional().default("pickup"),
  deliveryFee: z.coerce.number().min(0, "Delivery fee cannot be negative.").max(100_000_000).optional().default(0),
});

export async function addListing(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) return { error: "Your session ended. Sign in again." };
  const p = ListingInput.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  const vendor = await data.vendorByHandle(p.data.handle);
  if (!vendor || vendor.ownerId !== user.id) return { error: "You can only add listings to your own business." };
  const cat = (await data.categories()).find(c => c.id === p.data.categoryId);
  if (!cat) return { error: "Choose a category.", fields };
  const price = Math.round(p.data.price * 100);
  if (cat.kind === "service") {
    const max = typeof p.data.maxGuests === "number" ? p.data.maxGuests : null;
    await data.addService(vendor.id, user.id, { categoryId: cat.id, title: p.data.title, description: p.data.description, included: p.data.included.split(",").map(s => s.trim()).filter(Boolean).slice(0, 20), priceMinor: price, priceUnit: "event", minGuests: null, maxGuests: max, advancePct: 30, styles: [...f.getAll("styles").map(String).filter(isStyle).slice(0, 4), ...(max && max <= 50 ? ["intimate"] : [])], traditionIds: vendor.traditionIds });
  } else {
    await data.addEquipment(vendor.id, user.id, { categoryId: cat.id, title: p.data.title, description: p.data.description, specs: {}, dayRateMinor: price, depositMinor: Math.round(p.data.deposit * 100), needsOperator: f.get("needsOperator") === "on", units: p.data.units, handover: p.data.handover, deliveryFeeMinor: p.data.handover === "pickup" ? 0 : Math.round(p.data.deliveryFee * 100), setupIncluded: f.get("setupIncluded") === "on" });
  }
  revalidatePath(`/vendor/${vendor.handle}`);
  return { ok: true, fields: {} };
}

export async function updateListingAction(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) return { error: "Your session ended. Sign in again." };
  const kind = f.get("kind") === "equipment" ? "equipment" : "service"; const id = String(f.get("id") ?? "");
  const p = ListingInput.omit({ handle: true, categoryId: true }).safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  const cur = await data.ownedListing(kind, id, user.id); if (!cur) return { error: "You can only edit your own listings.", fields };
  const price = Math.round(p.data.price * 100);
  let ok;
  if (kind === "service") {
    const max = typeof p.data.maxGuests === "number" ? p.data.maxGuests : null;
    ok = await data.updateService(id, user.id, { title: p.data.title, description: p.data.description, included: p.data.included.split(",").map(s => s.trim()).filter(Boolean).slice(0, 20), priceMinor: price, maxGuests: max, styles: [...f.getAll("styles").map(String).filter(isStyle).slice(0, 4), ...(max && max <= 50 ? ["intimate"] : [])] });
  } else {
    ok = await data.updateEquipment(id, user.id, { title: p.data.title, description: p.data.description, dayRateMinor: price, depositMinor: Math.round(p.data.deposit * 100), needsOperator: f.get("needsOperator") === "on", units: p.data.units, handover: p.data.handover, deliveryFeeMinor: p.data.handover === "pickup" ? 0 : Math.round(p.data.deliveryFee * 100), setupIncluded: f.get("setupIncluded") === "on" });
  }
  if (!ok) return { error: "Could not save the listing. Try again.", fields };
  revalidatePath(`/vendor/${cur.handle}`); revalidatePath(`/v/${cur.handle}`); revalidatePath(`/${kind === "service" ? "s" : "e"}/${id}`);
  redirect(`/vendor/${cur.handle}`);
}

export async function setListingStatusAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const kind = f.get("kind") === "equipment" ? "equipment" : "service"; const id = String(f.get("id") ?? ""); const to = f.get("to") === "live" ? "live" : "paused";
  const cur = await data.ownedListing(kind, id, user.id); if (!cur) return;
  await data.setListingStatus(kind, id, user.id, to);
  revalidatePath(`/vendor/${cur.handle}`); revalidatePath(`/v/${cur.handle}`); revalidatePath(`/${kind === "service" ? "s" : "e"}/${id}`);
}

export async function decideBooking(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const d = String(f.get("decision")); const handle = String(f.get("handle"));
  const bookingId = String(f.get("bookingId"));
  if ((d === "accepted" || d === "declined") && await data.setBookingStatus(bookingId, user.id, d)) await notifyBooking(bookingId, [d === "accepted" ? "booking.accepted" : "booking.declined"]);
  revalidatePath(`/vendor/${handle}`);
}

// ---------- event planner ----------
const EventInput = z.object({
  eventTypeId: z.string().min(1, "Choose what you are planning."),
  traditionId: z.string().optional().default(""),
  cityId: z.string().min(1, "Choose the city."),
  title: z.string().trim().min(2, "Give your event a name, for example Anu and Joel's wedding.").max(80),
  guestCount: z.union([z.literal(""), z.coerce.number().int().min(1, "Guests must be at least 1.").max(20000)]).optional().default(""),
  budget: z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000_000)]).optional().default(""),
  eventDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional().default(""),
});

export async function createEventAction(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) redirect("/signin?next=/plan");
  const p = EventInput.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  if (p.data.eventDate && p.data.eventDate < new Date().toISOString().slice(0, 10)) return { error: "That date has passed. Choose a future date or leave it empty.", fields };
  const types = await planner.eventTypes(); if (!types.some(t => t.id === p.data.eventTypeId)) return { error: "Choose what you are planning.", fields };
  const trads = await data.traditions(); const traditionId = trads.some(t => t.id === p.data.traditionId) ? p.data.traditionId : null;
  if (!(await data.region(p.data.cityId))) return { error: "Choose the city.", fields };
  const ev = await planner.createEvent(user.id, { eventTypeId: p.data.eventTypeId, traditionId, cityId: p.data.cityId, title: p.data.title,
    guestCount: typeof p.data.guestCount === "number" ? p.data.guestCount : null, budgetMinor: typeof p.data.budget === "number" ? Math.round(p.data.budget * 100) : null,
    eventDate: p.data.eventDate || null });
  if (!ev) return { error: "Could not create the event. Try again.", fields };
  redirect(`/my/events/${ev.id}`);
}

const Status = z.enum(["todo", "shortlisted", "booked", "skipped"]);
export async function setItemStatusAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const st = Status.safeParse(f.get("status")); if (!st.success || st.data === "booked") return;
  await planner.setItemStatus(String(f.get("itemId")), user.id, st.data);
  revalidatePath(`/my/events/${String(f.get("eventId"))}`);
}

export async function addItemAction(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser(); if (!user) redirect("/signin");
  const label = String(f.get("label") ?? "").trim(); const categoryId = String(f.get("categoryId") ?? ""); const eventId = String(f.get("eventId"));
  if (label.length < 2) return { error: "Name the item, for example Welcome drinks." };
  if (!(await data.categories()).some(c => c.id === categoryId)) return { error: "Choose a category." };
  await planner.addItem(eventId, user.id, { categoryId, label: label.slice(0, 80), subEvent: String(f.get("subEvent") || "Added by you").slice(0, 40) });
  revalidatePath(`/my/events/${eventId}`); return { ok: true };
}

export async function removeItemAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  await planner.removeItem(String(f.get("itemId")), user.id); revalidatePath(`/my/events/${String(f.get("eventId"))}`);
}

const Kind = z.enum(["service", "equipment"]);
export async function saveToEventAction(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser(); if (!user) return { error: "Sign in to save to an event." };
  const k = Kind.safeParse(f.get("itemKind")); if (!k.success) return { error: "Something went wrong." };
  const r = await planner.saveToEvent(String(f.get("eventId")), user.id, k.data, String(f.get("itemId")));
  return r ? { ok: true, fields: { eventId: String(f.get("eventId")) } } : { error: "Could not save to that event." };
}

export async function unsaveAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const k = Kind.safeParse(f.get("itemKind")); if (!k.success) return;
  await planner.unsave(String(f.get("eventItemId")), user.id, k.data, String(f.get("itemId")));
  revalidatePath(`/my/events/${String(f.get("eventId"))}`);
}

export async function deleteEventAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  await planner.deleteEvent(String(f.get("eventId")), user.id); redirect("/my/events");
}

// ---------- photos ----------
export type PhotoState = { error?: string; ok?: string };
const Owner = z.enum(["vendor", "service", "equipment"]);

export async function uploadPhotosAction(_: PhotoState, f: FormData): Promise<PhotoState> {
  const user = await currentUser(); if (!user) return { error: "Your session ended. Sign in again." };
  if (await limited("upload", 60, 3600_000)) return { error: "Too many uploads. Try again later." };
  const kind = Owner.safeParse(f.get("kind")); if (!kind.success) return { error: "Something went wrong." };
  const files = f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return { error: "Choose at least one photo." };
  if (files.length > 6) return { error: "Upload up to 6 photos at a time." };
  const r = await media.uploadPhotos(user.id, kind.data, String(f.get("ownerId")), files);
  revalidatePath(`/vendor/${String(f.get("handle"))}`);
  if (!r.added) return { error: r.errors.join(" ") || "No photos were added." };
  return { ok: `${r.added} photo${r.added === 1 ? "" : "s"} added.${r.errors.length ? " " + r.errors.join(" ") : ""}` };
}

export async function deletePhotoAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  await media.deletePhoto(user.id, String(f.get("mediaId"))); revalidatePath(`/vendor/${String(f.get("handle"))}`);
}

export async function coverPhotoAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  await media.makeCover(user.id, String(f.get("mediaId"))); revalidatePath(`/vendor/${String(f.get("handle"))}`);
}

export async function cancelBookingAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin?next=/my/bookings");
  const id = String(f.get("bookingId"));
  if (await data.cancelBooking(id, user.id)) await notifyBooking(id, ["booking.cancelled.vendor"]);
  revalidatePath("/my/bookings"); revalidatePath(`/bookings/${id}`);
}

// ---------- reviews ----------
export type ReviewState = { error?: string; ok?: boolean };
const ReviewInput = z.object({ bookingId: z.string().min(1), rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5), body: z.string().trim().max(1000, "Keep it under 1,000 characters.").optional().default("") });

export async function reviewAction(_: ReviewState, f: FormData): Promise<ReviewState> {
  const user = await currentUser(); if (!user) return { error: "Sign in again to leave a review." };
  if (await limited("review", 20, 3600_000)) return { error: "Too many attempts. Try again later." };
  const p = ReviewInput.safeParse({ bookingId: f.get("bookingId"), rating: f.get("rating") ?? 0, body: f.get("body") ?? "" });
  if (!p.success) return { error: p.error.issues[0]?.message };
  const r = await reviews.createReview(user.id, p.data.bookingId, p.data.rating, p.data.body);
  if (!r) return { error: "This booking cannot be reviewed. Reviews open after the event date, once per booking." };
  await notifyReview(r.id);
  // No revalidatePath: in Next.js it also refreshes the current page, which would unmount this form
  // before its thank-you shows. Vendor pages render fresh on every request, so nothing goes stale.
  return { ok: true };
}

export async function replyReviewAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const reply = String(f.get("reply") ?? "").trim().slice(0, 600);
  await reviews.replyToReview(user.id, String(f.get("reviewId")), reply);
  revalidatePath(`/vendor/${String(f.get("handle"))}`);
}

// ---------- availability ----------
export type BlockState = { error?: string; ok?: boolean };
const BlockInput = z.object({ vendorId: z.string().min(1), handle: z.string().min(1), from: date, to: z.union([z.literal(""), date]), note: z.string().trim().max(120).default("") });
export async function addBlockAction(_: BlockState, f: FormData): Promise<BlockState> {
  const user = await currentUser(); if (!user) redirect("/signin");
  const p = BlockInput.safeParse(fieldsOf(f)); if (!p.success) return { error: first(p.error) };
  const { vendorId, handle, from, note } = p.data; const to = p.data.to || from;
  if (from < new Date().toISOString().slice(0, 10)) return { error: "Choose today or a later date." };
  const err = await data.addBlock(user.id, vendorId, from, to, note); if (err) return { error: err };
  revalidatePath(`/vendor/${handle}`); return { ok: true };
}
export async function removeBlockAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  await data.removeBlock(user.id, Number(f.get("blockId"))); revalidatePath(`/vendor/${String(f.get("handle"))}`);
}

// ---------- gear handover and return photos ----------
export async function uploadEvidenceAction(_: PhotoState, f: FormData): Promise<PhotoState> {
  const user = await currentUser(); if (!user) return { error: "Your session ended. Sign in again." };
  if (await limited("upload", 60, 3600_000)) return { error: "Too many uploads. Try again later." };
  const stage = z.enum(["handover", "return"]).safeParse(f.get("stage")); if (!stage.success) return { error: "Something went wrong." };
  const files = f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return { error: "Choose at least one photo." };
  if (files.length > 6) return { error: "Upload up to 6 photos at a time." };
  const bookingId = String(f.get("bookingId"));
  const r = await media.uploadEvidence(user.id, bookingId, stage.data, files);
  revalidatePath(`/bookings/${bookingId}`);
  if (!r.added) return { error: r.errors.join(" ") || "No photos were added." };
  return { ok: `${r.added} photo${r.added === 1 ? "" : "s"} added.${r.errors.length ? " " + r.errors.join(" ") : ""}` };
}

// ---------- quote requests ----------
const money2 = z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000_000)]).optional().default("");
const QuoteRequestInput = z.object({
  cityId: z.string().min(1, "Choose the city."), categoryId: z.string().min(1, "Choose what you need."),
  eventTypeId: z.string().optional().default(""), eventDate: date,
  guests: z.union([z.literal(""), z.coerce.number().int().min(1, "Guests must be at least 1.").max(20000, "Guests must be 20,000 or fewer.")]).optional().default(""),
  venueArea: z.string().trim().max(80, "Venue area is too long.").optional().default(""),
  budgetMin: money2, budgetMax: money2,
  details: z.string().trim().min(10, "Add a few details so vendors can quote (at least 10 characters).").max(1000, "Details must be 1,000 characters or fewer."),
});

export async function createQuoteRequestAction(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) redirect("/signin?next=/quotes/new");
  if (await limited("quote-request", 5, 3600_000)) return { error: "Too many requests. Try again later.", fields };
  const p = QuoteRequestInput.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  if (p.data.eventDate < new Date().toISOString().slice(0, 10)) return { error: "That date has passed. Choose a future date.", fields };
  const min = typeof p.data.budgetMin === "number" ? Math.round(p.data.budgetMin * 100) : null, max = typeof p.data.budgetMax === "number" ? Math.round(p.data.budgetMax * 100) : null;
  if (min !== null && max !== null && min > max) return { error: "The minimum budget cannot be above the maximum.", fields };
  if (!(await data.categories()).some(c => c.id === p.data.categoryId)) return { error: "Choose what you need.", fields };
  const types = await planner.eventTypes(); const eventTypeId = types.some(t => t.id === p.data.eventTypeId) ? p.data.eventTypeId : null;
  const id = await quotes.createRequest(user.id, { cityId: p.data.cityId, categoryId: p.data.categoryId, eventTypeId, eventDate: p.data.eventDate,
    guests: typeof p.data.guests === "number" ? p.data.guests : null, venueArea: p.data.venueArea, budgetMinMinor: min, budgetMaxMinor: max, details: p.data.details });
  if (!id) return { error: "Could not send the request. Check the city and try again.", fields };
  redirect(`/quotes/${id}`);
}

const QuoteInputZ = z.object({
  requestId: z.string().min(1).max(40), vendorId: z.string().min(1).max(40), handle: z.string().min(1).max(80),
  total: z.coerce.number().positive("Enter the total price.").max(1_000_000_000),
  included: z.string().trim().min(10, "Say what is included (at least 10 characters).").max(1000),
  notIncluded: z.string().trim().max(1000).optional().default(""),
  dateFree: z.enum(["yes", "no"]), note: z.string().trim().max(500).optional().default(""),
});

export async function submitQuoteAction(_: FormState, f: FormData): Promise<FormState> {
  const fields = fieldsOf(f);
  const user = await currentUser(); if (!user) redirect("/signin");
  const p = QuoteInputZ.safeParse(fields);
  if (!p.success) return { error: first(p.error), fields };
  const err = await quotes.submitQuote(user.id, p.data.requestId, p.data.vendorId, { totalMinor: Math.round(p.data.total * 100), included: p.data.included,
    notIncluded: p.data.notIncluded, dateFree: p.data.dateFree === "yes", note: p.data.note });
  if (err) return { error: err, fields };
  revalidatePath(`/vendor/${p.data.handle}`);
  return { ok: true, fields };
}

export async function chooseQuoteAction(f: FormData) {
  const user = await currentUser(); if (!user) redirect("/signin");
  const requestId = String(f.get("requestId") ?? "");
  await quotes.chooseQuote(user.id, requestId, String(f.get("quoteId") ?? ""));
  revalidatePath(`/quotes/${requestId}`);
}

// ---------- helper (no AI: answers come only from live listings) ----------
export type HelperCard = { key: string; name: string; vendor: string; category: string; price: string; rating: string | null; href: string; why: string };
export type HelperAnswer = { text?: string; cards: HelperCard[]; quotesLink?: boolean; error?: string };

const toCard = async (l: data.Listing, cats: Map<string, string>, why: string): Promise<HelperCard> => {
  const { money, unitLabel } = await import("@/lib/format");
  const isS = l.kind === "service";
  const minor = isS ? l.item.priceMinor : l.item.dayRateMinor;
  const unit = isS ? unitLabel[l.item.priceUnit] : "per day";
  return {
    key: l.item.id, name: l.item.title, vendor: l.vendor.businessName, category: cats.get(l.item.categoryId) ?? "",
    price: `${money(minor, l.item.currency)} ${unit}`, rating: l.vendor.ratingCount > 0 ? `${l.vendor.ratingAvg.toFixed(1)} (${l.vendor.ratingCount})` : null,
    href: (isS ? "/s/" : "/e/") + l.item.id, why,
  };
};
const priceOf = (l: data.Listing) => (l.kind === "service" ? l.item.priceMinor : l.item.dayRateMinor);
const byRatingThenPrice = (a: data.Listing, b: data.Listing) => b.vendor.ratingAvg - a.vendor.ratingAvg || priceOf(a) - priceOf(b);
const NONE = "No listings match yet.";

const askSchema = z.object({
  q: z.enum(["cheapest", "budget", "free", "small", "tradition", "rated", "delivery", "setup", "categories", "how"]),
  cityId: z.string().min(1).max(60), categoryId: z.string().max(60).optional(),
  budget: z.coerce.number().int().min(1).max(100_000_000).optional(), date: date.optional(), traditionId: z.string().max(60).optional(),
});

export async function helperAsk(input: unknown): Promise<HelperAnswer> {
  const p = askSchema.safeParse(input);
  if (!p.success) return { cards: [], error: first(p.error) };
  const { q, cityId, categoryId, budget, date: day, traditionId } = p.data;
  if (q === "how") return { cards: [], text: "You choose and book yourself. Before you pay, you see a summary and the question \"Is this right? Shall I book it?\". Payment through Utsella is coming soon. Utsella never chooses or books for you." };
  const cats = new Map((await data.categories()).map(c => [c.id, c.name]));
  const cat = categoryId || undefined;
  const cards = async (ls: data.Listing[], why: (l: data.Listing) => string) => Promise.all(ls.slice(0, 5).map(l => toCard(l, cats, why(l))));
  const empty = (): HelperAnswer => ({ cards: [], text: NONE });
  if (q === "categories") {
    const names = [...new Set((await data.listings({ cityId })).map(l => cats.get(l.item.categoryId)).filter(Boolean))] as string[];
    return names.length ? { cards: [], text: `Categories with live listings here: ${names.join(", ")}.` } : empty();
  }
  if (q === "budget" && !budget) return { cards: [], error: "Enter a budget first." };
  if (q === "free" && !day) return { cards: [], error: "Choose a date first." };
  if (q === "tradition" && !traditionId) return { cards: [], error: "Choose a tradition first." };
  let ls = await data.listings({
    cityId, categoryId: cat, intimate: q === "small", traditionId: q === "tradition" ? traditionId : undefined,
    maxPriceMinor: q === "budget" ? budget! * 100 : undefined, freeOn: q === "free" ? day : undefined,
  });
  let why: (l: data.Listing) => string = () => "Matches your choices.";
  if (q === "cheapest") { ls = [...ls].sort((a, b) => priceOf(a) - priceOf(b)); why = () => "Among the lowest prices listed here."; }
  if (q === "rated") { ls = ls.filter(l => l.vendor.ratingCount > 0).sort(byRatingThenPrice); why = l => `Vendor rating ${l.vendor.ratingAvg.toFixed(1)} from ${l.vendor.ratingCount} reviews.`; }
  if (q === "delivery") { ls = ls.filter(l => l.kind === "equipment" && l.item.handover !== "pickup"); why = () => "Owner offers delivery."; }
  if (q === "setup") { ls = ls.filter(l => l.kind === "equipment" && l.item.setupIncluded); why = () => "Setup at the venue is included."; }
  if (q === "budget") why = () => "Within your budget.";
  if (q === "free") why = () => "Not marked busy on that date.";
  if (q === "small") why = () => "Suits small or intimate events.";
  if (q === "tradition") why = () => "Offered for that tradition.";
  return ls.length ? { cards: await cards(ls, why) } : empty();
}

const planSchema = z.object({ categoryId: z.string().min(1).max(60), date, cityId: z.string().min(1).max(60), budget: z.coerce.number().int().min(1).max(100_000_000) });

export async function helperPlan(input: unknown): Promise<HelperAnswer> {
  const p = planSchema.safeParse(input);
  if (!p.success) return { cards: [], error: first(p.error) };
  const { categoryId, date: day, cityId, budget } = p.data;
  const cats = new Map((await data.categories()).map(c => [c.id, c.name]));
  const ls = (await data.listings({ cityId, categoryId, freeOn: day, maxPriceMinor: budget * 100 })).sort(byRatingThenPrice).slice(0, 3);
  const cards = await Promise.all(ls.map(l => toCard(l, cats, l.vendor.ratingCount > 0
    ? `Not marked busy on that date, within budget, vendor rating ${l.vendor.ratingAvg.toFixed(1)} from ${l.vendor.ratingCount} reviews.`
    : "Not marked busy on that date, within budget, no reviews yet.")));
  return { cards, text: cards.length ? undefined : NONE, quotesLink: budget > 100_000 || !cards.length };
}

const LOCALE: Record<string, string> = { INR: "en-IN", AED: "en-AE", GBP: "en-GB", USD: "en-US" };

export function money(minor: number, currency: string) {
  return new Intl.NumberFormat(LOCALE[currency] ?? "en-IN", { style: "currency", currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);
}

export function niceDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export const unitLabel = { event: "per event", day: "per day", hour: "per hour", person: "per guest" } as const;

/** Styles a vendor can tag a service package with; customers filter by them. Keys are stored, labels shown. */
export const STYLES = { traditional: "Traditional", modern: "Modern", candid: "Candid", cinematic: "Cinematic", minimal: "Minimal", luxury: "Luxury", nature: "Outdoor and nature", colourful: "Fun and colourful" } as const;
export type StyleKey = keyof typeof STYLES;
export const isStyle = (s: string): s is StyleKey => s in STYLES;

/** Plain-words handover line for gear: collect, delivered (fee or free), or either. */
export function handoverText(handover: "pickup" | "delivery" | "both", feeMinor: number, currency: string) {
  const fee = feeMinor > 0 ? `delivery ${money(feeMinor, currency)}` : "free delivery";
  if (handover === "delivery") return `Delivered by the owner (${fee})`;
  if (handover === "both") return `Collect or delivery (${fee})`;
  return "Collect from the owner";
}

// ChargeShield tiers — BACKEND-OWNED single source of truth for pricing.
// The client imports these (never hardcodes prices). Server enforces the
// caps in src/server/tiers.ts. Prices: Free $0 · Pro $39/mo ($390/yr) ·
// Scale $99/mo ($990/yr) — DECISIONS.md §D11.
//
// MONEY UNITS (Design gap #1 resolution): ALL money the API sends the
// client is in CENTS (protected_revenue_cents, dispute amounts, fees).
// Whop's Dispute.amount / Dispute.fee arrive as WHOLE currency units and
// the server multiplies by 100 before returning them. The `price` fields
// below are whole USD per month (billing), NOT cents — they are display
// prices, never amounts.

export type Plan = "free" | "pro" | "scale";

export const TIERS = {
  free: {
    price: 0, // $/mo
    priceYearly: 0, // $/yr
    label: "Free",
    // Waiver gate + access logs for up to 50 active members; 1 sample
    // evidence packet preview (render only, no Whop upload).
    members: 50,
    packetPreviews: 1,
    packets: 0, // full packets + Whop evidence uploads: Pro/Scale only
    alerts: false,
    csv: false,
    customTemplates: false,
    auditTrail: false,
    analytics: false,
  },
  pro: {
    price: 39, // $/mo
    priceYearly: 390, // $/yr
    label: "Pro",
    members: Infinity, // unlimited waivers + access logs
    packetPreviews: Infinity,
    packets: Infinity, // unlimited packets + Whop evidence uploads
    alerts: true, // instant dispute/alert Telegram + Discord alerts
    csv: false,
    customTemplates: false,
    auditTrail: false,
    analytics: false,
  },
  scale: {
    price: 99, // $/mo
    priceYearly: 990, // $/yr
    label: "Scale",
    members: Infinity,
    packetPreviews: Infinity,
    packets: Infinity, // unlimited disputes
    alerts: true,
    csv: true, // dispute analytics + CSV export
    customTemplates: true, // custom waiver templates per product
    auditTrail: true, // multi-admin audit trail
    analytics: true,
  },
} as const;

/** Free: 1 sample packet preview; Pro/Scale: unlimited packets. */
export function canGeneratePacket(plan: Plan, packetsUsed: number): boolean {
  return packetsUsed < TIERS[plan].packetPreviews;
}

/** Full packet + Whop evidence upload (stage/submit) is Pro/Scale only. */
export function canUploadEvidence(plan: Plan): boolean {
  return TIERS[plan].packets === Infinity;
}

/** Instant Discord/Telegram deadline alerts are Pro/Scale only. */
export function alertsAllowed(plan: Plan): boolean {
  return TIERS[plan].alerts === true;
}

/** CSV export + dispute analytics are Scale only. */
export function csvAllowed(plan: Plan): boolean {
  return TIERS[plan].csv === true;
}

/** Waiver gate + access logs cap: Free 50 active members. */
export function canTrackMember(plan: Plan, activeCount: number): boolean {
  return activeCount < TIERS[plan].members;
}

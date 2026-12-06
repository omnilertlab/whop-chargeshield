/**
 * Demo fixtures ONLY — `/demo` never calls `/api/*`.
 *
 * Clearly-labelled sample data for the four demo tabs: waiver signing,
 * an open dispute, an early warning, and a packet preview. Every demo
 * surface renders a "Sample data" badge; nothing here touches production
 * D1 tables. Amounts are cents, matching the live contract.
 */
import type { Dispute, DisputeAlert, PacketResponse, Waiver } from "./api";

const now = Date.now();
const hoursFromNow = (h: number) => new Date(now + h * 60 * 60 * 1000).toISOString();
const daysAgo = (n: number) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_POLICY = {
  version: "v1.2",
  hash: "sha256:9f2c41ab77e0d3b5c8a1f6e2d904b7c5a3d1f8e6b2c409d7a5f1e3c8b6a4d2",
  title: "Refund & Access Policy — Northside Trading (sample)",
  text: [
    "1. Membership grants access to the Northside Trading community, live rooms, and the full course library from the moment payment clears.",
    "2. Because access is delivered instantly and cannot be returned, membership fees are non-refundable once any gated content has been opened.",
    "3. If you believe a charge was made in error, contact support within 7 days at hi@omnilert.tech before opening a dispute with your bank — most billing mistakes are fixed the same day.",
    "4. Chargebacks opened after content has been accessed may be contested with your signed waiver, your access log, and your payment receipt as evidence.",
    "5. Cancelling stops future renewals. It does not refund the current period, and it does not erase the access record for that period.",
  ].join("\n\n"),
};

export const DEMO_WAIVER: Waiver = {
  id: "waiver-demo-1",
  user_id: "user_demo_alex",
  member_display: "Alex M.",
  member_email: "alex@example.com",
  membership_id: "mem_demo_001",
  experience_id: "exp_demo",
  company_id: "biz_demo_northside",
  policy_version: "v1.2",
  policy_hash: DEMO_POLICY.hash,
  status: "signed",
  accepted_at: daysAgo(18),
  created_at: daysAgo(18),
};

export const DEMO_DISPUTE_OPEN: Dispute = {
  id: "dispute_demo_open",
  status: "needs_response",
  amount: 4900,
  currency: "usd",
  fee: 1500,
  reason: "fraudulent",
  reason_code: "10.4",
  evidence_due_at: hoursFromNow(31),
  evidence_editable: true,
  acceptable: true,
  buyer: {
    user_id: "user_demo_jordan",
    member_id: "mem_demo_014",
    name: "Jordan L.",
    username: "jordanl",
    email: "jordan@example.com",
  },
  payment: { id: "pay_demo_014", amount: 4900, card_brand: "visa", card_last4: "4242", processor: "stripe" },
  product_id: "prod_demo_monthly",
  variant_id: null,
  created_at: daysAgo(2),
  updated_at: daysAgo(1),
  account_id: "acct_demo",
};

export const DEMO_DISPUTE_URGENT: Dispute = {
  ...DEMO_DISPUTE_OPEN,
  id: "dispute_demo_urgent",
  status: "warning_needs_response",
  amount: 9900,
  fee: 1500,
  reason: "unrecognized",
  reason_code: "13.1",
  evidence_due_at: hoursFromNow(7),
  buyer: { ...DEMO_DISPUTE_OPEN.buyer, name: "Sam O.", username: "samo", email: "sam@example.com" },
  payment: { id: "pay_demo_027", amount: 9900, card_brand: "mastercard", card_last4: "5555", processor: "stripe" },
  created_at: daysAgo(1),
  updated_at: daysAgo(0),
};

export const DEMO_DISPUTE_WON: Dispute = {
  ...DEMO_DISPUTE_OPEN,
  id: "dispute_demo_won",
  status: "won",
  amount: 4900,
  fee: 0,
  reason: "product_not_received",
  evidence_due_at: null,
  evidence_editable: false,
  buyer: { ...DEMO_DISPUTE_OPEN.buyer, name: "Priya S.", username: "priyas", email: "priya@example.com" },
  created_at: daysAgo(21),
  updated_at: daysAgo(14),
};

export const DEMO_DISPUTE_PREVENTED: Dispute = {
  ...DEMO_DISPUTE_OPEN,
  id: "dispute_demo_prevented",
  status: "prevented",
  amount: 4900,
  fee: 0,
  reason: "fraudulent",
  evidence_due_at: null,
  evidence_editable: false,
  buyer: { ...DEMO_DISPUTE_OPEN.buyer, name: "Dan K.", username: "dank", email: "dan@example.com" },
  created_at: daysAgo(9),
  updated_at: daysAgo(9),
};

export const DEMO_ALERT_EARLY: DisputeAlert = {
  id: "alert_demo_early",
  type: "early_fraud_warning",
  source: "ethoca",
  reason: "fraudulent",
  amount: 4900,
  currency: "usd",
  card_brand: "visa",
  fee: 2900,
  auto_refunded: false,
  payment_id: "pay_demo_031",
  product_id: "prod_demo_monthly",
  reported_at: daysAgo(0),
  transaction_at: daysAgo(0),
  account_id: "acct_demo",
};

export const DEMO_ALERT_RDR: DisputeAlert = {
  id: "alert_demo_rdr",
  type: "dispute_rdr",
  source: "rdr",
  reason: "unrecognized",
  amount: 9900,
  currency: "usd",
  card_brand: "visa",
  fee: 1500,
  auto_refunded: true,
  payment_id: "pay_demo_033",
  product_id: "prod_demo_monthly",
  reported_at: daysAgo(1),
  transaction_at: daysAgo(2),
  account_id: "acct_demo",
};

export const DEMO_WAIVERS: Waiver[] = [
  DEMO_WAIVER,
  {
    ...DEMO_WAIVER,
    id: "waiver-demo-2",
    member_display: "Priya S.",
    member_email: "priya@example.com",
    membership_id: "mem_demo_002",
    accepted_at: daysAgo(12),
    created_at: daysAgo(12),
  },
  {
    ...DEMO_WAIVER,
    id: "waiver-demo-3",
    member_display: "Dan K.",
    member_email: "dan@example.com",
    membership_id: "mem_demo_003",
    accepted_at: daysAgo(6),
    created_at: daysAgo(6),
  },
  {
    ...DEMO_WAIVER,
    id: "waiver-demo-4",
    member_display: "Maya R.",
    member_email: "maya@example.com",
    membership_id: "mem_demo_004",
    status: "pending",
    accepted_at: null,
    created_at: daysAgo(1),
  },
];

/** Demo dashboard numbers — labelled "Sample data" wherever shown. */
export const DEMO_DASHBOARD = {
  company: { id: "biz_demo_northside", title: "Northside Trading" },
  protected_revenue_cents: 184700,
  /** 2 won + 1 prevented of 3 resolved → 0.667. */
  dispute_win_rate: 2 / 3,
  open_disputes: [DEMO_DISPUTE_URGENT, DEMO_DISPUTE_OPEN],
  resolved_disputes: [DEMO_DISPUTE_WON, DEMO_DISPUTE_PREVENTED],
  alerts: [DEMO_ALERT_EARLY, DEMO_ALERT_RDR],
  waivers: DEMO_WAIVERS,
  waivers_total: 4,
  plan: "pro" as const,
};

export const DEMO_PACKET: PacketResponse = {
  dispute: DEMO_DISPUTE_OPEN,
  waiver: DEMO_WAIVER,
  access_events: [
    { id: "evt_demo_1", type: "gate_accept", at: daysAgo(18) },
    { id: "evt_demo_2", type: "content_access", at: daysAgo(18) },
    { id: "evt_demo_3", type: "page_view", at: daysAgo(12) },
    { id: "evt_demo_4", type: "content_access", at: daysAgo(3) },
    { id: "evt_demo_5", type: "page_view", at: daysAgo(2) },
  ],
  billing: {
    payment_id: "pay_demo_014",
    amount_cents: 4900,
    currency: "usd",
    card_brand: "visa",
    card_last4: "4242",
    processor: "stripe",
    paid_at: daysAgo(18),
  },
  terms: { title: "Terms of membership (sample)", text: "Membership renews monthly until cancelled. Access is delivered instantly on payment." },
  policy: DEMO_POLICY,
};

/** In-memory demo waiver state: signing in the demo tab flips the sample
 * waiver to signed for this page load only. */
let demoSignedAt: string | null = null;

export function getDemoSignedAt(): string | null {
  return demoSignedAt;
}

export function signDemoWaiver(): string {
  demoSignedAt = new Date().toISOString();
  return demoSignedAt;
}

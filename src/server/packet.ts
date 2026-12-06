// 1-click bank-ready evidence packet builder.
//
// Packet shape (contract resolution (g), explicit inner shapes):
//   {
//     dispute,          // normalized Dispute (cents)
//     waiver,           // buyer's signed Waiver or null
//     access_events,    // buyer's access events, chronological
//     billing: { amount_cents, paid_at, payment_id, card_brand, card_last4, processor },
//     terms: { policy_version, policy_hash, text, refund_policy_disclosure, cancellation_policy_disclosure },
//     policy: { version, hash, title, text },
//   }
// billing.paid_at is null: Whop's Dispute object carries no payment
// timestamp (only the dispute's created_at), and the packet never invents
// one. ?format=html renders the same packet as a printable HTML document.

import type { AccessEventRow, DisputeRow, WaiverRow } from "./types";
import {
  CANCELLATION_POLICY_DISCLOSURE,
  POLICY_TEXT,
  REFUND_POLICY_DISCLOSURE,
  getPolicy,
} from "./policy";
import { normalizeDispute, type Dispute } from "./disputes";

export interface PacketBilling {
  amount_cents: number;
  paid_at: string | null;
  payment_id: string | null;
  card_brand: string | null;
  card_last4: string | null;
  processor: string | null;
}

export interface PacketTerms {
  policy_version: string;
  policy_hash: string;
  text: string;
  refund_policy_disclosure: string;
  cancellation_policy_disclosure: string;
}

export interface Packet {
  dispute: Dispute;
  waiver: WaiverRow | null;
  access_events: { id: string; type: string; at: string }[];
  billing: PacketBilling;
  terms: PacketTerms;
  policy: { version: string; hash: string; title: string; text: string };
}

function cardFromRaw(rawJson: string | null): { card_brand: string | null; card_last4: string | null; processor: string | null } {
  if (!rawJson) return { card_brand: null, card_last4: null, processor: null };
  try {
    const raw: unknown = JSON.parse(rawJson);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { card_brand: null, card_last4: null, processor: null };
    }
    const payment = (raw as Record<string, unknown>).payment;
    if (!payment || typeof payment !== "object" || Array.isArray(payment)) {
      return { card_brand: null, card_last4: null, processor: null };
    }
    const p = payment as Record<string, unknown>;
    const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
    return {
      card_brand: str(p.card_brand) ?? str(p.brand),
      card_last4: str(p.card_last4) ?? str(p.last4),
      processor: str(p.processor),
    };
  } catch {
    return { card_brand: null, card_last4: null, processor: null };
  }
}

export async function buildPacket(
  disputeRow: DisputeRow,
  waiver: WaiverRow | null,
  accessEvents: AccessEventRow[],
): Promise<Packet> {
  // The stored row is authoritative for money/status (webhook-upserted);
  // the raw JSON supplies buyer/payment detail the row does not keep.
  const rawDispute = disputeRow.raw_json
    ? normalizeDispute(JSON.parse(disputeRow.raw_json) as unknown)
    : null;
  const card = cardFromRaw(disputeRow.raw_json);
  const dispute: Dispute = {
    id: disputeRow.id,
    status: disputeRow.status,
    amount: disputeRow.amount_cents,
    currency: disputeRow.currency,
    fee: disputeRow.fee_cents,
    reason: disputeRow.reason as Dispute["reason"],
    reason_code: disputeRow.reason_code,
    evidence_due_at: disputeRow.evidence_due_at,
    evidence_editable: disputeRow.evidence_editable === 1,
    evidence_locked_reason: disputeRow.evidence_locked_reason,
    evidence_submitted_at: disputeRow.evidence_submitted_at,
    acceptable: disputeRow.acceptable === 1,
    buyer: rawDispute?.buyer ?? {
      user_id: disputeRow.buyer_user_id,
      member_id: null,
      name: disputeRow.buyer_name,
      username: null,
      email: disputeRow.buyer_email,
    },
    payment: {
      id: disputeRow.payment_id,
      amount: rawDispute?.payment?.amount ?? disputeRow.amount_cents,
      card_brand: card.card_brand,
      card_last4: card.card_last4,
      processor: card.processor,
    },
    product_id: disputeRow.product_id,
    variant_id: disputeRow.variant_id,
    created_at: disputeRow.created_at,
    updated_at: disputeRow.updated_at,
    account_id: disputeRow.company_id,
  };

  const policy = await getPolicy();
  const terms: PacketTerms = {
    policy_version: waiver?.policy_version ?? policy.version,
    policy_hash: waiver?.policy_hash ?? policy.hash,
    text: POLICY_TEXT,
    refund_policy_disclosure: REFUND_POLICY_DISCLOSURE,
    cancellation_policy_disclosure: CANCELLATION_POLICY_DISCLOSURE,
  };

  return {
    dispute,
    waiver,
    access_events: accessEvents.map((e) => ({ id: e.id, type: e.type, at: e.at })),
    billing: {
      amount_cents: disputeRow.amount_cents,
      paid_at: null, // Whop's Dispute object carries no payment timestamp.
      payment_id: disputeRow.payment_id,
      card_brand: card.card_brand,
      card_last4: card.card_last4,
      processor: card.processor,
    },
    terms,
    policy: { version: policy.version, hash: policy.hash, title: policy.title, text: policy.text },
  };
}

function esc(value: string | null | undefined): string {
  if (value === null || value === undefined) return "Not recorded";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(cents: number, currency: string): string {
  return `$${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

/** Printable HTML packet — white page, dark ink, print CSS (matches the
 * client's @media print rules: only the bundle prints). */
export function renderPacketHtml(packet: Packet): string {
  const d = packet.dispute;
  const w = packet.waiver;
  const rows = packet.access_events
    .map((e) => `<tr><td>${esc(e.at)}</td><td>${esc(e.type)}</td></tr>`)
    .join("\n");
  const waiverBlock = w
    ? `<p><strong>${esc(w.member_display)}</strong> (${esc(w.member_email)}) signed policy v${esc(w.policy_version)} on ${esc(w.accepted_at ?? w.created_at)}.<br/>Policy hash: <code>${esc(w.policy_hash)}</code> · Membership: ${esc(w.membership_id ?? "Not recorded")}</p>`
    : `<p>No signed waiver on file for this buyer.</p>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>ChargeShield evidence packet: ${esc(d.id)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111; background: #fff; margin: 40px; line-height: 1.5; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  h2 { font-size: 15px; margin: 28px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  p, li { font-size: 13px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
  pre { white-space: pre-wrap; font-size: 12px; background: #f6f6f6; padding: 12px; border: 1px solid #ddd; }
  .meta { color: #555; font-size: 12px; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
<h1>ChargeShield evidence packet</h1>
<p class="meta">Dispute ${esc(d.id)} · generated ${esc(new Date().toISOString())} · ChargeShield by OmniLertLab</p>

<h2>1. Dispute summary</h2>
<p>Status: <strong>${esc(d.status)}</strong> · Amount: <strong>${esc(money(d.amount, d.currency))}</strong> · Fee: ${esc(money(d.fee, d.currency))}<br/>
Reason: ${esc(d.reason ?? "unknown")}${d.reason_code ? ` (${esc(d.reason_code)})` : ""} · Evidence due: ${esc(d.evidence_due_at ?? "No deadline reported")}<br/>
Buyer: ${esc(d.buyer?.name ?? d.buyer?.email ?? "unknown")} · Product: ${esc(d.product_id ?? "Not recorded")} · Filed: ${esc(d.created_at)}</p>

<h2>2. Signed waiver</h2>
${waiverBlock}

<h2>3. Access-activity proof</h2>
${packet.access_events.length > 0 ? `<table><thead><tr><th>When</th><th>Event</th></tr></thead><tbody>${rows}</tbody></table>` : "<p>No access events recorded for this buyer.</p>"}

<h2>4. Billing receipt</h2>
<p>Amount: ${esc(money(packet.billing.amount_cents, d.currency))} · Payment: ${esc(packet.billing.payment_id ?? "Not recorded")}<br/>
Card: ${esc(packet.billing.card_brand ?? "Not recorded")} ${packet.billing.card_last4 ? `•• ${esc(packet.billing.card_last4)}` : ""} · Processor: ${esc(packet.billing.processor ?? "Not recorded")} · Paid at: ${esc(packet.billing.paid_at ?? "not reported by Whop")}</p>

<h2>5. Terms &amp; policy (v${esc(packet.terms.policy_version)})</h2>
<p>Policy hash: <code>${esc(packet.terms.policy_hash)}</code></p>
<p><strong>Refund policy:</strong> ${esc(packet.terms.refund_policy_disclosure)}</p>
<p><strong>Cancellation policy:</strong> ${esc(packet.terms.cancellation_policy_disclosure)}</p>
<pre>${esc(packet.terms.text)}</pre>
</body>
</html>`;
}

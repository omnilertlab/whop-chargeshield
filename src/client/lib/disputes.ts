/**
 * Plain-language maps for Whop dispute data. No invented copy — labels
 * describe what Whop reports; the 12-value reason enum and 9-value
 * status enum are the contract values, verbatim.
 */

/** Whop dispute status — 9 values (contract). */
export type DisputeStatus =
  | "needs_response"
  | "warning_needs_response"
  | "under_review"
  | "warning_under_review"
  | "generating_response"
  | "won"
  | "lost"
  | "prevented"
  | "warning_closed";

/** Whop dispute reason — 12 values (contract). */
export type DisputeReason =
  | "fraudulent"
  | "unrecognized"
  | "duplicate"
  | "subscription_canceled"
  | "product_unacceptable"
  | "product_not_received"
  | "credit_not_processed"
  | "general"
  | "incorrect_account_details"
  | "insufficient_funds"
  | "bank_cannot_process"
  | "debit_not_authorized";

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  needs_response: "Needs response",
  warning_needs_response: "Warning — needs response",
  under_review: "Under review",
  warning_under_review: "Warning — under review",
  generating_response: "Generating response",
  won: "Won",
  lost: "Lost",
  prevented: "Prevented",
  warning_closed: "Warning closed",
};

/** Terminal (resolved) statuses — the win-rate denominator. */
export const RESOLVED_STATUSES: DisputeStatus[] = ["won", "lost", "prevented"];

/** Statuses that still need the seller to act before the deadline. */
export const ACTION_STATUSES: DisputeStatus[] = [
  "needs_response",
  "warning_needs_response",
  "generating_response",
];

export type StatusTone = "emerald" | "amber" | "rose" | "default";

/** Semantic colour discipline: emerald = won/prevented only; amber =
 * warnings + countdown urgency; rose = open disputes, fees, lost. */
export const DISPUTE_STATUS_TONES: Record<DisputeStatus, StatusTone> = {
  needs_response: "rose",
  warning_needs_response: "amber",
  under_review: "default",
  warning_under_review: "amber",
  generating_response: "amber",
  won: "emerald",
  lost: "rose",
  prevented: "emerald",
  warning_closed: "emerald",
};

export function disputeStatusLabel(status: string): string {
  return (DISPUTE_STATUS_LABELS as Record<string, string>)[status] ?? status.replaceAll("_", " ");
}

export function disputeStatusTone(status: string): StatusTone {
  return (DISPUTE_STATUS_TONES as Record<string, StatusTone>)[status] ?? "default";
}

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  fraudulent: "Fraudulent",
  unrecognized: "Unrecognized",
  duplicate: "Duplicate",
  subscription_canceled: "Subscription canceled",
  product_unacceptable: "Product unacceptable",
  product_not_received: "Product not received",
  credit_not_processed: "Credit not processed",
  general: "General",
  incorrect_account_details: "Incorrect account details",
  insufficient_funds: "Insufficient funds",
  bank_cannot_process: "Bank cannot process",
  debit_not_authorized: "Debit not authorized",
};

export function disputeReasonLabel(reason: string | null | undefined): string {
  if (!reason) return "Not specified";
  return (DISPUTE_REASON_LABELS as Record<string, string>)[reason] ?? reason.replaceAll("_", " ");
}

/** Early-warning / alert types (contract). */
export type DisputeAlertType = "early_fraud_warning" | "dispute" | "dispute_rdr" | "fraud";
export type DisputeAlertSource = "ethoca" | "cdrn" | "rdr";

export const ALERT_TYPE_LABELS: Record<DisputeAlertType, string> = {
  early_fraud_warning: "Early fraud warning",
  dispute: "Dispute",
  dispute_rdr: "Rapid Dispute Resolution",
  fraud: "Fraud alert",
};

export const ALERT_SOURCE_LABELS: Record<DisputeAlertSource, string> = {
  ethoca: "Ethoca",
  cdrn: "CDRN",
  rdr: "RDR",
};

export function alertTypeLabel(type: string): string {
  return (ALERT_TYPE_LABELS as Record<string, string>)[type] ?? type.replaceAll("_", " ");
}

export function alertSourceLabel(source: string | null | undefined): string {
  if (!source) return "Unknown source";
  return (ALERT_SOURCE_LABELS as Record<string, string>)[source] ?? source;
}

/** Access-event types (contract gap #7). */
export type AccessEventType = "gate_view" | "gate_accept" | "page_view" | "content_access";

export const ACCESS_EVENT_LABELS: Record<AccessEventType, string> = {
  gate_view: "Waiver gate viewed",
  gate_accept: "Waiver signed",
  page_view: "Experience page viewed",
  content_access: "Gated content opened",
};

export function accessEventLabel(type: string): string {
  return (ACCESS_EVENT_LABELS as Record<string, string>)[type] ?? type.replaceAll("_", " ");
}

import { FileText } from "lucide-react";
import { formatDate, formatMoney, getCardLabel, type Dispute } from "../lib/api";
import { disputeReasonLabel, disputeStatusLabel, disputeStatusTone } from "../lib/disputes";
import { navigate } from "../App";
import Countdown from "./Countdown";

const TONE_BADGE: Record<string, string> = {
  emerald: "border-emerald/30 bg-emerald/10 text-emerald",
  amber: "border-amber/30 bg-amber/10 text-amber",
  rose: "border-rose/30 bg-rose/10 text-rose",
  default: "border-hairline bg-surface2 text-muted",
};

/** One dispute row for the dashboard list. Amount + fee in cents. */
export default function DisputeRow({
  dispute,
  companyId,
}: {
  dispute: Dispute;
  companyId: string;
}) {
  const tone = disputeStatusTone(dispute.status);
  const buyer = dispute.buyer?.name ?? dispute.buyer?.username ?? dispute.buyer?.email ?? "Unknown member";
  const card = getCardLabel(dispute.payment);
  return (
    <button
      type="button"
      onClick={() => navigate(`/dashboard/${companyId}/disputes/${dispute.id}`)}
      className="flex w-full flex-col gap-2 rounded-xl border border-hairline bg-surface p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong sm:flex-row sm:items-center sm:gap-4"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface2 text-muted">
        <FileText size={16} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-semibold text-ink">{buyer}</span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONE_BADGE[tone]}`}>
            {disputeStatusLabel(dispute.status)}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {disputeReasonLabel(dispute.reason)}
          {dispute.reason_code ? ` · code ${dispute.reason_code}` : ""}
          {card ? ` · ${card}` : ""} · {formatDate(dispute.created_at)}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-4">
        <span className="text-right">
          <span className="tnum block text-sm font-semibold text-ink">
            {formatMoney(dispute.amount, dispute.currency)}
          </span>
          <span className="tnum block text-xs text-rose">+{formatMoney(dispute.fee, dispute.currency)} fee</span>
        </span>
        <Countdown dueAt={dispute.evidence_due_at} compact />
      </span>
    </button>
  );
}

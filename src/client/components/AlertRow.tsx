import { BellRing } from "lucide-react";
import { formatDateTime, formatMoney, type DisputeAlert } from "../lib/api";
import { alertSourceLabel, alertTypeLabel, disputeReasonLabel } from "../lib/disputes";

/** One early-warning / alert row. Amber = early warnings + urgency;
 * rose = a dispute or fraud alert that already carries a fee. */
export default function AlertRow({ alert }: { alert: DisputeAlert }) {
  const isWarning = alert.type === "early_fraud_warning";
  const tone = isWarning ? "amber" : "rose";
  return (
    <div className="flex items-start gap-3 rounded-xl border border-hairline bg-surface p-4">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          tone === "amber" ? "bg-amber/10 text-amber" : "bg-rose/10 text-rose"
        }`}
      >
        <BellRing size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink">{alertTypeLabel(alert.type)}</span>
          <span className="rounded-full border border-hairline bg-surface2 px-2 py-0.5 text-[11px] font-medium text-muted">
            {alertSourceLabel(alert.source)}
          </span>
          {alert.auto_refunded ? (
            <span className="rounded-full border border-emerald/30 bg-emerald/10 px-2 py-0.5 text-[11px] font-medium text-emerald">
              Auto-refunded
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {alert.reason ? `${disputeReasonLabel(alert.reason)} · ` : ""}
          {alert.card_brand ? `${alert.card_brand} · ` : ""}
          Reported {formatDateTime(alert.reported_at)}
          {alert.transaction_at ? ` · transaction ${formatDateTime(alert.transaction_at)}` : ""}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <span className="tnum block text-sm font-semibold text-ink">
          {formatMoney(alert.amount, alert.currency)}
        </span>
        {alert.fee ? (
          <span className="tnum block text-xs text-rose">+{formatMoney(alert.fee, alert.currency)} fee</span>
        ) : (
          <span className="block text-xs text-muted">No fee yet</span>
        )}
      </div>
    </div>
  );
}

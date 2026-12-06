import { formatDateTime, formatMoney, getCardLabel, shortHash, type PacketResponse } from "../lib/api";
import { accessEventLabel } from "../lib/disputes";

/**
 * Printable evidence bundle: the packet the seller submits to Whop.
 * Sections: dispute summary, signed waiver, access-activity log, billing
 * receipt, terms + policy. Print rules live in styles.css (@media print):
 * the app chrome hides, only this bundle prints.
 */
export default function EvidencePacket({ packet }: { packet: PacketResponse }) {
  const { dispute, waiver, access_events, billing, terms, policy } = packet;
  const card = getCardLabel(
    billing && typeof billing === "object"
      ? {
          card_brand: typeof billing.card_brand === "string" ? billing.card_brand : null,
          card_last4: typeof billing.card_last4 === "string" ? billing.card_last4 : null,
        }
      : null,
  );
  const billingAmount =
    typeof billing.amount_cents === "number" ? formatMoney(billing.amount_cents, dispute.currency) : "n/a";
  const billingPaidAt = typeof billing.paid_at === "string" ? formatDateTime(billing.paid_at) : "n/a";
  const billingPaymentId = typeof billing.payment_id === "string" ? billing.payment_id : dispute.payment?.id ?? "n/a";
  const billingProcessor = typeof billing.processor === "string" ? billing.processor : dispute.payment?.processor ?? "n/a";

  return (
    <article className="print-page edge-highlight rounded-xl border border-hairline bg-surface p-5 sm:p-6">
      <header className="print-section border-b border-hairline pb-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">ChargeShield evidence packet</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">
          Dispute {dispute.id}: {formatMoney(dispute.amount, dispute.currency)}
        </h2>
        <p className="tnum mt-1 text-sm text-muted">
          Opened {formatDateTime(dispute.created_at)}
          {dispute.evidence_due_at ? ` · evidence due ${formatDateTime(dispute.evidence_due_at)}` : " · no deadline reported"}
        </p>
      </header>

      <section className="print-section mt-5">
        <h3 className="text-sm font-semibold text-ink">1 · Dispute summary</h3>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          <PacketField label="Status" value={dispute.status.replaceAll("_", " ")} />
          <PacketField label="Reason" value={dispute.reason.replaceAll("_", " ")} />
          <PacketField label="Reason code" value={dispute.reason_code ?? "n/a"} />
          <PacketField label="Amount" value={formatMoney(dispute.amount, dispute.currency)} />
          <PacketField label="Fee" value={formatMoney(dispute.fee, dispute.currency)} />
          <PacketField label="Buyer" value={dispute.buyer?.name ?? dispute.buyer?.email ?? "n/a"} />
          <PacketField label="Card" value={card ?? "n/a"} />
          <PacketField label="Product" value={dispute.product_id ?? "n/a"} />
        </dl>
      </section>

      <section className="print-section mt-6 border-t border-hairline pt-5">
        <h3 className="text-sm font-semibold text-ink">2 · Signed waiver</h3>
        {waiver ? (
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            <PacketField label="Member" value={`${waiver.member_display} (${waiver.member_email})`} />
            <PacketField label="Status" value={waiver.status} />
            <PacketField label="Signed at" value={formatDateTime(waiver.accepted_at)} />
            <PacketField label="Policy version" value={waiver.policy_version} />
            <PacketField label="Policy hash" value={shortHash(waiver.policy_hash)} />
            <PacketField label="Membership" value={waiver.membership_id} />
          </dl>
        ) : (
          <p className="mt-2 text-sm text-muted">
            No signed waiver on file for this member. The access log below is the remaining proof.
          </p>
        )}
      </section>

      <section className="print-section mt-6 border-t border-hairline pt-5">
        <h3 className="text-sm font-semibold text-ink">3 · Access-activity log</h3>
        {access_events.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No access events recorded for this member.</p>
        ) : (
          <ol className="mt-2 space-y-1.5">
            {access_events.map((e) => (
              <li key={e.id} className="tnum flex items-center justify-between gap-3 text-sm">
                <span className="text-ink">{accessEventLabel(e.type)}</span>
                <span className="text-muted">{formatDateTime(e.at)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          These events prove the member saw the waiver gate, signed it, and opened gated content, the core of
          a “product received / service used” response.
        </p>
      </section>

      <section className="print-section mt-6 border-t border-hairline pt-5">
        <h3 className="text-sm font-semibold text-ink">4 · Billing receipt</h3>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          <PacketField label="Payment" value={billingPaymentId} />
          <PacketField label="Amount" value={billingAmount} />
          <PacketField label="Paid at" value={billingPaidAt} />
          <PacketField label="Card" value={card ?? "n/a"} />
          <PacketField label="Processor" value={billingProcessor} />
        </dl>
      </section>

      <section className="print-section print-page-break mt-6 border-t border-hairline pt-5">
        <h3 className="text-sm font-semibold text-ink">5 · Terms &amp; policy in force</h3>
        <p className="tnum mt-2 text-sm text-muted">
          Policy {policy.version ?? "n/a"} · hash {shortHash(policy.hash)}
        </p>
        {terms.title ? <p className="mt-3 text-sm font-medium text-ink">{terms.title}</p> : null}
        {terms.text ? (
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">{terms.text}</p>
        ) : null}
        {policy.title ? <p className="mt-4 text-sm font-medium text-ink">{policy.title}</p> : null}
        {policy.text ? (
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">{policy.text}</p>
        ) : null}
      </section>

      <footer className="mt-6 border-t border-hairline pt-4 text-xs leading-relaxed text-muted">
        Packet assembled by ChargeShield for the seller of record. Waiver hash and access timestamps are the
        seller&apos;s evidence; ChargeShield does not guarantee a dispute outcome.
      </footer>
    </article>
  );
}

function PacketField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="tnum mt-0.5 truncate text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}

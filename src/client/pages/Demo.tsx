import { useState } from "react";
import { BellRing, Check, FileText, PenLine, ShieldCheck } from "lucide-react";
import TopNav from "../components/TopNav";
import BentoCard from "../components/BentoCard";
import DisputeRow from "../components/DisputeRow";
import AlertRow from "../components/AlertRow";
import EvidencePacket from "../components/EvidencePacket";
import DisputeWinRateGauge from "../components/DisputeWinRateGauge";
import EmptyState from "../components/EmptyState";
import Countdown from "../components/Countdown";
import { formatDateTime, formatMoney, shortHash } from "../lib/api";
import {
  DEMO_ALERT_EARLY,
  DEMO_ALERT_RDR,
  DEMO_DASHBOARD,
  DEMO_DISPUTE_OPEN,
  DEMO_DISPUTE_URGENT,
  DEMO_PACKET,
  DEMO_POLICY,
  getDemoSignedAt,
  signDemoWaiver,
} from "../lib/demo";
import { disputeReasonLabel } from "../lib/disputes";

type Tab = "waiver" | "dispute" | "warning" | "packet";

const TABS: { id: Tab; label: string }[] = [
  { id: "waiver", label: "Waiver signing" },
  { id: "dispute", label: "Open dispute" },
  { id: "warning", label: "Early warning" },
  { id: "packet", label: "Packet preview" },
];

function SampleBadge() {
  return (
    <span className="rounded-full border border-hairline bg-surface2 px-2 py-0.5 text-[11px] font-medium text-muted">
      Sample data
    </span>
  );
}

export default function Demo() {
  const [tab, setTab] = useState<Tab>("waiver");
  const [signedAt, setSignedAt] = useState<string | null>(() => getDemoSignedAt());
  const [accepted, setAccepted] = useState(false);

  function sign() {
    const at = signDemoWaiver();
    setSignedAt(at);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <TopNav current="/demo" />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="animate-fade-up flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Live demo</h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              Four views of the same story: a member signs, a dispute lands, a warning arrives early, and the
              packet is already built. Nothing here touches real data or the API.
            </p>
          </div>
          <SampleBadge />
        </div>

        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Demo views">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === t.id
                  ? "border-emerald/40 bg-emerald/10 text-emerald"
                  : "border-hairline text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6 animate-fade-up">
          {tab === "waiver" ? (
            <div className="grid gap-4 lg:grid-cols-5">
              <BentoCard className="lg:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{DEMO_POLICY.title}</h2>
                  <SampleBadge />
                </div>
                <p className="tnum mt-1 text-xs text-muted">
                  Policy {DEMO_POLICY.version} · hash {shortHash(DEMO_POLICY.hash)}
                </p>
                <div className="mt-4 max-h-72 overflow-y-auto rounded-lg border border-hairline bg-canvas p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{DEMO_POLICY.text}</p>
                </div>
                {signedAt ? (
                  <div className="mt-4 rounded-lg border border-emerald/30 bg-emerald/10 p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald">
                      <Check size={15} aria-hidden="true" /> Waiver signed
                    </p>
                    <p className="tnum mt-1 text-sm text-muted">
                      Signed {formatDateTime(signedAt)} · policy {DEMO_POLICY.version} · hash{" "}
                      {shortHash(DEMO_POLICY.hash)}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      Your access is logged as proof — every page you open from here is recorded against this
                      signature.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4">
                    <label className="flex items-start gap-2 text-sm text-muted">
                      <input
                        type="checkbox"
                        checked={accepted}
                        onChange={(e) => setAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-emerald"
                      />
                      I have read the refund &amp; access policy above and I accept it.
                    </label>
                    <button
                      type="button"
                      onClick={sign}
                      disabled={!accepted}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-emerald px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      <PenLine size={15} aria-hidden="true" />
                      Sign &amp; enter
                    </button>
                    <p className="mt-2 text-xs text-muted">
                      Demo only — this signature is stored in memory for this page load and nowhere else.
                    </p>
                  </div>
                )}
              </BentoCard>
              <BentoCard className="lg:col-span-2">
                <h2 className="flex items-center gap-1.5 text-lg font-semibold">
                  <ShieldCheck size={16} className="text-emerald" aria-hidden="true" />
                  What the seller sees
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  The moment you sign, the waiver log gains a row: your name, the policy version and hash, and
                  the exact timestamp. That row is the first page of every future evidence packet.
                </p>
                <div className="mt-4 space-y-2">
                  <div className="rounded-lg border border-hairline bg-canvas p-3 text-sm">
                    <p className="font-semibold">Alex M. · alex@example.com</p>
                    <p className="tnum mt-0.5 text-xs text-muted">
                      Policy {DEMO_POLICY.version} · {shortHash(DEMO_POLICY.hash)} ·{" "}
                      {signedAt ? `signed ${formatDateTime(signedAt)}` : "not signed yet in this demo"}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    Protected revenue in this sample hub:{" "}
                    <span className="tnum font-semibold text-emerald">
                      {formatMoney(DEMO_DASHBOARD.protected_revenue_cents)}
                    </span>{" "}
                    covered by signed waivers.
                  </p>
                </div>
              </BentoCard>
            </div>
          ) : null}

          {tab === "dispute" ? (
            <div className="grid gap-4 lg:grid-cols-5">
              <div className="space-y-4 lg:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">Open disputes</h2>
                  <SampleBadge />
                </div>
                <DisputeRow dispute={DEMO_DISPUTE_URGENT} companyId={DEMO_DASHBOARD.company.id} />
                <DisputeRow dispute={DEMO_DISPUTE_OPEN} companyId={DEMO_DASHBOARD.company.id} />
                <p className="text-xs leading-relaxed text-muted">
                  In the live app each row opens that dispute&apos;s packet page. The packet tab below shows
                  what opens for the first dispute.
                </p>
              </div>
              <div className="lg:col-span-2">
                <DisputeWinRateGauge
                  winRate={DEMO_DASHBOARD.dispute_win_rate}
                  won={2}
                  lost={1}
                  prevented={1}
                />
                <div className="mt-4 rounded-xl border border-hairline bg-surface p-4">
                  <p className="text-sm font-semibold text-ink">The urgent one</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {DEMO_DISPUTE_URGENT.buyer?.name} · {disputeReasonLabel(DEMO_DISPUTE_URGENT.reason)} ·{" "}
                    {formatMoney(DEMO_DISPUTE_URGENT.amount)} + {formatMoney(DEMO_DISPUTE_URGENT.fee)} fee.
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted">Evidence due in</span>
                    <Countdown dueAt={DEMO_DISPUTE_URGENT.evidence_due_at} />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "warning" ? (
            <div className="grid gap-4 lg:grid-cols-5">
              <div className="space-y-3 lg:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">Early warnings</h2>
                  <SampleBadge />
                </div>
                <AlertRow alert={DEMO_ALERT_EARLY} />
                <AlertRow alert={DEMO_ALERT_RDR} />
              </div>
              <BentoCard className="lg:col-span-2">
                <h2 className="flex items-center gap-1.5 text-lg font-semibold">
                  <BellRing size={16} className="text-amber" aria-hidden="true" />
                  Why early matters
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  An early fraud warning costs a $29/early-alert fee if it is not resolved in time — and it is
                  the warning shot before a full dispute and its $15 fee. ChargeShield pushes these to Discord
                  and Telegram the moment Whop reports them, with the deadline attached.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  The RDR alert above was auto-refunded: the dispute never happened, and the packet was never
                  needed. That is a prevented dispute — the best outcome in the win-rate gauge.
                </p>
              </BentoCard>
            </div>
          ) : null}

          {tab === "packet" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Evidence packet preview</h2>
                <SampleBadge />
              </div>
              <p className="max-w-3xl text-sm leading-relaxed text-muted">
                This is the packet ChargeShield assembles for the open dispute: the signed waiver, the
                access-activity log, and the billing receipt, ready to review and submit to Whop. In the live
                app the seller can stage extra evidence and print this page.
              </p>
              <EvidencePacket packet={DEMO_PACKET} />
            </div>
          ) : null}
        </div>

        <div className="mt-10">
          <EmptyState
            title="This is sample data"
            body="Every number on this page is a labelled demo fixture. Connect ChargeShield to your Whop hub and the same screens show your real waivers, disputes, and protected revenue — or the honest empty state when there is nothing yet."
            icon={<FileText size={18} aria-hidden="true" />}
          />
        </div>
      </main>
    </div>
  );
}

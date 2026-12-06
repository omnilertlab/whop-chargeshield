import { useEffect, useState } from "react";
import { Check, FileText, Printer, Send } from "lucide-react";
import TopNav from "../components/TopNav";
import EvidencePacket from "../components/EvidencePacket";
import Countdown from "../components/Countdown";
import UpgradeModal from "../components/UpgradeModal";
import { PageSkeleton } from "../components/Skeleton";
import { navigate } from "../App";
import {
  ApiError,
  api,
  formatDateTime,
  formatMoney,
  getCardLabel,
  type Dispute,
  type DisputeEvidence,
  type PacketResponse,
} from "../lib/api";
import { canUploadEvidence, type Plan } from "../../shared/tiers";
import { disputeReasonLabel, disputeStatusLabel, disputeStatusTone } from "../lib/disputes";

/**
 * Printable evidence packet view for one dispute.
 * Loads the packet JSON + the dispute detail, renders the bundle, and
 * offers stage / submit / accept with explicit confirm states.
 * Stage + submit + accept are Pro/Scale (canUploadEvidence); Free sees
 * the upgrade path instead of a dead button. Print uses window.print()
 * with the @media print rules in styles.css.
 */
type StageState = "idle" | "confirm-submit" | "submitting" | "submitted" | "confirm-accept" | "accepting" | "accepted" | "error";

const EVIDENCE_FIELDS: { key: keyof DisputeEvidence; label: string; hint: string; multiline?: boolean }[] = [
  { key: "customer_name", label: "Customer name", hint: "As it appears on the membership." },
  { key: "customer_email_address", label: "Customer email", hint: "The email on the payment." },
  { key: "product_description", label: "Product description", hint: "What the member bought access to." },
  { key: "service_date", label: "Service date", hint: "When access started (YYYY-MM-DD)." },
  { key: "billing_address", label: "Billing address", hint: "As shown on the payment receipt." },
  { key: "cancellation_policy_disclosure", label: "Cancellation policy disclosure", hint: "Where the member saw the cancellation terms." },
  { key: "refund_policy_disclosure", label: "Refund policy disclosure", hint: "Where the member saw the refund terms." },
  { key: "refund_refusal_explanation", label: "Refund refusal explanation", hint: "Why a refund was not given, if one was requested.", multiline: true },
  { key: "access_activity_log", label: "Access activity log", hint: "Paste the member's access events, one per line.", multiline: true },
  { key: "notes", label: "Notes for the reviewer", hint: "Anything else Whop should know.", multiline: true },
];

export default function DisputePacket({ companyId, disputeId }: { companyId: string; disputeId: string }) {
  const [packet, setPacket] = useState<PacketResponse | null>(null);
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [plan, setPlan] = useState<Plan>("free");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<Partial<DisputeEvidence>>({});
  const [stageState, setStageState] = useState<StageState>("idle");
  const [stageError, setStageError] = useState<string | null>(null);
  const [stageSaved, setStageSaved] = useState(false);
  const [upgrade, setUpgrade] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.getPacket(companyId, disputeId),
      api.getDispute(companyId, disputeId),
      api.getDashboard(companyId),
    ])
      .then(([pkt, detail, dash]) => {
        if (cancelled) return;
        setPacket(pkt);
        setDispute(detail.dispute);
        setEvidence(detail.evidence ?? {});
        setPlan(dash.plan);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : "Could not load the evidence packet. Try again.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, disputeId]);

  const uploadAllowed = canUploadEvidence(plan);

  function requireUpload(): boolean {
    if (!uploadAllowed) {
      setUpgrade(true);
      return false;
    }
    return true;
  }

  async function stage() {
    if (!requireUpload() || !dispute) return;
    setStageState("idle");
    setStageError(null);
    setStageSaved(false);
    try {
      const res = await api.stageEvidence(companyId, disputeId, evidence);
      setDispute(res.dispute);
      setStageSaved(true);
    } catch (e) {
      setStageError(e instanceof ApiError ? e.message : "Could not stage evidence. Try again.");
      setStageState("error");
    }
  }

  async function submit() {
    if (!dispute) return;
    setStageState("submitting");
    setStageError(null);
    try {
      const res = await api.submitDispute(companyId, disputeId);
      setDispute(res.dispute);
      setStageState("submitted");
    } catch (e) {
      setStageError(e instanceof ApiError ? e.message : "Submit failed. Try again.");
      setStageState("error");
    }
  }

  async function accept() {
    if (!dispute) return;
    setStageState("accepting");
    setStageError(null);
    try {
      const res = await api.acceptDispute(companyId, disputeId);
      setDispute(res.dispute);
      setStageState("accepted");
    } catch (e) {
      setStageError(e instanceof ApiError ? e.message : "Accept failed. Try again.");
      setStageState("error");
    }
  }

  const tone = dispute ? disputeStatusTone(dispute.status) : "default";
  const toneBadge =
    tone === "emerald"
      ? "border-emerald/30 bg-emerald/10 text-emerald"
      : tone === "amber"
        ? "border-amber/30 bg-amber/10 text-amber"
        : tone === "rose"
          ? "border-rose/30 bg-rose/10 text-rose"
          : "border-hairline bg-surface2 text-muted";

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <TopNav current="/" />
      <main className="mx-auto max-w-4xl px-4 py-8">
        {loading ? (
          <PageSkeleton lines={4} />
        ) : error || !packet || !dispute ? (
          <div className="animate-fade-up rounded-xl border border-rose/30 bg-rose/10 p-5">
            <p className="font-semibold text-rose">Could not load the evidence packet</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{error ?? "Unknown error."}</p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => navigate(`/dashboard/${companyId}`)}
                className="rounded-md border border-hairline px-3 py-2 text-sm text-muted hover:text-ink"
              >
                Back to dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-fade-up space-y-5">
            <header className="no-print">
              <button
                type="button"
                onClick={() => navigate(`/dashboard/${companyId}`)}
                className="text-sm text-muted underline underline-offset-2 hover:text-ink"
              >
                ← Back to dashboard
              </button>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Dispute {formatMoney(dispute.amount, dispute.currency)}
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    {dispute.buyer?.name ?? dispute.buyer?.email ?? "Member"} ·{" "}
                    {disputeReasonLabel(dispute.reason)}
                    {dispute.reason_code ? ` · code ${dispute.reason_code}` : ""}
                    {getCardLabel(dispute.payment) ? ` · ${getCardLabel(dispute.payment)}` : ""}
                  </p>
                  <p className="tnum mt-1 text-sm text-muted">
                    Opened {formatDateTime(dispute.created_at)}
                    {dispute.evidence_editable === false ? " · evidence no longer editable" : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${toneBadge}`}>
                    {disputeStatusLabel(dispute.status)}
                  </span>
                  <Countdown dueAt={dispute.evidence_due_at} />
                </div>
              </div>
            </header>

            {/* ---- Stage extra evidence ---------------------------------- */}
            <section className="no-print edge-highlight rounded-xl border border-hairline bg-surface p-5" aria-label="Stage evidence">
              <h2 className="flex items-center gap-1.5 text-base font-semibold">
                <FileText size={15} aria-hidden="true" />
                Stage extra evidence
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Add anything the packet does not already prove — a support thread, a delivery record, the
                member&apos;s own words. Staging saves it to the dispute; submit sends the whole packet to
                Whop. {uploadAllowed ? "" : "Full packets and Whop evidence uploads are Pro — the Free plan previews the packet only."}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {EVIDENCE_FIELDS.map((f) => (
                  <div key={f.key} className={f.multiline ? "sm:col-span-2" : undefined}>
                    <label htmlFor={`ev-${f.key}`} className="text-sm font-medium text-ink">
                      {f.label}
                    </label>
                    {f.multiline ? (
                      <textarea
                        id={`ev-${f.key}`}
                        value={(evidence[f.key] as string | null | undefined) ?? ""}
                        onChange={(e) => setEvidence((ev) => ({ ...ev, [f.key]: e.target.value }))}
                        placeholder={f.hint}
                        rows={3}
                        disabled={!uploadAllowed}
                        className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-emerald focus:outline-none disabled:opacity-60"
                      />
                    ) : (
                      <input
                        id={`ev-${f.key}`}
                        type="text"
                        value={(evidence[f.key] as string | null | undefined) ?? ""}
                        onChange={(e) => setEvidence((ev) => ({ ...ev, [f.key]: e.target.value }))}
                        placeholder={f.hint}
                        disabled={!uploadAllowed}
                        className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-emerald focus:outline-none disabled:opacity-60"
                      />
                    )}
                  </div>
                ))}
              </div>
              {stageSaved ? (
                <p className="mt-4 flex items-center gap-1.5 rounded-md border border-emerald/30 bg-emerald/10 p-3 text-sm text-emerald">
                  <Check size={14} aria-hidden="true" /> Evidence staged — saved to this dispute.
                </p>
              ) : null}
              {stageError ? (
                <p className="mt-4 rounded-md border border-rose/30 bg-rose/10 p-3 text-sm text-rose">{stageError}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void stage()}
                  disabled={!uploadAllowed}
                  className="rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface2 disabled:opacity-60"
                >
                  Stage evidence
                </button>
                {stageState === "confirm-submit" || stageState === "submitting" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void submit()}
                      disabled={stageState === "submitting"}
                      className="rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-60"
                    >
                      {stageState === "submitting" ? "Submitting…" : "Yes, submit to Whop"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageState("idle")}
                      className="rounded-md border border-hairline px-3 py-2 text-sm text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </>
                ) : stageState === "submitted" ? (
                  <p className="flex items-center gap-1.5 rounded-md border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-emerald">
                    <Check size={14} aria-hidden="true" /> Submitted to Whop.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!requireUpload()) return;
                      setStageState("confirm-submit");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90"
                  >
                    <Send size={14} aria-hidden="true" />
                    Submit packet to Whop
                  </button>
                )}
                {stageState === "confirm-accept" || stageState === "accepting" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void accept()}
                      disabled={stageState === "accepting"}
                      className="rounded-md bg-rose px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      {stageState === "accepting" ? "Accepting…" : "Yes, accept the dispute"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageState("idle")}
                      className="rounded-md border border-hairline px-3 py-2 text-sm text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </>
                ) : stageState === "accepted" ? (
                  <p className="flex items-center gap-1.5 rounded-md border border-rose/30 bg-rose/10 px-3 py-2 text-sm text-rose">
                    Dispute accepted — the amount and $15 fee are lost.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!requireUpload()) return;
                      setStageState("confirm-accept");
                    }}
                    className="rounded-md border border-rose/30 px-3 py-2 text-sm font-medium text-rose transition-colors hover:bg-rose/10"
                  >
                    Accept dispute
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface2"
                >
                  <Printer size={14} aria-hidden="true" />
                  Print packet
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Accepting concedes the dispute — the amount plus the $15 fee are lost. Only accept when the
                evidence cannot win it. Submitting sends the staged evidence to Whop for review.
              </p>
            </section>

            <EvidencePacket packet={packet} />
          </div>
        )}
      </main>

      <UpgradeModal
        open={upgrade}
        onClose={() => setUpgrade(false)}
        currentPlan={plan}
        requiredPlan="pro"
        reason="Full evidence packets and Whop evidence uploads are a Pro feature — the Free plan previews one sample packet. Upgrade to stage and submit this dispute's evidence."
        companyId={companyId}
      />
    </div>
  );
}

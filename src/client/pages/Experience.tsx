import { useEffect, useRef, useState } from "react";
import { Check, FileText, PenLine, ShieldCheck } from "lucide-react";
import TopNav from "../components/TopNav";
import BentoCard from "../components/BentoCard";
import { PageSkeleton } from "../components/Skeleton";
import { ApiError, api, formatDateTime, shortHash, type ExperienceResponse } from "../lib/api";
import { accessEventLabel } from "../lib/disputes";

/**
 * Member waiver gate — the Experience view inside a Whop hub.
 *
 * Flow: GET /api/experience/:id → gate_view + page_view on load → member
 * reads the policy → single accept action → POST waiver → gate_accept.
 * Day-0 safe: an unmapped experience_id renders fully (no error, no
 * setup card) — the server returns day0 with the default policy.
 * is_admin is informational only and never gates this UI (contract gap #8).
 */
export default function Experience({ experienceId }: { experienceId: string }) {
  const [data, setData] = useState<ExperienceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const loggedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getExperience(experienceId)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : "Could not load this experience. Try again.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [experienceId]);

  // Access logging — fire-and-forget: a logging failure must never block
  // the member. gate_view on render, page_view on each page load.
  useEffect(() => {
    if (!data || loggedRef.current) return;
    loggedRef.current = true;
    void api.postAccess(experienceId, "gate_view").catch(() => undefined);
    void api.postAccess(experienceId, "page_view").catch(() => undefined);
  }, [data, experienceId]);

  async function sign() {
    if (!data) return;
    setSigning(true);
    setSignError(null);
    try {
      const res = await api.postWaiver(experienceId, data.policy.version);
      // gate_accept right after a successful waiver POST (contract gap #7).
      void api.postAccess(experienceId, "gate_accept").catch(() => undefined);
      setData((d) =>
        d
          ? {
              ...d,
              waiver: res.waiver ?? {
                status: "signed",
                accepted_at: new Date().toISOString(),
                policy_version: d.policy.version,
                membership_id: "",
              },
              stats: { ...d.stats, waivers_signed: d.stats.waivers_signed + 1 },
            }
          : d,
      );
    } catch (e) {
      setSignError(e instanceof ApiError ? e.message : "Signing failed. Try again.");
    } finally {
      setSigning(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <TopNav current="/" />
      <main className="mx-auto max-w-3xl px-4 py-8">
        {loading ? (
          <PageSkeleton lines={3} />
        ) : error || !data ? (
          <div className="animate-fade-up rounded-xl border border-rose/30 bg-rose/10 p-5">
            <p className="font-semibold text-rose">Could not load the waiver gate</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{error ?? "Unknown error."}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="animate-fade-up space-y-4">
            <header>
              <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-xs font-medium text-emerald">
                <ShieldCheck size={13} aria-hidden="true" />
                {data.company_title ?? "ChargeShield"} — member access
              </p>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                {data.waiver?.status === "signed" ? "You are signed in" : "One signature before you enter"}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {data.waiver?.status === "signed"
                  ? "Your waiver is on file. Your access is logged as proof — that record is what protects the seller if a dispute ever opens on your membership."
                  : "This hub asks every member to sign its refund and access policy before entering. It takes a minute, and it is the proof that protects the seller — and the community — if a payment is ever disputed."}
              </p>
              {data.day0 ? (
                <p className="mt-3 rounded-lg border border-hairline bg-surface p-3 text-sm text-muted">
                  This hub was just connected to ChargeShield. The policy below is the default until the seller
                  sets their own — your signature still counts.
                </p>
              ) : null}
            </header>

            <BentoCard>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{data.policy.title}</h2>
                <span className="tnum rounded-full border border-hairline bg-surface2 px-2 py-0.5 text-[11px] font-medium text-muted">
                  {data.policy.version} · {shortHash(data.policy.hash)}
                </span>
              </div>
              <div className="mt-3 max-h-80 overflow-y-auto rounded-lg border border-hairline bg-canvas p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{data.policy.text}</p>
              </div>

              {data.waiver?.status === "signed" ? (
                <div className="mt-4 rounded-lg border border-emerald/30 bg-emerald/10 p-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald">
                    <Check size={15} aria-hidden="true" /> Waiver signed
                  </p>
                  <p className="tnum mt-1 text-sm text-muted">
                    Signed {formatDateTime(data.waiver.accepted_at)} · policy {data.waiver.policy_version}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Your access is logged as proof — every page you open here is recorded against this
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
                  {signError ? (
                    <p className="mt-3 rounded-md border border-rose/30 bg-rose/10 p-3 text-sm text-rose">
                      {signError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void sign()}
                    disabled={!accepted || signing}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-emerald px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <PenLine size={15} aria-hidden="true" />
                    {signing ? "Signing…" : "Sign & enter"}
                  </button>
                </div>
              )}
            </BentoCard>

            {data.access_events.length > 0 ? (
              <BentoCard>
                <h2 className="flex items-center gap-1.5 text-base font-semibold">
                  <FileText size={15} aria-hidden="true" />
                  Your access log
                </h2>
                <p className="mt-1 text-sm text-muted">
                  This is the proof attached to your waiver — the same record the seller submits if a dispute
                  opens.
                </p>
                <ol className="mt-3 space-y-1.5">
                  {data.access_events.slice(0, 10).map((e) => (
                    <li key={e.id} className="tnum flex items-center justify-between gap-3 text-sm">
                      <span className="text-ink">{accessEventLabel(e.type)}</span>
                      <span className="text-muted">{formatDateTime(e.at)}</span>
                    </li>
                  ))}
                </ol>
              </BentoCard>
            ) : null}

            <p className="text-center text-xs text-muted">
              Protected by ChargeShield · {data.stats.waivers_signed} waiver
              {data.stats.waivers_signed === 1 ? "" : "s"} signed in this hub
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

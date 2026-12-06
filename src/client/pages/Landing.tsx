import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Check,
  FileText,
  PenLine,
  ShieldCheck,
  Timer,
} from "lucide-react";
import TopNav from "../components/TopNav";
import BentoCard from "../components/BentoCard";
import { navigate } from "../App";
import { PULSEKEEP_SUITE_LINE, PULSEKEEP_URL, SUPPORT_EMAIL } from "../lib/api";
import { DEMO_DASHBOARD, DEMO_DISPUTE_OPEN, DEMO_WAIVERS } from "../lib/demo";
import { TIERS, type Plan } from "../../shared/tiers";
import { formatMoney } from "../lib/api";
import Countdown from "../components/Countdown";

const PLAN_ORDER: Plan[] = ["free", "pro", "scale"];

const PLAN_BLURBS: Record<Plan, string> = {
  free: "Prove the gate on your first 50 members.",
  pro: "Full dispute defense for growing hubs.",
  scale: "Audit trail and analytics for serious operators.",
};

const PLAN_FEATURES: Record<Plan, string[]> = {
  free: [
    "Waiver gate + access logs for up to 50 members",
    "1 sample evidence packet preview",
    "Signed-waiver log with policy hash",
  ],
  pro: [
    "Unlimited waivers + access logs",
    "Unlimited evidence packets + Whop evidence uploads",
    "Instant Discord + Telegram dispute alerts",
    "Early fraud warnings before the $15 fee lands",
  ],
  scale: [
    "Everything in Pro, plus unlimited disputes",
    "CSV export + dispute analytics",
    "Custom waiver templates per product",
    "Multi-admin audit trail",
  ],
};

const FAQS: { q: string; a: string }[] = [
  {
    q: "What does ChargeShield actually do when a dispute lands?",
    a: "It hands you a finished evidence packet: the member's signed waiver (policy version + hash + timestamp), their access-activity log proving they used what they paid for, and the billing receipt. You review it, stage any extra evidence, and submit it to Whop — instead of starting from a blank form with hours on the clock.",
  },
  {
    q: "What does a dispute cost me?",
    a: "Whop charges a $15/dispute fee on top of the disputed amount, and an early fraud warning costs $29/early-alert fee when it is not resolved in time. ChargeShield's job is to warn you early and to make the response you do send as strong as possible.",
  },
  {
    q: "What is the 1% dispute-rate threshold?",
    a: "If more than 1% of your transactions end in disputes, your payment processing is at risk. ChargeShield shows your win rate and open disputes in one place so you can see the trend before it becomes a problem.",
  },
  {
    q: "Do members have to sign anything?",
    a: "Yes — that is the point. Before a member can access your hub, they read your refund and access policy and sign it. The signature, the policy version, and the exact time are stored, and every later page view and content open is logged as proof.",
  },
  {
    q: "Does ChargeShield write the dispute response for me?",
    a: "No. ChargeShield assembles the evidence — waiver, access log, billing — and you decide what to submit. It never writes AI letters or claims a win rate it cannot prove.",
  },
  {
    q: "What happens on the Free plan?",
    a: "The waiver gate and access logs work for up to 50 members, and you can preview one sample evidence packet. Full packets, Whop evidence uploads, and instant alerts need Pro.",
  },
];

function SampleBadge() {
  return (
    <span className="rounded-full border border-hairline bg-surface2 px-2 py-0.5 text-[11px] font-medium text-muted">
      Sample data
    </span>
  );
}

export default function Landing() {
  const [annual, setAnnual] = useState(true);
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <TopNav current="/" />
      <main>
        {/* ---- Hero ---------------------------------------------------- */}
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:pt-20">
          <div className="animate-fade-up max-w-3xl">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-xs font-medium text-emerald">
              <ShieldCheck size={13} aria-hidden="true" />
              Chargeback defense for Whop sellers
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Every member signs before they access. Every dispute arrives with its proof already built.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              ChargeShield gates your hub behind a signed refund-policy waiver, logs every member&apos;s
              access as proof, and warns you the moment a dispute or early fraud warning appears — so the
              response is ready before the deadline is.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/demo")}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90"
              >
                See the live demo
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <a
                href={PULSEKEEP_URL}
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface2"
              >
                {PULSEKEEP_SUITE_LINE}
              </a>
            </div>
            <p className="tnum mt-4 text-xs text-muted">
              $15/dispute fee · $29/early-alert fee · 1% dispute-rate threshold — the real numbers, up front.
            </p>
          </div>

          {/* ---- How it works: gate → proof → warning → packet -------- */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <BentoCard className="animate-fade-up">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/10 text-emerald">
                <PenLine size={16} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold">1 · The gate</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Members read your refund and access policy and sign it before they can enter. Policy version,
                hash, and timestamp are stored with the signature.
              </p>
            </BentoCard>
            <BentoCard className="animate-fade-up">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/10 text-emerald">
                <BadgeCheck size={16} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold">2 · The proof</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Every page view and content open is logged. When a member claims they never got what they paid
                for, the log says otherwise — with dates.
              </p>
            </BentoCard>
            <BentoCard className="animate-fade-up">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber/10 text-amber">
                <BellRing size={16} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold">3 · The warning</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Early fraud warnings and new disputes hit Discord and Telegram instantly, with the evidence
                deadline counting down — not discovered days later.
              </p>
            </BentoCard>
            <BentoCard className="animate-fade-up">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/10 text-emerald">
                <FileText size={16} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold">4 · The packet</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Waiver, access log, and billing receipt assemble into one printable evidence packet. Review it,
                add anything extra, submit it to Whop.
              </p>
            </BentoCard>
          </div>
        </section>

        {/* ---- Protected-revenue counter concept ------------------------ */}
        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid gap-4 lg:grid-cols-5">
            <BentoCard className="lg:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Protected revenue, counted honestly</h2>
                <SampleBadge />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Protected revenue is the membership revenue covered by a signed waiver — money where a dispute
                arrives with its proof already built. It is counted from real signed waivers and real payments,
                never estimated. Below is what the dashboard shows, using sample data.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Protected revenue</p>
                  <p className="tnum mt-1 text-2xl font-semibold text-emerald">
                    {formatMoney(DEMO_DASHBOARD.protected_revenue_cents)}
                  </p>
                  <p className="mt-1 text-xs text-muted">Covered by signed waivers</p>
                </div>
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Dispute win rate</p>
                  <p className="tnum mt-1 text-2xl font-semibold text-ink">
                    {Math.round(DEMO_DASHBOARD.dispute_win_rate * 100)}%
                  </p>
                  <p className="mt-1 text-xs text-muted">Of resolved disputes</p>
                </div>
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Signed waivers</p>
                  <p className="tnum mt-1 text-2xl font-semibold text-ink">{DEMO_WAIVERS.length}</p>
                  <p className="mt-1 text-xs text-muted">On record, with hashes</p>
                </div>
              </div>
            </BentoCard>
            <BentoCard className="lg:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-lg font-semibold">
                  <Timer size={16} className="text-amber" aria-hidden="true" />
                  A deadline, ticking
                </h2>
                <SampleBadge />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                This is the open dispute from the demo. The countdown is live — under 24 hours it turns rose.
              </p>
              <div className="mt-4 rounded-lg border border-hairline bg-canvas p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {DEMO_DISPUTE_OPEN.buyer?.name ?? "Member"} · {formatMoney(DEMO_DISPUTE_OPEN.amount)}
                  </span>
                  <span className="rounded-full border border-rose/30 bg-rose/10 px-2 py-0.5 text-[11px] font-medium text-rose">
                    Needs response
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted">Evidence due in</span>
                  <Countdown dueAt={DEMO_DISPUTE_OPEN.evidence_due_at} />
                </div>
                <p className="tnum mt-2 text-xs text-muted">
                  +{formatMoney(DEMO_DISPUTE_OPEN.fee)} fee if it is lost — the packet for this dispute is
                  already assembled in the demo.
                </p>
              </div>
            </BentoCard>
          </div>
        </section>

        {/* ---- Pricing --------------------------------------------------- */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-semibold tracking-tight">Pricing</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            One $15 dispute fee pays for a month of Pro. Annual billing saves two months on Pro and Scale.
          </p>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              aria-pressed={!annual}
              className={`rounded-full border px-3 py-1 font-medium transition-colors ${
                !annual ? "border-emerald/40 bg-emerald/10 text-emerald" : "border-hairline text-muted"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              aria-pressed={annual}
              className={`rounded-full border px-3 py-1 font-medium transition-colors ${
                annual ? "border-emerald/40 bg-emerald/10 text-emerald" : "border-hairline text-muted"
              }`}
            >
              Annual <span className="tnum text-xs">— save 2 months</span>
            </button>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {PLAN_ORDER.map((plan) => {
              const tier = TIERS[plan];
              const price = annual ? tier.priceYearly : tier.price;
              const period = annual ? "/ year" : "/ month";
              return (
                <BentoCard key={plan} className={plan === "pro" ? "border-emerald/40" : undefined}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-base font-semibold">{tier.label}</h3>
                    {plan === "pro" ? (
                      <span className="rounded-full bg-emerald px-2 py-0.5 text-[11px] font-semibold text-[#09090B]">
                        Most popular
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted">{PLAN_BLURBS[plan]}</p>
                  <p className="mt-4">
                    <span className="tnum text-3xl font-semibold">${price}</span>
                    <span className="ml-1 text-sm text-muted">{period}</span>
                  </p>
                  <ul className="mt-4 space-y-2">
                    {PLAN_FEATURES[plan].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-muted">
                        <Check size={14} className="mt-0.5 shrink-0 text-emerald" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => navigate("/demo")}
                    className={`mt-5 w-full rounded-md px-3 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      plan === "pro"
                        ? "bg-emerald text-[#09090B]"
                        : "border border-hairline text-ink hover:bg-surface2"
                    }`}
                  >
                    {plan === "free" ? "Try the demo" : `See ${tier.label} in the demo`}
                  </button>
                </BentoCard>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">
            Prices from the shared tier source of truth. Billed through Whop; cancel anytime.
          </p>
        </section>

        {/* ---- FAQ -------------------------------------------------------- */}
        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-semibold tracking-tight">Questions, answered plainly</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {FAQS.map((f) => (
              <BentoCard key={f.q}>
                <h3 className="text-base font-semibold">{f.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.a}</p>
              </BentoCard>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            ChargeShield by OmniLertLab — signed waivers, access proof, and early-warning dispute alerts for
            Whop sellers.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a href={PULSEKEEP_URL} className="text-ink underline underline-offset-2">
              {PULSEKEEP_SUITE_LINE}
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-ink underline underline-offset-2">
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

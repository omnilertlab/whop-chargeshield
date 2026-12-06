import { useEffect, useState } from "react";
import { BellRing, FileText, ShieldCheck, Wallet } from "lucide-react";
import TopNav from "../components/TopNav";
import Stat from "../components/Stat";
import DisputeWinRateGauge from "../components/DisputeWinRateGauge";
import DisputeRow from "../components/DisputeRow";
import AlertRow from "../components/AlertRow";
import WaiverLog from "../components/WaiverLog";
import AlertSettings from "../components/AlertSettings";
import UpgradeModal from "../components/UpgradeModal";
import EmptyState from "../components/EmptyState";
import { PageSkeleton } from "../components/Skeleton";
import { ApiError, api, formatCount, formatMoney, PULSEKEEP_SUITE_LINE, PULSEKEEP_URL, type DashboardResponse } from "../lib/api";
import { TIERS } from "../../shared/tiers";

/**
 * Dispute Defense Command Center: the seller dashboard.
 * Protected Revenue + win-rate gauge on top; open disputes with live
 * countdowns; early warnings; waiver log; alert settings; suite link.
 * Live counters show honest empty states when unconnected.
 */
export default function Dashboard({ companyId }: { companyId: string }) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<{ required: "pro" | "scale"; reason: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getDashboard(companyId)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : "Could not load the dashboard. Try again.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const openUpgrade = (required: "pro" | "scale", reason: string) => setUpgrade({ required, reason });

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <TopNav current="/" />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {loading ? (
          <PageSkeleton lines={4} />
        ) : error || !data ? (
          <div className="animate-fade-up rounded-xl border border-rose/30 bg-rose/10 p-5">
            <p className="font-semibold text-rose">Could not load the dashboard</p>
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
          <div className="animate-fade-up space-y-6">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{data.company.title}</h1>
                <p className="mt-1 text-sm text-muted">
                  Dispute Defense Command Center · {TIERS[data.plan].label} plan
                </p>
              </div>
              <a
                href={PULSEKEEP_URL}
                className="rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface2"
              >
                {PULSEKEEP_SUITE_LINE}
              </a>
            </header>

            {/* ---- Top stats ------------------------------------------------ */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat
                label="Protected revenue"
                value={formatMoney(data.protected_revenue_cents)}
                sub="Membership revenue covered by signed waivers"
                tone="emerald"
                icon={<Wallet size={13} aria-hidden="true" />}
              />
              <Stat
                label="Open disputes"
                value={formatCount(data.open_disputes.length)}
                sub={data.open_disputes.length === 0 ? "Nothing needs a response right now" : "Need a response before their deadlines"}
                tone={data.open_disputes.length > 0 ? "rose" : "default"}
                icon={<FileText size={13} aria-hidden="true" />}
              />
              <Stat
                label="Early warnings"
                value={formatCount(data.alerts.length)}
                sub="Fraud warnings and RDR alerts awaiting action"
                tone={data.alerts.length > 0 ? "amber" : "default"}
                icon={<BellRing size={13} aria-hidden="true" />}
              />
              <Stat
                label="Signed waivers"
                value={formatCount(data.waivers_total)}
                sub="Each one is a page of your next evidence packet"
                icon={<ShieldCheck size={13} aria-hidden="true" />}
              />
            </div>

            <DisputeWinRateGauge
              winRate={data.dispute_win_rate}
              won={data.disputes_won}
              lost={data.disputes_lost}
              prevented={data.disputes_prevented}
            />

            {/* ---- Open disputes ------------------------------------------- */}
            <section aria-label="Open disputes" className="space-y-3">
              <h2 className="text-lg font-semibold">Open disputes</h2>
              {data.open_disputes.length === 0 ? (
                <EmptyState
                  title="No disputes yet"
                  body="No disputes yet. Your signed waivers are already building your next evidence packet. When Whop reports a dispute, it lands here with its deadline counting down."
                  icon={<FileText size={18} aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-2">
                  {data.open_disputes.map((d) => (
                    <DisputeRow key={d.id} dispute={d} companyId={companyId} />
                  ))}
                </div>
              )}
            </section>

            {/* ---- Early warnings ------------------------------------------- */}
            <section aria-label="Early warnings" className="space-y-3">
              <h2 className="text-lg font-semibold">Early warnings</h2>
              {data.alerts.length === 0 ? (
                <EmptyState
                  title="No early warnings"
                  body="No fraud warnings or RDR alerts right now. Early warnings arrive here first. Resolving one in time can prevent a dispute and its $15 fee entirely."
                  icon={<BellRing size={18} aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-2">
                  {data.alerts.map((a) => (
                    <AlertRow key={a.id} alert={a} />
                  ))}
                </div>
              )}
            </section>

            {/* ---- Waiver log ---------------------------------------------- */}
            <section aria-label="Waiver log" className="space-y-3">
              <h2 className="text-lg font-semibold">Signed-waiver log</h2>
              <WaiverLog
                companyId={companyId}
                plan={data.plan}
                initialWaivers={data.waivers}
                initialTotal={data.waivers_total}
                onUpgrade={openUpgrade}
              />
            </section>

            {/* ---- Alert settings ------------------------------------------- */}
            <AlertSettings
              companyId={companyId}
              plan={data.plan}
              settings={data.settings}
              initialPrefs={data.settings.alert_prefs}
              onUpgrade={openUpgrade}
            />

            <p className="text-center text-xs text-muted">
              Disputes cost a $15 fee each; early fraud warnings cost $29 if unresolved. ChargeShield never
              invents a win rate.
              {data.dispute_win_rate === null
                ? " The gauge above is null until your first dispute is decided."
                : null}
            </p>
          </div>
        )}
      </main>

      {data ? (
        <UpgradeModal
          open={upgrade !== null}
          onClose={() => setUpgrade(null)}
          currentPlan={data.plan}
          requiredPlan={upgrade?.required ?? "pro"}
          reason={upgrade?.reason ?? ""}
          companyId={companyId}
        />
      ) : null}
    </div>
  );
}

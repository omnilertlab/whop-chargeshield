import { useEffect, useState } from "react";
import { formatCount } from "../lib/api";

/**
 * Dispute win-rate donut — adapted from PulseKeep's RevenueRiskGauge.
 * Emerald arc = won + prevented (protected), rose arc = lost, scaled by
 * the server's dispute_win_rate (0–1 fraction, null when no resolved
 * disputes). Counts come from the disputes the dashboard returned; when
 * the server reports no resolved disputes the ring stays empty and the
 * centre shows "—" instead of an invented rate.
 *
 * NOTE (contract gap): GET /api/dashboard returns dispute_win_rate but
 * no won/lost/prevented counts, so the legend counts only what the
 * returned open_disputes array contains. See DESIGN_NOTES.md.
 */
export default function DisputeWinRateGauge({
  winRate,
  won,
  lost,
  prevented,
}: {
  winRate: number | null;
  won: number;
  lost: number;
  prevented: number;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const resolved = won + lost + prevented;
  const shownShare = mounted && winRate !== null ? winRate : 0;
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <div className="edge-highlight flex flex-col gap-4 rounded-xl border border-hairline bg-surface p-4 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-5">
      <div className="relative h-[104px] w-[104px] shrink-0 sm:h-[120px] sm:w-[120px]">
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full"
          role="img"
          aria-label={
            winRate === null
              ? "No resolved disputes yet — win rate not available"
              : `Win rate ${Math.round(winRate * 100)} percent`
          }
        >
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--hairline)" strokeWidth="10" />
          {winRate !== null && resolved > 0 ? (
            <>
              <circle
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="10"
                strokeDasharray={`${C * (1 - shownShare)} ${C}`}
                strokeDashoffset={C * 0.25}
                transform="rotate(90 60 60)"
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
              <circle
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeDasharray={`${C * shownShare} ${C}`}
                strokeDashoffset={C * 0.25 - C * (1 - shownShare)}
                transform="rotate(90 60 60)"
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </>
          ) : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tnum text-lg font-semibold leading-none text-ink">
            {winRate === null ? "—" : `${Math.round(winRate * 100)}%`}
          </span>
          <span className="mt-1 text-[11px] text-muted">win rate</span>
        </div>
      </div>
      <div className="min-w-0 space-y-2.5 text-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
            <span className="text-muted">Won + prevented</span>
          </div>
          <div className="tnum ml-4 text-base font-semibold text-emerald">
            {formatCount(won + prevented)} dispute{won + prevented === 1 ? "" : "s"}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose" aria-hidden="true" />
            <span className="text-muted">Lost</span>
          </div>
          <div className="tnum ml-4 text-base font-semibold text-rose">
            {formatCount(lost)} dispute{lost === 1 ? "" : "s"}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          {winRate === null
            ? "No resolved disputes yet. Win rate appears after your first dispute is decided."
            : `Based on ${formatCount(resolved)} resolved dispute${resolved === 1 ? "" : "s"}. Prevented disputes never reach your bank — and never cost the $15 fee.`}
        </p>
      </div>
    </div>
  );
}

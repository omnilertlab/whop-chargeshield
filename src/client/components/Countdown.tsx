import { useEffect, useState } from "react";
import { formatCountdown, type CountdownTone } from "../lib/api";

const TONE_TEXT: Record<CountdownTone, string> = {
  neutral: "text-muted",
  amber: "text-amber",
  rose: "text-rose",
  none: "text-muted",
};

const TONE_DOT: Record<CountdownTone, string> = {
  neutral: "bg-muted",
  amber: "bg-amber",
  rose: "bg-rose",
  none: "bg-muted",
};

/**
 * Live-ticking countdown to evidence_due_at.
 * >48h neutral, 24–48h amber, <24h rose, overdue rose,
 * null → "No deadline reported". Ticks once a second.
 */
export default function Countdown({
  dueAt,
  compact = false,
}: {
  dueAt: string | null | undefined;
  compact?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!dueAt) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [dueAt]);

  const parts = formatCountdown(dueAt, now);
  return (
    <span
      className={`tnum inline-flex items-center gap-1.5 ${compact ? "text-xs" : "text-sm"} font-medium ${TONE_TEXT[parts.tone]}`}
      title={dueAt ? `Evidence due ${new Date(dueAt).toLocaleString("en-US")}` : undefined}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[parts.tone]} ${parts.overdue ? "animate-pulse-dot" : ""}`} aria-hidden="true" />
      {parts.label}
    </span>
  );
}

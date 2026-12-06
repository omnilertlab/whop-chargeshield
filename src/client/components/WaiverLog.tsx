import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Search, ShieldCheck } from "lucide-react";
import { ApiError, api, formatDateTime, shortHash, type Waiver } from "../lib/api";
import { csvAllowed, type Plan } from "../../shared/tiers";
import EmptyState from "./EmptyState";
import { Skeleton } from "./Skeleton";

/**
 * Signed-waiver log with search + CSV export.
 * Search matches member_display or member_email (case-insensitive
 * substring, server-side). CSV is Scale only — Free/Pro see the upgrade
 * path instead of a dead button.
 */
export default function WaiverLog({
  companyId,
  plan,
  initialWaivers,
  initialTotal,
  onUpgrade,
}: {
  companyId: string;
  plan: Plan;
  initialWaivers: Waiver[];
  initialTotal: number;
  onUpgrade: (required: "pro" | "scale", reason: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [waivers, setWaivers] = useState<Waiver[]>(initialWaivers);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const debounce = useRef<number | undefined>(undefined);

  const runSearch = useCallback(
    async (q: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getWaivers(companyId, { search: q || undefined, limit: 50 });
        setWaivers(res.waivers);
        setTotal(res.total);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "Search failed. Try again.");
      } finally {
        setLoading(false);
      }
    },
    [companyId],
  );

  useEffect(() => {
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => void runSearch(query.trim()), 350);
    return () => window.clearTimeout(debounce.current);
  }, [query, runSearch]);

  async function exportCsv() {
    if (!csvAllowed(plan)) {
      onUpgrade("scale", "CSV export of your signed-waiver log is a Scale feature — the full audit trail, ready for your records or your accountant.");
      return;
    }
    setExporting(true);
    setExportError(null);
    try {
      const blob = await api.exportWaiversCsv(companyId, query.trim() || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chargeshield-waivers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) {
        onUpgrade("scale", "CSV export of your signed-waiver log is a Scale feature.");
      } else {
        setExportError(e instanceof ApiError ? e.message : "Export failed. Try again.");
      }
    } finally {
      setExporting(false);
    }
  }

  return (
    <section aria-label="Signed waivers" className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by member name or email…"
            aria-label="Search waivers by member name or email"
            className="w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-emerald focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void exportCsv()}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface2 disabled:opacity-60"
        >
          <Download size={14} aria-hidden="true" />
          {exporting ? "Exporting…" : "Export CSV"}
          {!csvAllowed(plan) ? <span className="text-xs text-muted">(Scale)</span> : null}
        </button>
      </div>
      {exportError ? (
        <p className="rounded-md border border-rose/30 bg-rose/10 p-3 text-sm text-rose">{exportError}</p>
      ) : null}
      <p className="tnum text-xs text-muted">
        {loading ? "Searching…" : `${total} waiver${total === 1 ? "" : "s"} on record`}
        {query.trim() ? ` matching “${query.trim()}”` : ""}
      </p>
      {error ? (
        <p className="rounded-md border border-rose/30 bg-rose/10 p-3 text-sm text-rose">{error}</p>
      ) : loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : waivers.length === 0 ? (
        <EmptyState
          title="No waivers yet"
          body="No signed waivers match. Every member who signs the gate appears here with their policy version, hash, and timestamp — your proof for the next dispute."
        />
      ) : (
        <ul className="space-y-2">
          {waivers.map((w) => (
            <li
              key={w.id}
              className="flex flex-col gap-1 rounded-xl border border-hairline bg-surface p-3.5 sm:flex-row sm:items-center sm:gap-4"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald/10 text-emerald">
                <ShieldCheck size={15} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">
                  {w.member_display}
                  <span className="ml-2 text-xs font-normal text-muted">{w.member_email}</span>
                </span>
                <span className="tnum mt-0.5 block text-xs text-muted">
                  Policy {w.policy_version} · hash {shortHash(w.policy_hash)}
                  {w.accepted_at ? ` · signed ${formatDateTime(w.accepted_at)}` : " · pending"}
                </span>
              </span>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  w.status === "signed"
                    ? "border-emerald/30 bg-emerald/10 text-emerald"
                    : "border-amber/30 bg-amber/10 text-amber"
                }`}
              >
                {w.status === "signed" ? "Signed" : "Pending"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import { useState } from "react";
import { BellRing, Check, Send } from "lucide-react";
import { ApiError, api, SUPPORT_EMAIL, type AlertPrefs, type DashboardSettings } from "../lib/api";
import { alertsAllowed, type Plan } from "../../shared/tiers";

const REMINDER_OPTIONS = [72, 24, 6];

/**
 * Dispute alert settings — Discord webhook + Telegram/ dispute alerts.
 *
 * Contract shape: POST /api/dashboard/:companyId/settings accepts
 * {discord_webhook_url?, alert_prefs?} where alert_prefs is
 * {dispute_alerts_enabled, dispute_created_enabled,
 * deadline_reminder_hours: number[]}. The dashboard only reports
 * {discord_webhook_set, telegram_enabled}, so the form seeds alert_prefs
 * from its `initialPrefs` prop (defaults below) and Telegram shows as a
 * connection status — the toggle controls dispute alerts across the
 * connected channels. See DESIGN_NOTES.md.
 */
export default function AlertSettings({
  companyId,
  plan,
  settings,
  initialPrefs,
  onUpgrade,
}: {
  companyId: string;
  plan: Plan;
  settings: DashboardSettings;
  initialPrefs?: AlertPrefs | null;
  onUpgrade: (required: "pro" | "scale", reason: string) => void;
}) {
  const allowed = alertsAllowed(plan);
  const [discordUrl, setDiscordUrl] = useState("");
  const [prefs, setPrefs] = useState<AlertPrefs>(
    initialPrefs ?? { dispute_alerts_enabled: false, dispute_created_enabled: true, deadline_reminder_hours: [24] },
  );
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function requirePro(): boolean {
    if (!allowed) {
      onUpgrade(
        "pro",
        "Instant dispute and deadline alerts on Discord and Telegram are a Pro feature — so a $15 dispute never surprises you after the deadline.",
      );
      return false;
    }
    return true;
  }

  function toggleReminder(hour: number) {
    if (!requirePro()) return;
    setPrefs((p) => ({
      ...p,
      deadline_reminder_hours: p.deadline_reminder_hours.includes(hour)
        ? p.deadline_reminder_hours.filter((h) => h !== hour)
        : [...p.deadline_reminder_hours, hour].sort((a, b) => b - a),
    }));
  }

  async function save() {
    if (!requirePro()) return;
    setState("saving");
    setError(null);
    try {
      await api.saveSettings(companyId, {
        discord_webhook_url: discordUrl.trim() ? discordUrl.trim() : null,
        alert_prefs: prefs,
      });
      setState("saved");
      setDiscordUrl("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save settings. Try again.");
      setState("error");
    }
  }

  return (
    <section aria-label="Alert settings" className="edge-highlight rounded-xl border border-hairline bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-ink">
            <BellRing size={16} aria-hidden="true" />
            Dispute alerts
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Get warned before a dispute costs you $15 — early fraud warnings, new disputes, and deadline
            reminders on Discord and Telegram.
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            allowed
              ? "border-emerald/30 bg-emerald/10 text-emerald"
              : "border-hairline bg-surface2 text-muted"
          }`}
        >
          {allowed ? "Pro active" : "Pro feature"}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="discord-webhook" className="text-sm font-medium text-ink">
            Discord webhook URL
          </label>
          <input
            id="discord-webhook"
            type="url"
            value={discordUrl}
            onChange={(e) => setDiscordUrl(e.target.value)}
            placeholder={settings.discord_webhook_set ? "Webhook already set — paste a new URL to replace it" : "https://discord.com/api/webhooks/…"}
            disabled={!allowed}
            className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-emerald focus:outline-none disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-muted">
            {settings.discord_webhook_set ? "A Discord webhook is already connected." : "No Discord webhook connected yet."}{" "}
            The URL is never shown back — only whether one is set.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-3 py-2.5">
          <div>
            <p className="text-sm font-medium text-ink">Telegram alerts</p>
            <p className="text-xs text-muted">
              {settings.telegram_enabled
                ? "Telegram is connected — this toggle controls dispute alerts."
                : "Telegram is not connected yet. Connect it in Whop, then enable alerts here."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.dispute_alerts_enabled}
            aria-label="Telegram dispute alerts"
            onClick={() => {
              if (!requirePro()) return;
              setPrefs((p) => ({ ...p, dispute_alerts_enabled: !p.dispute_alerts_enabled }));
            }}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              prefs.dispute_alerts_enabled ? "bg-emerald" : "bg-surface2"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                prefs.dispute_alerts_enabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div>
          <p className="text-sm font-medium text-ink">Alert me about</p>
          <label className="mt-2 flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={prefs.dispute_created_enabled}
              disabled={!allowed}
              onChange={() => {
                if (!requirePro()) return;
                setPrefs((p) => ({ ...p, dispute_created_enabled: !p.dispute_created_enabled }));
              }}
              className="h-4 w-4 accent-emerald"
            />
            New disputes as soon as Whop reports them
          </label>
        </div>

        <div>
          <p className="text-sm font-medium text-ink">Deadline reminders — before evidence is due</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {REMINDER_OPTIONS.map((h) => {
              const active = prefs.deadline_reminder_hours.includes(h);
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => toggleReminder(h)}
                  disabled={!allowed}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${
                    active
                      ? "border-amber/40 bg-amber/10 text-amber"
                      : "border-hairline bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {h}h before
                </button>
              );
            })}
          </div>
        </div>

        {state === "saved" ? (
          <p className="flex items-center gap-1.5 rounded-md border border-emerald/30 bg-emerald/10 p-3 text-sm text-emerald">
            <Check size={14} aria-hidden="true" /> Alert settings saved.
          </p>
        ) : null}
        {state === "error" && error ? (
          <p className="rounded-md border border-rose/30 bg-rose/10 p-3 text-sm text-rose">{error}</p>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void save()}
            disabled={state === "saving" || !allowed}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald px-3 py-2 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Send size={14} aria-hidden="true" />
            {state === "saving" ? "Saving…" : "Save alert settings"}
          </button>
          {!allowed ? (
            <p className="text-xs text-muted">
              Alerts are Pro. Questions:{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-ink underline underline-offset-2">
                {SUPPORT_EMAIL}
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

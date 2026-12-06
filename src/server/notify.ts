// Seller-configured dispute alerts (Pro/Scale feature — TIERS[plan].alerts).
//
// The seller configures ONE destination: a Discord webhook URL. Telegram
// alerts go through the operator bot (TELEGRAM_BOT_TOKEN) to the operator
// [WHOP] channel — the contract has no per-seller Telegram bot-token field,
// so `telegram_enabled` reports whether that operator channel is live and
// the seller has Telegram alerts switched on in alert_prefs.
//
// Hard rules: never throws (a failed notification must never fail a
// webhook 2xx); never logs secrets or the webhook URL; tier-gated by the
// caller via alertsAllowed() before any send is attempted.

import { TIERS, type Plan } from "../shared/tiers";
import type { AlertPrefs, AlertSettingsRow, DisputeAlertRow, DisputeRow } from "./types";
import { logError } from "./log";

export type { AlertSettingsRow };

/** Pro and Scale only — Free companies cannot configure dispute alerts. */
export function alertsAllowed(plan: Plan): boolean {
  return TIERS[plan].alerts === true;
}

const DISCORD_WEBHOOK_PREFIXES = [
  "https://discord.com/api/webhooks/",
  "https://discordapp.com/api/webhooks/",
];

export function isValidDiscordWebhookUrl(url: string): boolean {
  return DISCORD_WEBHOOK_PREFIXES.some((p) => url.startsWith(p)) && url.length <= 512;
}

export function getAlertSettings(
  db: D1Database,
  companyId: string,
): Promise<AlertSettingsRow | null> {
  return db
    .prepare("SELECT * FROM alert_settings WHERE company_id = ?")
    .bind(companyId)
    .first() as Promise<AlertSettingsRow | null>;
}

export class AlertSettingsError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "AlertSettingsError";
    this.status = status;
  }
}

export interface AlertSettingsInput {
  discord_webhook_url?: string | null;
  telegram_enabled?: boolean;
  alert_prefs?: AlertPrefs;
}

function validateAlertPrefs(prefs: unknown): AlertPrefs | null {
  if (prefs === undefined || prefs === null) return null;
  if (typeof prefs !== "object" || Array.isArray(prefs)) {
    throw new AlertSettingsError(400, "alert_prefs must be an object.");
  }
  const p = prefs as Partial<AlertPrefs>;
  const out: AlertPrefs = {
    dispute_alerts_enabled:
      p.dispute_alerts_enabled === undefined ? true : p.dispute_alerts_enabled === true,
    dispute_created_enabled:
      p.dispute_created_enabled === undefined ? true : p.dispute_created_enabled === true,
    deadline_reminder_hours: Array.isArray(p.deadline_reminder_hours)
      ? p.deadline_reminder_hours.filter(
          (h) => typeof h === "number" && Number.isFinite(h) && h > 0 && h <= 720,
        )
      : [72, 24, 6],
  };
  if (out.deadline_reminder_hours.length === 0) {
    throw new AlertSettingsError(400, "deadline_reminder_hours must contain at least one hour value.");
  }
  if (out.deadline_reminder_hours.length > 10) {
    throw new AlertSettingsError(400, "deadline_reminder_hours has too many entries (max 10).");
  }
  return out;
}

/**
 * Validate + upsert alert settings. Throws AlertSettingsError(400) on a
 * bad destination or bad prefs. The Discord URL is stored as entered and
 * is never returned in full by any API — GET endpoints report only
 * discord_webhook_set (see db.publicAlertSettings).
 */
export async function saveAlertSettings(
  db: D1Database,
  companyId: string,
  input: AlertSettingsInput,
  now = new Date().toISOString(),
): Promise<AlertSettingsRow> {
  const existing = await getAlertSettings(db, companyId);
  const discordRaw = (input.discord_webhook_url ?? "").trim();
  // Empty string clears the webhook; absent input keeps the stored value.
  const discord =
    input.discord_webhook_url === undefined
      ? (existing?.discord_webhook_url ?? null)
      : discordRaw === ""
        ? null
        : discordRaw;
  if (discord !== null && !isValidDiscordWebhookUrl(discord)) {
    throw new AlertSettingsError(
      400,
      "Discord webhook URL must start with https://discord.com/api/webhooks/",
    );
  }
  const prefs = validateAlertPrefs(input.alert_prefs);
  const telegramEnabled =
    input.telegram_enabled === undefined
      ? (existing?.telegram_enabled ?? 1)
      : input.telegram_enabled
        ? 1
        : 0;
  const prefsJson = prefs
    ? JSON.stringify(prefs)
    : (existing?.prefs_json ?? JSON.stringify({ dispute_alerts_enabled: true, dispute_created_enabled: true, deadline_reminder_hours: [72, 24, 6] }));
  await db
    .prepare(
      "INSERT OR REPLACE INTO alert_settings (company_id, discord_webhook_url, telegram_enabled, prefs_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(companyId, discord, telegramEnabled, prefsJson, existing?.created_at ?? now, now)
    .run();
  return (await getAlertSettings(db, companyId)) as AlertSettingsRow;
}

// ---- Sending (never throws) -----------------------------------------------

export function formatMoney(cents: number | null | undefined, currency = "usd"): string {
  if (cents === null || cents === undefined) return "amount unknown";
  return `$${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

export function formatDisputeTelegram(companyTitle: string, dispute: DisputeRow): string {
  const lines = [
    "[WHOP] ChargeShield — new dispute",
    companyTitle,
    `Dispute: ${dispute.id}`,
    `Amount: ${formatMoney(dispute.amount_cents, dispute.currency)} · Fee: ${formatMoney(dispute.fee_cents, dispute.currency)}`,
    `Reason: ${dispute.reason ?? "unknown"}${dispute.reason_code ? ` (${dispute.reason_code})` : ""}`,
    `Status: ${dispute.status}`,
  ];
  if (dispute.buyer_name || dispute.buyer_email) {
    lines.push(`Buyer: ${dispute.buyer_name ?? dispute.buyer_email ?? ""}`);
  }
  if (dispute.evidence_due_at) lines.push(`Evidence due: ${dispute.evidence_due_at}`);
  return lines.join("\n");
}

export function formatAlertTelegram(companyTitle: string, alert: DisputeAlertRow): string {
  const lines = [
    "[WHOP] ChargeShield — early fraud warning",
    companyTitle,
    `Alert: ${alert.id}`,
    `Type: ${alert.type}${alert.source ? ` (${alert.source})` : ""}`,
    `Amount: ${formatMoney(alert.amount_cents, alert.currency)}`,
  ];
  if (alert.fee_cents !== null && alert.fee_cents > 0) {
    lines.push(`Fee: ${formatMoney(alert.fee_cents, alert.currency)}`);
  }
  if (alert.auto_refunded === 1) lines.push("Auto-refunded: yes");
  if (alert.reported_at) lines.push(`Reported: ${alert.reported_at}`);
  return lines.join("\n");
}

export function formatDisputeDiscord(companyTitle: string, dispute: DisputeRow): Record<string, unknown> {
  return {
    content: `[WHOP] ChargeShield — new dispute · ${companyTitle}`,
    embeds: [
      {
        title: `Dispute ${dispute.id}`,
        color: 0xf43f5e,
        fields: [
          { name: "Amount", value: formatMoney(dispute.amount_cents, dispute.currency), inline: true },
          { name: "Fee", value: formatMoney(dispute.fee_cents, dispute.currency), inline: true },
          { name: "Reason", value: dispute.reason ?? "unknown", inline: true },
          { name: "Status", value: dispute.status, inline: true },
          {
            name: "Evidence due",
            value: dispute.evidence_due_at ?? "No deadline reported",
            inline: true,
          },
        ],
        footer: { text: "ChargeShield · Dispute Defense" },
      },
    ],
  };
}

export function formatAlertDiscord(companyTitle: string, alert: DisputeAlertRow): Record<string, unknown> {
  return {
    content: `[WHOP] ChargeShield — early fraud warning · ${companyTitle}`,
    embeds: [
      {
        title: `Early warning ${alert.id}`,
        color: 0xf59e0b,
        fields: [
          { name: "Type", value: `${alert.type}${alert.source ? ` (${alert.source})` : ""}`, inline: true },
          { name: "Amount", value: formatMoney(alert.amount_cents, alert.currency), inline: true },
          {
            name: "Fee",
            value: alert.fee_cents !== null ? formatMoney(alert.fee_cents, alert.currency) : "No fee yet",
            inline: true,
          },
          { name: "Auto-refunded", value: alert.auto_refunded === 1 ? "yes" : "no", inline: true },
        ],
        footer: { text: "ChargeShield · Early Warning" },
      },
    ],
  };
}

export interface NotifyResult {
  discord: boolean;
  telegram: boolean;
}

async function postJson(url: string, body: unknown, fetcher: typeof fetch): Promise<boolean> {
  try {
    const res = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch (err) {
    logError("notify_send_failed", err);
    return false;
  }
}

export interface AlertDestinations {
  discordWebhookUrl: string | null;
  /** Operator Telegram bot token + chat id, when configured. */
  telegramBotToken?: string | null;
  telegramChatId?: string | null;
}

/**
 * Send a dispute/alert notification to the seller's Discord webhook and/or
 * the operator Telegram channel. Returns per-channel success; never
 * throws. No-ops when nothing is configured. The caller gates on tier +
 * alert_prefs before calling.
 */
export async function sendDisputeNotifications(
  destinations: AlertDestinations,
  telegramText: string,
  discordBody: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<NotifyResult> {
  const result: NotifyResult = { discord: false, telegram: false };
  try {
    if (destinations.discordWebhookUrl) {
      result.discord = await postJson(destinations.discordWebhookUrl, discordBody, fetcher);
    }
    if (destinations.telegramBotToken && destinations.telegramChatId) {
      result.telegram = await postJson(
        `https://api.telegram.org/bot${destinations.telegramBotToken}/sendMessage`,
        { chat_id: destinations.telegramChatId, text: telegramText },
        fetcher,
      );
    }
  } catch (err) {
    logError("dispute_notification_failed", err);
  }
  return result;
}

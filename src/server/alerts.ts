// Telegram operator alerts — best-effort only. A failed alert must NEVER
// block a webhook 2xx or any API response; every failure is swallowed +
// logged. Every message starts with "[WHOP]".

import type { Env } from "./env";
import { logError } from "./log";
import type { Plan } from "./types";

/** [WHOP] alerts channel. Default; override with TELEGRAM_CHAT_ID env. */
export const TELEGRAM_ALERT_CHAT_ID = "-1005765585746";

/** Display price per tier — single source for alert copy (tiers.ts is the pricing source of truth). */
export const PLAN_LABEL: Record<Plan, string> = {
  free: "Free ($0/mo)",
  pro: "Pro ($39/mo)",
  scale: "Scale ($99/mo)",
};

export async function sendTelegramAlert(
  env: Env,
  text: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN) return false;
  const chatId = env.TELEGRAM_CHAT_ID ?? TELEGRAM_ALERT_CHAT_ID;
  try {
    const res = await fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    return res.ok;
  } catch (err) {
    logError("telegram_alert_failed", err);
    return false;
  }
}

// ---- Lifecycle alerts: install / uninstall / paid plan -------------------
// Operator alerts to the [WHOP] channel — they fire for every company
// regardless of tier (unlike seller dispute alerts, which are a Pro/Scale
// feature). Dedupe is upstream: the webhook handler dedupes on webhook-id
// before processWebhookEvent runs, so a redelivery alerts once.

export function formatInstallAlert(companyTitle: string, companyId: string): string {
  return [
    "[WHOP] ChargeShield — new install",
    companyTitle,
    `Company: ${companyId}`,
    `Plan: ${PLAN_LABEL.free}`,
  ].join("\n");
}

export function formatUninstallAlert(companyTitle: string, companyId: string): string {
  return ["[WHOP] ChargeShield — uninstalled", companyTitle, `Company: ${companyId}`].join("\n");
}

export function formatPlanAlert(
  companyTitle: string,
  companyId: string,
  prevPlan: Plan,
  newPlan: Plan,
): string {
  const headline =
    prevPlan === "free"
      ? `new ${newPlan === "pro" ? "Pro" : "Scale"} subscriber`
      : prevPlan === "pro" && newPlan === "scale"
        ? "upgraded to Scale"
        : prevPlan === "scale" && newPlan === "pro"
          ? "changed plan Scale → Pro"
          : `plan changed ${prevPlan} → ${newPlan}`;
  const lines = [
    `[WHOP] ChargeShield — ${headline}`,
    companyTitle,
    `Company: ${companyId}`,
    `Plan: ${PLAN_LABEL[newPlan]}`,
  ];
  if (prevPlan !== "free") lines.push(`Was: ${PLAN_LABEL[prevPlan]}`);
  return lines.join("\n");
}

/** Fire a lifecycle alert; never throws. Returns false when not configured or the send fails. */
export async function sendLifecycleAlert(
  env: Env,
  text: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  try {
    return await sendTelegramAlert(env, text, fetcher);
  } catch (err) {
    logError("lifecycle_alert_failed", err);
    return false;
  }
}

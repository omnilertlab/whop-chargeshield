// High-res gauge capture for slide 7: clip the win-rate donut at DSF 3.
import { chromium } from "playwright-core";
import path from "node:path";

const OUT = path.resolve("creative/gallery/raw");
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://localhost:4173";
const now = Date.now();
const hrs = (h) => new Date(now + h * 3600 * 1000).toISOString();
const daysAgo = (n) => new Date(now - n * 86400 * 1000).toISOString();
const HASH = "sha256:9f2c41ab77e0d3b5c8a1f6e2d904b7c5a3d1f8e6b2c409d7a5f1e3c8b6a4d2";
const WAIVER = { id: "wv_demo1", user_id: "user_demo_alex", member_display: "Alex M.", member_email: "alex@example.com", membership_id: "mem_demo_001", experience_id: "exp_demo", company_id: "biz_demo", policy_version: "v1.2", policy_hash: HASH, status: "signed", accepted_at: daysAgo(18), created_at: daysAgo(18) };
const DISPUTE_OPEN = { id: "dspt_demo_open", status: "needs_response", amount: 4900, currency: "usd", fee: 1500, reason: "fraudulent", reason_code: "10.4", evidence_due_at: hrs(31), evidence_editable: true, evidence_locked_reason: null, evidence_submitted_at: null, acceptable: true, buyer: { user_id: "user_demo_jordan", member_id: "mem_demo_014", name: "Jordan L.", username: "jordanl", email: "jordan@example.com" }, payment: { id: "pay_demo_014", amount: 4900, card_brand: "visa", card_last4: "4242", processor: "stripe" }, product_id: "prod_demo_monthly", variant_id: null, created_at: daysAgo(2), updated_at: daysAgo(1), account_id: "biz_demo" };
const DISPUTE_URGENT = { ...DISPUTE_OPEN, id: "dspt_demo_urgent", status: "warning_needs_response", amount: 9900, fee: 1500, reason: "unrecognized", reason_code: "13.1", evidence_due_at: hrs(7), buyer: { ...DISPUTE_OPEN.buyer, name: "Sam O.", username: "samo", email: "sam@example.com" }, payment: { id: "pay_demo_027", amount: 9900, card_brand: "mastercard", card_last4: "5555", processor: "stripe" } };
const ALERT_EARLY = { id: "dspa_demo_early", type: "early_fraud_warning", source: "ethoca", reason: "fraudulent", amount: 4900, currency: "usd", card_brand: "visa", fee: 2900, auto_refunded: false, payment_id: "pay_demo_031", product_id: "prod_demo_monthly", reported_at: daysAgo(0), transaction_at: daysAgo(0), account_id: "biz_demo" };
const DASHBOARD = { company: { id: "biz_demo", title: "Northside Trading" }, protected_revenue_cents: 184700, dispute_win_rate: 2 / 3, disputes_won: 2, disputes_lost: 1, disputes_prevented: 1, open_disputes: [DISPUTE_URGENT, DISPUTE_OPEN], alerts: [ALERT_EARLY], waivers: [WAIVER], waivers_total: 4, settings: { discord_webhook_set: false, telegram_enabled: true, alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true } }, plan: "pro", limits: { plan: "pro", members: Infinity, packetPreviews: Infinity, packets: Infinity, alerts: true, csv: false, customTemplates: false, auditTrail: false, analytics: false }, activation: { synced: 1, list_ok: true, reason: null, listed_ids: ["exp_demo"] } };

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
await page.route("**/api/**", async (route) => {
  const url = route.request().url();
  const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  if (url.includes("/api/dashboard/biz_demo/waivers")) return json({ waivers: [WAIVER], next_cursor: null, total: 1 });
  if (url.includes("/api/dashboard/biz_demo")) return json(DASHBOARD);
  return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not_found" }) });
});
await page.goto(LOCAL + "/dashboard/biz_demo", { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
// donut-only clip, CSS px (donut spans ~168-302 x, 308-442 y per the grid)
await page.screenshot({ path: path.join(OUT, "g-gauge-donut.png"), clip: { x: 168, y: 308, width: 134, height: 134 } });
console.log("DONE");
await browser.close();

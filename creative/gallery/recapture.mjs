// Re-captures for the gallery: (a) landing protected-revenue counters
// section; (b) dashboard waiver log with the CORRECTED waivers mock —
// all 4 DEMO_WAIVERS (Alex M., Priya S., Dan K. signed; Maya R. pending),
// total 4. (The first capture reused QA's mock, which returned total: 1
// against waivers_total: 4 — the V-4 mock artifact. The app's own demo
// fixture has 4 waivers.)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("creative/gallery/raw");
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://localhost:4173";
const now = Date.now();
const hrs = (h) => new Date(now + h * 3600 * 1000).toISOString();
const daysAgo = (n) => new Date(now - n * 86400 * 1000).toISOString();
const HASH = "sha256:9f2c41ab77e0d3b5c8a1f6e2d904b7c5a3d1f8e6b2c409d7a5f1e3c8b6a4d2";
const mkWaiver = (id, name, email, mem, days, status = "signed") => ({
  id, user_id: "user_demo_" + name.split(" ")[0].toLowerCase(), member_display: name,
  member_email: email, membership_id: mem, experience_id: "exp_demo", company_id: "biz_demo",
  policy_version: "v1.2", policy_hash: HASH, status,
  accepted_at: status === "signed" ? daysAgo(days) : null, created_at: daysAgo(days),
});
const WAIVERS = [
  mkWaiver("wv1", "Alex M.", "alex@example.com", "mem_demo_001", 18),
  mkWaiver("wv2", "Priya S.", "priya@example.com", "mem_demo_002", 12),
  mkWaiver("wv3", "Dan K.", "dan@example.com", "mem_demo_003", 6),
  mkWaiver("wv4", "Maya R.", "maya@example.com", "mem_demo_004", 1, "pending"),
];
const DISPUTE_OPEN = { id: "dspt_demo_open", status: "needs_response", amount: 4900, currency: "usd", fee: 1500, reason: "fraudulent", reason_code: "10.4", evidence_due_at: hrs(31), evidence_editable: true, evidence_locked_reason: null, evidence_submitted_at: null, acceptable: true, buyer: { user_id: "user_demo_jordan", member_id: "mem_demo_014", name: "Jordan L.", username: "jordanl", email: "jordan@example.com" }, payment: { id: "pay_demo_014", amount: 4900, card_brand: "visa", card_last4: "4242", processor: "stripe" }, product_id: "prod_demo_monthly", variant_id: null, created_at: daysAgo(2), updated_at: daysAgo(1), account_id: "biz_demo" };
const DISPUTE_URGENT = { ...DISPUTE_OPEN, id: "dspt_demo_urgent", status: "warning_needs_response", amount: 9900, fee: 1500, reason: "unrecognized", reason_code: "13.1", evidence_due_at: hrs(7), buyer: { ...DISPUTE_OPEN.buyer, name: "Sam O.", username: "samo", email: "sam@example.com" }, payment: { id: "pay_demo_027", amount: 9900, card_brand: "mastercard", card_last4: "5555", processor: "stripe" } };
const ALERT_EARLY = { id: "dspa_demo_early", type: "early_fraud_warning", source: "ethoca", reason: "fraudulent", amount: 4900, currency: "usd", card_brand: "visa", fee: 2900, auto_refunded: false, payment_id: "pay_demo_031", product_id: "prod_demo_monthly", reported_at: daysAgo(0), transaction_at: daysAgo(0), account_id: "biz_demo" };
const DASHBOARD = { company: { id: "biz_demo", title: "Northside Trading" }, protected_revenue_cents: 184700, dispute_win_rate: 2 / 3, disputes_won: 2, disputes_lost: 1, disputes_prevented: 1, open_disputes: [DISPUTE_URGENT, DISPUTE_OPEN], alerts: [ALERT_EARLY], waivers: WAIVERS, waivers_total: 4, settings: { discord_webhook_set: false, telegram_enabled: true, alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true } }, plan: "pro", limits: { plan: "pro", members: Infinity, packetPreviews: Infinity, packets: Infinity, alerts: true, csv: false, customTemplates: false, auditTrail: false, analytics: false }, activation: { synced: 1, list_ok: true, reason: null, listed_ids: ["exp_demo"] } };

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
  await page.route("**/api/**", async (route) => {
    const url = route.request().url();
    const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.includes("/api/dashboard/biz_demo/waivers")) return json({ waivers: WAIVERS, next_cursor: null, total: 4 });
    if (url.includes("/api/dashboard/biz_demo")) return json(DASHBOARD);
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not_found" }) });
  });
  return { ctx, page, errors };
}
// (a) landing counters section
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/", { waitUntil: "networkidle", timeout: 30000 });
  await page.evaluate(() => {
    const h = [...document.querySelectorAll("h2")].find((e) => e.textContent.includes("Protected revenue, counted honestly"));
    h?.scrollIntoView({ block: "start" });
    window.scrollBy(0, -80);
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, "g-landing-counters.png") });
  console.log("counters errors:", errors);
  await ctx.close();
}
// (b) dashboard waiver log, corrected mock
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/dashboard/biz_demo", { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    document.querySelector('section[aria-label="Waiver log"]')?.scrollIntoView({ block: "start" });
    window.scrollBy(0, -70);
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, "g-dashboard-waivers2.png") });
  console.log("waivers2 errors:", errors);
  await ctx.close();
}
await browser.close();
console.log("DONE");

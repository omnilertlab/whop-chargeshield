// ChargeShield gallery captures — local vite preview (:4173) serving dist/,
// which is SHA-256 identical to the live Worker build (verified 2026-12-06:
// live index-B7ExswXd.js 4ebfacfa… = dist bytes; live CSS 432658a1… = dist).
// Live routes / /demo /experiences/:id /dashboard/:id /packet all curl 200,
// but headless Chromium in this VM cannot reach the live host (same egress
// block QA hit in QA_REPORT.md §4), so shots come from the identical local
// build. /api/* is mocked from src/client/lib/demo.ts fixtures (Policy v1.2,
// sha256:9f2c…, $1,847 protected, 67% win rate, 4 waivers, Jordan L. $49).
// Usage: (vite preview running on :4173) node gallery/capture_gallery.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("creative/gallery/raw");
fs.mkdirSync(OUT, { recursive: true });
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://localhost:4173";

const now = Date.now();
const hrs = (h) => new Date(now + h * 3600 * 1000).toISOString();
const daysAgo = (n) => new Date(now - n * 86400 * 1000).toISOString();
const POLICY = {
  version: "v1.2",
  hash: "sha256:9f2c41ab77e0d3b5c8a1f6e2d904b7c5a3d1f8e6b2c409d7a5f1e3c8b6a4d2",
  title: "ChargeShield Member Terms & Refund Policy",
  text: "CHARGESHIELD MEMBER TERMS & REFUND POLICY (v1.2)",
};
const WAIVER = { id: "wv_demo1", user_id: "user_demo_alex", member_display: "Alex M.", member_email: "alex@example.com", membership_id: "mem_demo_001", experience_id: "exp_demo", company_id: "biz_demo", policy_version: "v1.2", policy_hash: POLICY.hash, status: "signed", accepted_at: daysAgo(18), created_at: daysAgo(18) };
const DISPUTE_OPEN = { id: "dspt_demo_open", status: "needs_response", amount: 4900, currency: "usd", fee: 1500, reason: "fraudulent", reason_code: "10.4", evidence_due_at: hrs(31), evidence_editable: true, evidence_locked_reason: null, evidence_submitted_at: null, acceptable: true, buyer: { user_id: "user_demo_jordan", member_id: "mem_demo_014", name: "Jordan L.", username: "jordanl", email: "jordan@example.com" }, payment: { id: "pay_demo_014", amount: 4900, card_brand: "visa", card_last4: "4242", processor: "stripe" }, product_id: "prod_demo_monthly", variant_id: null, created_at: daysAgo(2), updated_at: daysAgo(1), account_id: "biz_demo" };
const DISPUTE_URGENT = { ...DISPUTE_OPEN, id: "dspt_demo_urgent", status: "warning_needs_response", amount: 9900, fee: 1500, reason: "unrecognized", reason_code: "13.1", evidence_due_at: hrs(7), buyer: { ...DISPUTE_OPEN.buyer, name: "Sam O.", username: "samo", email: "sam@example.com" }, payment: { id: "pay_demo_027", amount: 9900, card_brand: "mastercard", card_last4: "5555", processor: "stripe" } };
const ALERT_EARLY = { id: "dspa_demo_early", type: "early_fraud_warning", source: "ethoca", reason: "fraudulent", amount: 4900, currency: "usd", card_brand: "visa", fee: 2900, auto_refunded: false, payment_id: "pay_demo_031", product_id: "prod_demo_monthly", reported_at: daysAgo(0), transaction_at: daysAgo(0), account_id: "biz_demo" };
const DASHBOARD = { company: { id: "biz_demo", title: "Northside Trading" }, protected_revenue_cents: 184700, dispute_win_rate: 2 / 3, disputes_won: 2, disputes_lost: 1, disputes_prevented: 1, open_disputes: [DISPUTE_URGENT, DISPUTE_OPEN], alerts: [ALERT_EARLY], waivers: [WAIVER], waivers_total: 4, settings: { discord_webhook_set: false, telegram_enabled: true, alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true } }, plan: "pro", limits: { plan: "pro", members: Infinity, packetPreviews: Infinity, packets: Infinity, alerts: true, csv: false, customTemplates: false, auditTrail: false, analytics: false }, activation: { synced: 1, list_ok: true, reason: null, listed_ids: ["exp_demo"] } };
const EXPERIENCE = { day0: false, company_id: "biz_demo", company_title: "Northside Trading", is_admin: false, policy: POLICY, waiver: null, access_events: [], stats: { waivers_signed: 128, protected_revenue_cents: 184700 } };
const DETAIL = { dispute: DISPUTE_OPEN, evidence: null, waiver: WAIVER };
const PACKET = { dispute: DISPUTE_OPEN, waiver: WAIVER, access_events: [{ id: "ae1", type: "gate_accept", at: daysAgo(18) }, { id: "ae2", type: "content_access", at: daysAgo(12) }], billing: { amount_cents: 4900, paid_at: daysAgo(18), payment_id: "pay_demo_014", card_brand: "visa", card_last4: "4242", processor: "stripe" }, terms: { policy_version: "v1.2", policy_hash: POLICY.hash, text: "Membership renews monthly until cancelled.", refund_policy_disclosure: "Refunds within 7 days.", cancellation_policy_disclosure: "Cancel anytime." }, policy: POLICY };

async function mockApi(page) {
  await page.route("**/api/**", async (route) => {
    const url = route.request().url();
    const method = route.request().method();
    const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.includes("/api/experience/exp_demo/waiver") && method === "POST") return json({ ok: true, waiver: WAIVER });
    if (url.includes("/api/experience/exp_demo/access")) return json({ ok: true });
    if (url.includes("/api/experience/exp_demo")) return json(EXPERIENCE);
    if (url.includes("/disputes/dspt_demo_open/packet")) return json(PACKET);
    if (url.includes("/disputes/dspt_demo_open")) return json(DETAIL);
    if (url.includes("/api/dashboard/biz_demo/waivers")) return json({ waivers: [WAIVER], next_cursor: null, total: 1 });
    if (url.includes("/api/dashboard/biz_demo")) return json(DASHBOARD);
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not_found" }) });
  });
}

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });

async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
  await mockApi(page);
  return { ctx, page, errors };
}

async function shot(page, name, clip) {
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, name), clip });
  console.log("SHOT", name, clip ? JSON.stringify(clip) : "viewport");
}

// 1. Landing hero (top of /)
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/", { waitUntil: "networkidle", timeout: 30000 });
  await shot(page, "g-landing-hero.png");
  // pricing section
  await page.locator("#pricing").scrollIntoViewIfNeeded();
  await shot(page, "g-landing-pricing.png");
  console.log("landing errors:", errors);
  await ctx.close();
}
// 2. Demo waiver tab — sign it (checkbox + Sign & enter) for the payoff state
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/demo", { waitUntil: "networkidle", timeout: 30000 });
  await shot(page, "g-demo-waiver-unsigned.png");
  await page.locator('input[type="checkbox"]').check();
  await page.getByRole("button", { name: /Sign & enter/ }).click();
  await page.waitForTimeout(600);
  await shot(page, "g-demo-waiver-signed.png");
  console.log("demo waiver errors:", errors);
  await ctx.close();
}
// 3. Demo dispute + warning + packet tabs
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/demo", { waitUntil: "networkidle", timeout: 30000 });
  await page.getByRole("tab", { name: "Open dispute" }).click();
  await shot(page, "g-demo-dispute.png");
  await page.getByRole("tab", { name: "Early warning" }).click();
  await shot(page, "g-demo-warning.png");
  await page.getByRole("tab", { name: "Packet preview" }).click();
  await shot(page, "g-demo-packet.png");
  console.log("demo tabs errors:", errors);
  await ctx.close();
}
// 4. Dashboard (mocked): top stats + gauge; open disputes; waiver log
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/dashboard/biz_demo", { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1500);
  await shot(page, "g-dashboard-top.png");
  await page.locator('section[aria-label="Open disputes"]').scrollIntoViewIfNeeded();
  await shot(page, "g-dashboard-disputes.png");
  await page.locator('section[aria-label="Waiver log"]').scrollIntoViewIfNeeded();
  await shot(page, "g-dashboard-waivers.png");
  console.log("dashboard errors:", errors);
  await ctx.close();
}
// 5. Packet page (mocked)
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/dashboard/biz_demo/disputes/dspt_demo_open", { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1200);
  await shot(page, "g-packet.png");
  console.log("packet errors:", errors);
  await ctx.close();
}
// 6. Experience gate (mocked, unmapped-safe shape)
{
  const { ctx, page, errors } = await newPage();
  await page.goto(LOCAL + "/experiences/exp_demo", { waitUntil: "networkidle", timeout: 30000 });
  await shot(page, "g-experience.png");
  console.log("experience errors:", errors);
  await ctx.close();
}
await browser.close();
console.log("DONE");

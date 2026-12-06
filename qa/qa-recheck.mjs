// ChargeShield QA screenshots — local headless Playwright (NOT the live browser).
// Serves dist/ via `vite preview` on :4173 with /api/* mocked from the demo
// fixtures; also screenshots the LIVE worker landing + demo (no API needed).
// Usage: node qa/qa-shots.mjs [local|live|all]
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("qa");
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://localhost:4173";
const LIVE = "https://chargeshield.yazduniaca.workers.dev";

const now = Date.now();
const hrs = (h) => new Date(now + h * 3600 * 1000).toISOString();
const daysAgo = (n) => new Date(now - n * 86400 * 1000).toISOString();

const POLICY = {
  version: "1.0.0",
  hash: "sha256:9f2c41ab77e0d3b5c8a1f6e2d904b7c5a3d1f8e6b2c409d7a5f1e3c8b6a4d2",
  title: "ChargeShield Member Terms & Refund Policy",
  text: "CHARGESHIELD MEMBER TERMS & REFUND POLICY (v1.0.0)\n\n1. ACCESS. By signing, you confirm you are joining this community to access its digital content, courses, channels, and materials.\n\n2. DIGITAL GOODS. Content is delivered digitally and is consumable on first access.\n\n3. REFUND POLICY. Refund requests must be made within 7 days of purchase and are reviewed case by case.",
};
const WAIVER = { id: "wv_demo1", user_id: "user_demo_alex", member_display: "Alex M.", member_email: "alex@example.com", membership_id: "mem_demo_001", experience_id: "exp_demo", company_id: "biz_demo", policy_version: "1.0.0", policy_hash: POLICY.hash, status: "signed", accepted_at: daysAgo(18), created_at: daysAgo(18) };
const DISPUTE_OPEN = { id: "dspt_demo_open", status: "needs_response", amount: 4900, currency: "usd", fee: 1500, reason: "fraudulent", reason_code: "10.4", evidence_due_at: hrs(31), evidence_editable: true, evidence_locked_reason: null, evidence_submitted_at: null, acceptable: true, buyer: { user_id: "user_demo_jordan", member_id: "mem_demo_014", name: "Jordan L.", username: "jordanl", email: "jordan@example.com" }, payment: { id: "pay_demo_014", amount: 4900, card_brand: "visa", card_last4: "4242", processor: "stripe" }, product_id: "prod_demo_monthly", variant_id: null, created_at: daysAgo(2), updated_at: daysAgo(1), account_id: "biz_demo" };
const DISPUTE_URGENT = { ...DISPUTE_OPEN, id: "dspt_demo_urgent", status: "warning_needs_response", amount: 9900, fee: 1500, reason: "unrecognized", reason_code: "13.1", evidence_due_at: hrs(7), buyer: { ...DISPUTE_OPEN.buyer, name: "Sam O.", username: "samo", email: "sam@example.com" }, payment: { id: "pay_demo_027", amount: 9900, card_brand: "mastercard", card_last4: "5555", processor: "stripe" } };
const ALERT_EARLY = { id: "dspa_demo_early", type: "early_fraud_warning", source: "ethoca", reason: "fraudulent", amount: 4900, currency: "usd", card_brand: "visa", fee: 2900, auto_refunded: false, payment_id: "pay_demo_031", product_id: "prod_demo_monthly", reported_at: daysAgo(0), transaction_at: daysAgo(0), account_id: "biz_demo" };

const EXPERIENCE = { day0: false, company_id: "biz_demo", company_title: "Northside Trading", is_admin: false, policy: POLICY, waiver: null, access_events: [], stats: { waivers_signed: 128, protected_revenue_cents: 184700 } };
const DASHBOARD = { company: { id: "biz_demo", title: "Northside Trading" }, protected_revenue_cents: 184700, dispute_win_rate: 2 / 3, disputes_won: 2, disputes_lost: 1, disputes_prevented: 1, open_disputes: [DISPUTE_URGENT, DISPUTE_OPEN], alerts: [ALERT_EARLY], waivers: [WAIVER], waivers_total: 4, settings: { discord_webhook_set: false, telegram_enabled: true, alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true, deadline_reminder_hours: [72, 24, 6] } }, plan: "pro", limits: { plan: "pro", members: Infinity, packetPreviews: Infinity, packets: Infinity, alerts: true, csv: false, customTemplates: false, auditTrail: false, analytics: false }, activation: { synced: 1, list_ok: true, reason: null, listed_ids: ["exp_demo"] } };
const DETAIL = { dispute: DISPUTE_OPEN, evidence: null, waiver: WAIVER };
const PACKET = { dispute: DISPUTE_OPEN, waiver: WAIVER, access_events: [{ id: "ae1", type: "gate_accept", at: daysAgo(18) }, { id: "ae2", type: "content_access", at: daysAgo(12) }], billing: { amount_cents: 4900, paid_at: daysAgo(18), payment_id: "pay_demo_014", card_brand: "visa", card_last4: "4242", processor: "stripe" }, terms: { policy_version: "1.0.0", policy_hash: POLICY.hash, text: "Membership renews monthly until cancelled.", refund_policy_disclosure: "Refunds within 7 days.", cancellation_policy_disclosure: "Cancel anytime." }, policy: POLICY };

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "390x844", width: 390, height: 844 },
];

const PAGES = [
  { slug: "landing", path: "/" },
  { slug: "demo", path: "/demo" },
  { slug: "experience", path: "/experiences/exp_demo" },
  { slug: "dashboard", path: "/dashboard/biz_demo" },
  { slug: "packet", path: "/dashboard/biz_demo/disputes/dspt_demo_open" },
];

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

async function shot(browser, base, page_def, vp, theme, tag) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  const apiCalls = [];
  page.on("request", (r) => { if (r.url().includes("/api/")) apiCalls.push(`${r.method()} ${new URL(r.url()).pathname} -> pending`); });
  await page.addInitScript((t) => { try { localStorage.setItem("chargeshield-theme", t); } catch {} }, theme);
  if (base === LOCAL) await mockApi(page);
  await page.goto(base + page_def.path, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1200); // let countdowns tick + animations settle
  const metrics = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    theme: document.documentElement.getAttribute("data-theme"),
    h1: document.querySelector("h1")?.textContent?.trim() ?? null,
    bodyText: document.body.innerText.slice(0, 400),
    emDashCount: (document.body.innerText.match(/\u2014/g) || []).length,
  }));
  const file = `cs-recheck-${page_def.slug}-${vp.name}-${theme}${tag ? "-" + tag : ""}.png`;
  await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  const res = { file, page: page_def.slug, viewport: vp.name, theme, overflowX: metrics.overflowX, scrollW: metrics.scrollW, innerW: metrics.innerW, appliedTheme: metrics.theme, h1: metrics.h1, consoleErrors: errors, apiCalls, emDashCount: metrics.emDashCount };
  await ctx.close();
  return res;
}

async function themeToggleCheck(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
  if (base === LOCAL) await mockApi(page);
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  // TopNav toggle: button with aria-label or title mentioning theme; fall back to any button containing Sun/Moon svg
  const btn = page.locator('button[aria-label*="heme" i], button[title*="heme" i]').first();
  let clicked = false, after = before;
  if (await btn.count()) { await btn.click(); await page.waitForTimeout(400); after = await page.evaluate(() => document.documentElement.getAttribute("data-theme")); clicked = true; }
  await ctx.close();
  return { before, after, clicked, toggled: clicked && before !== after };
}

const mode = process.argv[2] || "all";
const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });
const results = [];
try {
  if (mode === "local" || mode === "all") {
    for (const p of PAGES) for (const vp of VIEWPORTS) for (const theme of ["dark", "light"]) {
      results.push(await shot(browser, LOCAL, p, vp, theme, "local"));
      console.log("LOCAL", results[results.length - 1].file, "overflowX:", results[results.length - 1].overflowX, "errors:", results[results.length - 1].consoleErrors.length, "emDash:", results[results.length - 1].emDashCount);
    }
    console.log("THEME-TOGGLE-LOCAL", JSON.stringify(await themeToggleCheck(browser, LOCAL)));
  }
  if (mode === "live" || mode === "all") {
    for (const p of PAGES.slice(0, 2)) for (const vp of VIEWPORTS) for (const theme of ["dark", "light"]) {
      results.push(await shot(browser, LIVE, p, vp, theme, "live"));
      console.log("LIVE", results[results.length - 1].file, "overflowX:", results[results.length - 1].overflowX, "errors:", results[results.length - 1].consoleErrors.length);
    }
    console.log("THEME-TOGGLE-LIVE", JSON.stringify(await themeToggleCheck(browser, LIVE)));
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(OUT, "qa-recheck-results.json"), JSON.stringify(results, null, 2));
console.log("DONE", results.length, "screenshots");

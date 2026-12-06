// Supplement: empty dashboard (honest empty states, null win-rate) + UpgradeModal
// with annual pricing, at 1440 dark/light and 390 dark.
import { chromium } from "playwright-core";
import path from "node:path";

const OUT = path.resolve("qa");
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://127.0.0.1:4173";

const EMPTY_DASH = { company: { id: "biz_empty", title: "Empty Hub" }, protected_revenue_cents: 0, dispute_win_rate: null, disputes_won: 0, disputes_lost: 0, disputes_prevented: 0, open_disputes: [], alerts: [], waivers: [], waivers_total: 0, settings: { discord_webhook_set: false, telegram_enabled: false, alert_prefs: { dispute_alerts_enabled: false, dispute_created_enabled: true, deadline_reminder_hours: [24] } }, plan: "free", limits: { plan: "free", members: 50, packetPreviews: 1, packets: 0, alerts: false, csv: false, customTemplates: false, auditTrail: false, analytics: false }, activation: { synced: 0, list_ok: false, reason: "Whop API key is not configured.", listed_ids: [] } };

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });
const out = [];
try {
  for (const [theme, vp] of [["dark", { width: 1440, height: 900 }], ["light", { width: 1440, height: 900 }], ["dark", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/api/dashboard/biz_empty/waivers")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ waivers: [], next_cursor: null, total: 0 }) });
      if (url.includes("/api/dashboard/biz_empty")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_DASH) });
      return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
    });
    await page.addInitScript((t) => { try { localStorage.setItem("chargeshield-theme", t); } catch {} }, theme);
    await page.goto(LOCAL + "/dashboard/biz_empty", { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    const m = await page.evaluate(() => ({ overflowX: document.documentElement.scrollWidth > window.innerWidth, gaugeText: document.body.innerText.includes("null until your first dispute") }));
    await page.screenshot({ path: path.join(OUT, `cs-dashboard-empty-${vp.width}x${vp.height}-${theme}-local.png`), fullPage: true });
    // Open the UpgradeModal via the Scale-gated CSV export button
    await page.locator("text=Export CSV").first().click();
    await page.waitForTimeout(600);
    const modal = await page.evaluate(() => ({ visible: !!document.querySelector('[role="dialog"]'), text: document.querySelector('[role="dialog"]')?.innerText?.slice(0, 500) ?? null }));
    await page.screenshot({ path: path.join(OUT, `cs-upgrademodal-${vp.width}x${vp.height}-${theme}-local.png`), fullPage: false });
    out.push({ theme, vp, emptyOverflowX: m.overflowX, gaugeNullLine: m.gaugeText, consoleErrors: errors, modal });
    console.log(JSON.stringify(out[out.length - 1], null, 2));
    await ctx.close();
  }
} finally { await browser.close(); }
console.log("DONE supplement");

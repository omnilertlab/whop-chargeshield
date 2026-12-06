// Re-capture: demo waiver tab, signed state, scrolled to top (the first
// signed capture had focus-scrolled ~100px, cutting the card headers).
import { chromium } from "playwright-core";
import path from "node:path";

const OUT = path.resolve("creative/gallery/raw");
const CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LOCAL = "http://localhost:4173";
const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--no-proxy-server"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
await page.goto(LOCAL + "/demo", { waitUntil: "networkidle", timeout: 30000 });
await page.locator('input[type="checkbox"]').check();
await page.getByRole("button", { name: /Sign & enter/ }).click();
await page.waitForTimeout(600);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT, "g-demo-waiver-signed2.png") });
const m = await page.evaluate(() => {
  const all = [...document.querySelectorAll("h2")];
  const pos = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), bottom: Math.round(r.bottom) }; };
  const title = all.find((e) => e.textContent.includes("Refund & Access Policy"));
  const signed = [...document.querySelectorAll("p")].find((e) => e.textContent.trim().startsWith("Waiver signed"));
  const seller = all.find((e) => e.textContent.includes("What the seller sees"));
  return { title: title && pos(title), seller: seller && pos(seller), signed: signed && pos(signed), scrollY: window.scrollY };
});
console.log(JSON.stringify(m, null, 2));
await browser.close();
console.log("DONE");

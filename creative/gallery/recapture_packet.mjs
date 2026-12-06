// Re-capture: demo packet tab, full page (the packet card runs below the
// 900px fold; the first capture only showed sections 1-2).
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
await page.getByRole("tab", { name: "Packet preview" }).click();
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(OUT, "g-demo-packet-full.png"), fullPage: true });
// measure the packet card + section offsets in CSS px for the composer
const m = await page.evaluate(() => {
  const h = (sel, txt) => {
    const els = [...document.querySelectorAll(sel)];
    const el = txt ? els.find((e) => e.textContent.includes(txt)) : els[0];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top + window.scrollY), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height) };
  };
  return {
    packetCard: h("h2", "Evidence packet preview"),
    section3: h("h3", "Access-activity log"),
    section2: h("h3", "Signed waiver"),
    pageHeight: document.body.scrollHeight,
  };
});
console.log(JSON.stringify(m, null, 2));
await browser.close();
console.log("DONE");

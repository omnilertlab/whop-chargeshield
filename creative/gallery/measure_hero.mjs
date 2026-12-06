import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome", args: ["--no-sandbox", "--no-proxy-server"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem("chargeshield-theme", "dark"); } catch {} });
await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const m = await page.evaluate(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; };
  const h1 = document.querySelector("h1");
  const ps = [...document.querySelectorAll("p")];
  const sub = ps.find((p) => p.textContent.includes("gates your hub"));
  const fee = ps.find((p) => p.textContent.includes("$15/dispute fee"));
  const btn = [...document.querySelectorAll("button, a")].find((e) => e.textContent.includes("See the live demo"));
  const steps = document.querySelector("h2") && [...document.querySelectorAll("h2")].find((e) => e.textContent.includes("The gate"));
  return { h1: r(h1), sub: r(sub), fee: r(fee), btn: r(btn), step1: r(steps) };
});
console.log(JSON.stringify(m, null, 2));
await browser.close();

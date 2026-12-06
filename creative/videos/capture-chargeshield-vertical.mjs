// ChargeShield 45s intro + 15s ad hook — VERTICAL capture script (Playwright, $0).
// Same beats as capture-chargeshield.mjs, recorded at a 608x1080 viewport so the
// vertical cut shows the responsive mobile UI unclipped. PulseKeep proved a
// centre crop of the 1920px desktop frame clips the content column — never crop.
//
// DO NOT RUN until parent sends "QA passed".
// Run from apps/chargeshield:  node creative/videos/capture-chargeshield-vertical.mjs
// Requires the local CONNECT relay on 127.0.0.1:18080 (see qa/relay.mjs).
//
// Takes (all 608x1080, 25 fps VP9 webm):
//   take1v-problem.webm, take2v-waiver.webm, take3v-warning.webm, take4v-packet.webm
// Same interactions as desktop; mobile tab label / stacking may differ —
// selectors use accessible roles/labels, verified in Demo.tsx / Landing.tsx.
// The 15s vertical ad hook is a re-cut of take1v + take2v + the FFmpeg end card.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const OUT = "/home/hatch/workspace/whop-studio/apps/chargeshield/creative/videos/capture";
fs.mkdirSync(OUT, { recursive: true });
const BASE = "https://chargeshield.yazduniaca.workers.dev";
const PROXY = { server: "http://127.0.0.1:18080" };

const t0 = Date.now();
const log = (label) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s] ${label}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function smoothScroll(page, y) {
  await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: "smooth" }), y);
  await sleep(800);
}

const browser = await chromium.launch({ proxy: PROXY });

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 608, height: 1080 },
    colorScheme: "dark",
    isMobile: true,
    recordVideo: { dir: OUT, size: { width: 608, height: 1080 } },
  });
  const page = await ctx.newPage();
  return { ctx, page };
}
async function saveTake(ctx, page, name) {
  const v = await page.video().path();
  await ctx.close();
  fs.renameSync(v, `${OUT}/${name}`);
  log(`${name} saved`);
}

// ---- Take 1v: the problem (landing, mobile) -------------------------------
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(2000);
  log("take1v: landing hero held");
  await smoothScroll(page, 900);
  log("take1v: fee strip in view");
  await sleep(2500);
  await smoothScroll(page, 1700);
  await sleep(2500);
  await saveTake(ctx, page, "take1v-problem.webm");
}

// ---- Take 2v: waiver gate signing (/demo, mobile) --------------------------
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  log("take2v: /demo loaded");
  const box = page.getByLabel(/I have read the refund/);
  await box.scrollIntoViewIfNeeded();
  await sleep(600);
  await box.check();
  log("take2v: policy checkbox checked");
  await sleep(700);
  const sign = page.getByRole("button", { name: "Sign & enter" });
  await sign.scrollIntoViewIfNeeded();
  await sleep(400);
  await sign.click();
  log("take2v: Sign & enter clicked");
  await sleep(9500); // hold signed state (14s beat)
  await saveTake(ctx, page, "take2v-waiver.webm");
}

// ---- Take 3v: early warning + countdown (/demo, mobile) --------------------
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  await page.getByRole("tab", { name: "Early warning" }).click();
  log("take3v: early-warning tab");
  await sleep(4500); // hold alert row (12s beat)
  await page.getByRole("tab", { name: "Open dispute" }).click();
  log("take3v: open-dispute tab");
  await sleep(6000); // hold countdowns ticking (12s beat)
  await saveTake(ctx, page, "take3v-warning.webm");
}

// ---- Take 4v: evidence packet (/demo, mobile) ------------------------------
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  await page.getByRole("tab", { name: "Packet preview" }).click();
  log("take4v: packet tab");
  await sleep(2000);
  await smoothScroll(page, 600);
  await sleep(2000);
  await smoothScroll(page, 0);
  await sleep(2000);
  await saveTake(ctx, page, "take4v-packet.webm");
}

await browser.close();
log("ALL VERTICAL TAKES DONE");

// ChargeShield 45s intro + 15s ad hook — DESKTOP capture script (Playwright, $0).
// Records live takes of https://chargeshield.yazduniaca.workers.dev (real UI,
// labelled sample data on /demo). DO NOT RUN until parent sends "QA passed"
// (video must show the FINAL UI).
//
// Run from apps/chargeshield (so @playwright/test resolves):
//   node creative/videos/capture-chargeshield.mjs
// Requires the local CONNECT relay on 127.0.0.1:18080 (see qa/relay.mjs):
//   node ~/workspace/whop-studio/qa/relay.mjs &
//   curl -x http://127.0.0.1:18080 https://chargeshield.yazduniaca.workers.dev/demo  # expect 200
//
// Adapted from the proven PulseKeep capture-video.mjs (same relay, same
// recordVideo pattern). Takes (all 1920x1080, 25 fps VP9 webm):
//   take1-problem.webm — / landing: hero + $15/$29/1% fee strip + protected revenue
//   take2-waiver.webm  — /demo "Waiver signing": check box -> "Sign & enter" -> signed proof
//   take3-warning.webm — /demo "Early warning" + "Open dispute": alert row + live countdowns
//   take4-packet.webm  — /demo "Packet preview": evidence packet scroll + hold
// The 15s ad hook is a re-cut of take1 + take2 + the FFmpeg end card — no extra takes.
// Each take starts with ~1 s of black/loading; trims in assembly cut it out.
// Dark theme is the default (localStorage chargeshield-theme unset in a fresh
// context -> prefers-color-scheme; headless Chromium defaults to dark here —
// verify on first frames; if light, set colorScheme: "dark" on the context).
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
    viewport: { width: 1920, height: 1080 },
    colorScheme: "dark",
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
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

// ---- Take 1: the problem (landing) ---------------------------------------
// Hero headline (verified copy): "Every member signs before they access.
// Every dispute arrives with its proof already built." Fee strip (verified):
// "$15/dispute fee · $29/early-alert fee · 1% dispute-rate threshold".
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(2000); // hold hero
  log("take1: landing hero held");
  await smoothScroll(page, 700); // fee strip / protected-revenue section
  log("take1: fee strip in view");
  await sleep(2500);
  await smoothScroll(page, 1400); // protected-revenue counter ($1,847 sample)
  await sleep(2500);
  await saveTake(ctx, page, "take1-problem.webm");
}

// ---- Take 2: waiver gate signing (/demo) ----------------------------------
// Tab "Waiver signing": checkbox "I have read the refund & access policy
// above and I accept it." -> button "Sign & enter" -> "Waiver signed" +
// "Your access is logged as proof". Slow typing not needed; the click is the
// beat. Hold the signed state so the caption can land.
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  log("take2: /demo loaded (waiver tab is default)");
  const box = page.getByLabel(/I have read the refund/);
  await box.scrollIntoViewIfNeeded();
  await sleep(600);
  await box.check();
  log("take2: policy checkbox checked");
  await sleep(700);
  const sign = page.getByRole("button", { name: "Sign & enter" });
  await sign.scrollIntoViewIfNeeded();
  await sleep(400);
  await sign.click();
  log("take2: Sign & enter clicked");
  await sleep(9500); // hold "Waiver signed" + access-logged note (14s beat)
  await saveTake(ctx, page, "take2-waiver.webm");
}

// ---- Take 3: early warning + countdown (/demo) ----------------------------
// "Early warning" tab: Ethoca early-fraud-warning alert row ($49, $29 fee).
// Then "Open dispute" tab: urgent dispute (Sam O., $99, ~7h countdown, rose
// under 24h) + open dispute (Jordan L., $49, ~31h countdown). Countdowns tick
// live at 1s — the take shows them moving, which is the point.
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  await page.getByRole("tab", { name: "Early warning" }).click();
  log("take3: early-warning tab");
  await sleep(4500); // hold alert row (12s beat)
  await page.getByRole("tab", { name: "Open dispute" }).click();
  log("take3: open-dispute tab");
  await sleep(6000); // hold countdowns ticking (12s beat)
  await saveTake(ctx, page, "take3-warning.webm");
}

// ---- Take 4: evidence packet (/demo) --------------------------------------
// "Packet preview" tab: EvidencePacket bundle (dispute summary, signed waiver,
// access-activity log, billing receipt, terms + policy). Slow scroll down the
// bundle, hold on the waiver + access-log section.
{
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/demo`, { waitUntil: "networkidle", timeout: 60000 });
  await sleep(1500);
  await page.getByRole("tab", { name: "Packet preview" }).click();
  log("take4: packet tab");
  await sleep(2000);
  await smoothScroll(page, 500);
  await sleep(2000);
  await smoothScroll(page, 0);
  await sleep(2000); // hold top of packet
  await saveTake(ctx, page, "take4-packet.webm");
}

await browser.close();
log("ALL DESKTOP TAKES DONE");

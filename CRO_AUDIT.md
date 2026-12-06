# ChargeShield — 360° Pre-Submission Audit (Stage 4, v2.2 pipeline)

**Date:** 2026-12-06 · **Auditor role:** Audit Gate (360° pre-submission audit — shipshape 3-way + CRO + retention)
**Scope:** Live app at `https://chargeshield.yazduniaca.workers.dev` (Worker 0.1.0, D1 `omnilert-chargeshield-db`), local source in `~/workspace/whop-studio/apps/chargeshield/` (`src/client`, `src/server`, `src/worker.ts`, `src/shared/tiers.ts`, `DESIGN_NOTES.md`, `qa/QA_REPORT.md` §1–§8), positioning/spec (`research/chargeshield-validation.md`, `DECISIONS.md` §D11), creative pack (`creative/` — icon + QC, 8-slide gallery + PLAN.md + QC.md, videos + SHOT_LIST.md + VIDEO_NOTES.md).
**Status at audit time:** QA re-verification **PASS** (§8: 77/77 Vitest, all 7 fix items verified). The Whop app **does not exist yet** (`WHOP_APP_ID=app_PENDING`, no API key / webhook secret / Telegram token) — 0 installs, 0 reviews, no store listing exists to audit. **Sessions < 1,000, conversions 0** — every ranking below is by first-principles friction, never by measured lift. No lift % is claimed anywhere in this file.
**Spend:** $0. Audit only — no code, copy, or asset changed. PulseKeep untouched; `~/workspace/whop-studio/CRO_AUDIT.md` untouched.
**Skills loaded:** shipshape (all 3 references), aso, landing-page-conversion-audit, cro, copy-editing, humanizer, onboarding-ux, paywalls, pricing, offers, churn-prevention. Refero NOT attempted (BLOCKED — NO_SUBSCRIPTION). Brand checked against `~/workspace/BRAND_STANDARD.md`.

**How this was audited:** `browser.open` on `/` returned no extractable text (JS SPA — same as the PulseKeep audit), so the audit reads the shipped source (`src/client/pages/Landing.tsx`, `Demo.tsx`, `Dashboard.tsx`, `Experience.tsx`, `DisputePacket.tsx`, `src/client/components/*`, `src/client/lib/demo.ts`, `src/shared/tiers.ts`, `index.html`) plus the QA screenshots inventory in `qa/` (36 + 20 shots, measured 0/56 horizontal overflow, 0/56 console errors) and fresh live curls run in this audit (see §7). Live Whop API paths were **not** re-verified here — they are unverifiable until the app exists (see §8).

**One-line verdict:** the honestest dispute-defense product in the Whop field — the positioning is exactly right, the landing page tells the truth with real numbers, and the security posture is the cleanest of the two studio apps — but a ready buyer currently has **no way to buy it** (every CTA dead-ends at the demo), the habit loop ends the day after install, and the store listing does not exist yet. Nothing here needs a rebuild. Seven fixes, three of them ship-blockers, are the whole job before submission.

---

## 1. Score table — 7 dimensions

| # | Dimension | Score /10 | Headline |
|---|---|---|---|
| 1 | Discovery & Click-Through (first 3 seconds) | **6** | Icon/gallery/video assets all pass; no listing exists, no display line written, no og:image |
| 2 | Storefront & Landing Page Persuasion | **7** | Strongest honest landing in the segment; no install path; hero's second CTA sends buyers to PulseKeep |
| 3 | First-60-Second "Aha Moment" (post-install UX) | **8** | 3 clicks to an interactive signed waiver; the demo has no path out to install |
| 4 | Habit & Addiction Loop (Whop ranking signal) | **4** | Value is event-driven and rare; the gate is once-per-member; no weekly rhythm |
| 5 | Free-to-Paid Conversion & Pricing Power | **6** | "$15 fee pays for a month of Pro" is a superb anchor; conversion triggers are rare events; no Free meter |
| 6 | Organic Viral & Cross-Sell Loop | **5** | Suite link is real but one-way; member-facing gate carries no link; no og:image; no review nudge |
| 7 | New Product & Service Expansion Intelligence | **7** | Correct answer is "no new product yet"; adjacent lanes owned; trigger conditions set |

### 1. Discovery & Click-Through — 6/10

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 1.1 | No store listing exists (`WHOP_APP_ID=app_PENDING`) | There is no title, subtitle, description, rating, or review to audit or rank on. Discovery today is 100% dependent on assets that have never been in front of a store browser. This is a sequencing fact, not an asset flaw — but it means the Discovery score is capped until submission. | No asset fix. Create the app and submit with the display line from 1.2; do not spend anything on distribution before the listing exists. |
| 1.2 | No display line / tagline written anywhere (no LISTING_PREP file for ChargeShield exists) | The closest candidate is the `index.html` meta description — "signed waiver gate, access-activity proof, and early-warning dispute alerts for digital Whop communities" — which is good but was written for SEO, never approved as the store display line. A browser comparing store cards in Finance & Payments learns the category, not the outcome. | At app creation, set the display line to the landing headline's promise in store length: "Signed waivers, access proof, and early-warning dispute alerts for Whop sellers." Keep the name — "ChargeShield" carries the searchable noun ("charge") plus the Shield mark. |
| 1.3 | No `og:image` / `twitter:image` in `index.html` | OG title, description, URL, and `twitter:card=summary` are all present and correct — but with no image, every share of the landing or demo renders as bare text. The icon-512 asset already exists and is the obvious image. | Add `og:image` + `twitter:image` pointing at the hosted `icon-512.png` (or a 1200×630 gallery slide-01 render) in `index.html`. See fix #2. |
| 1.4 | Icon (creative/QC.md) | PASS at every size — 512/192/48 clean, 16px legible (arch + green check read), reversed version clean, Discover-shelf concept mock stands out vs blank neighbours with no invented ratings. The checkmark-inside-Shield is one idea, one accent, zero text. | Nothing. This is the strongest discovery asset. |
| 1.5 | Gallery (8 slides, 1920×1080) + videos (45s intro + 15s hook × 3 aspects) | All 8 slides PASS per-slide QC; story order is the positioning order (gate → proof → warning → command center → packet → protected revenue → pricing); every sample number carries a visible SAMPLE DATA badge; videos are ffprobe-verified (exact 45.00/15.00s, H.264/AAC) with the gauge O-1 inconsistency fixed and re-captured (67% = 2/3, legend now matches). Two documented substitutions, both honest: slide 6 uses the demo packet tab (the live packet page is a mostly-empty stage form — correct app behaviour), and the vertical video's caption c6 overlaps a card's lower text (still readable). | Nothing before submission. After the listing is live, re-check slide 1 against the submitted display line for message match (see §2, 2.1). |

Side-by-side vs the live field (validation doc, 2026-12-06, all pages opened live that day): Recoup leads with AI evidence + auto-submit and pay-per-win, 0 Whop reviews; DisputeIQ is analytics-only at $29.99/mo, 0 reviews; Signer does signatures only, 5.0 (2 reviews); Whop native Resolution Center + Dispute Fighter is the free baseline every seller already has. **No live app leads with the waiver gate.** ChargeShield's differentiation is real — but until the listing exists, no store browser can see it.

### 2. Storefront & Landing Page Persuasion — 7/10

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 2.1 | No install path anywhere on the landing page | Hero CTA is "See the live demo" (`navigate("/demo")`); all three pricing buttons are "Try the demo" / "See Pro in the demo" (`navigate("/demo")`); footer offers only a PulseKeep link and `hi@omnilert.tech`. A ready buyer who has decided has nowhere to go except a demo that itself has no install CTA. This is the single largest conversion leak in the audit — same structural finding as the PulseKeep audit, and it is fully blocked on app creation, not on copy. | Wire the Whop listing URL into TopNav ("Install free"), the hero, and the pricing buttons at app creation. Until then, do not invent a waitlist or a fake install link. See fix #1 (SHIP-BLOCKER). |
| 2.2 | Hero's second CTA is the PulseKeep suite link | The second action a cold visitor sees sends them to a different product (`pulsekeep.yazduniaca.workers.dev`). Cross-sell is legitimate, but in the hero — the highest-intent slot on the page — it competes with the only conversion path the page has (the demo) and leaks the buyer who came for dispute defense. | Move the suite link out of the hero CTA row (keep it in the footer and on the dashboard, where cross-sell belongs). Hero row becomes: primary "See the live demo" + secondary "Install free" (once the URL exists). |
| 2.3 | Headline + subcopy (locked, `Landing.tsx`) | Correct and strong: "Every member signs before they access. Every dispute arrives with its proof already built." — waiver gate + access proof + early warnings, evidence as closer, zero "AI-powered" copy, real numbers ($15/$29/1%) in the first viewport. Message match to the positioning is exact. | Nothing. Do not touch the headline. |
| 2.4 | Pricing section | Clear and honest: Free $0 / Pro $390/yr / Scale $990/yr with annual toggle (saves 2 months, $78/$198), monthly equivalents in the modal, "One $15 dispute fee pays for a month of Pro" — the best price anchor in either studio app. "Billed through Whop; cancel anytime." is real copy. Weaknesses: the "Most popular" badge on Pro is the classic template pattern (QA V-3, recorded as a deliberate choice — it is the real default tier, so it stays, but it is the one template-shaped element on the page); plan blurbs are feature-led ("Full dispute defense for growing hubs") rather than buyer-led (no "for you if…" line). | Leave the badge. Add one buyer-line per tier blurb at the next copy pass (e.g. Pro: "for hubs with paying members and a first dispute already behind them") — POST-SHIP, low priority. |
| 2.5 | FAQ ("Questions, answered plainly") | Six questions, all answered in plain language with real numbers, including the honest "No. ChargeShield assembles the evidence… It never writes AI letters or claims a win rate it cannot prove." This is the page's strongest trust element. | Nothing. |
| 2.6 | Protected-revenue counter concept | Honest by construction: "counted from real signed waivers and real payments, never estimated", sample data badged, $1,847 / 67% / 4 waivers labelled. The definition line ("membership revenue covered by a signed waiver") is exactly the pre-mortem's dollar-priced risk story. | Nothing. |
| 2.7 | No social proof (structural) | 0 installs, 0 reviews — the page cannot show any, and correctly shows none. The FAQ + real-numbers-up-front strategy is the right substitute for now. | No asset fix. Sequencing: the Day-1 launch plan (first 10 hubs, review nudge after the first prevented dispute or first won dispute) is the only lever. |

### 3. First-60-Second "Aha Moment" — 8/10

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 3.1 | Demo path: landing → "See the live demo" → waiver tab → sign | 3 clicks to the first value, and the value is interactive: the visitor checks a box, clicks "Sign & enter", and sees "Waiver signed" with timestamp + policy version + hash, plus "What the seller sees" updating in the same view. The demo defaults to the waiver tab — the lead feature first, not the packet. This is the best aha in either studio app. | Nothing. |
| 3.2 | Demo has no path out to install | The demo ends with an EmptyState — "This is sample data… Connect ChargeShield to your Whop hub…" — with no button at all. A visitor who just signed a waiver and understood the product in 60 seconds is given nothing to do next. | Add the install CTA to the demo footer once the listing URL exists (same fix as 2.1). |
| 3.3 | Experience gate (member view) | One checkbox + one button ("Sign & enter"), policy version + hash visible, signed state shows timestamp + access log, Day-0 safe on unmapped ids (default policy, no error, no setup card). A member understands the ask in under a minute. | Nothing. |
| 3.4 | Dashboard first run (seller view) | Honest empty states everywhere ("No disputes yet — your signed waivers are already building your next evidence packet", gauge "—" with "Win rate appears after your first dispute is decided"). But there is no ordered next step: a new seller sees empty states and must discover on their own that they should set a policy, connect Discord, and get members to sign. | Add a 3-step getting-started checklist on the empty dashboard (set policy → connect Discord webhook → first member signs). See fix #5 (POST-SHIP). |

### 4. Habit & Addiction Loop — 4/10 (weakest dimension)

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 4.1 | The value is event-driven and rare | The pre-mortem names it: chargebacks are rare, and Whop native half-solves them free. The seller's return triggers are: a member joins (waiver log +1), an alert fires (rare), a dispute lands (rare). Between events there is nothing to come back for. The waiver gate is the "daily-use feature" — but a gate is used once per member, by the member, not daily by the seller. | Do not pretend the loop is daily. Build the weekly rhythm instead (see 4.2). |
| 4.2 | No weekly rhythm, no return trigger | No weekly digest, no "this week" strip, no protected-revenue growth story surfaced on return. The dashboard shows a snapshot, not a trend — a seller returning after a month sees the same screen with bigger numbers and no reason the return mattered. | Add a "This week" strip to the dashboard (waivers signed this week, protected-revenue change, open deadlines) — on-open, no cron needed — and, once the parent approves a trigger (quota 1/5 used), a weekly protected-revenue digest. See fix #6 (POST-SHIP). |
| 4.3 | Early warnings are the best loop element — and they are Pro-gated | The one feature that creates a return habit (an alert lands, the seller opens the dashboard, the countdown ticks) is behind Pro, so Free users never experience the loop that would convert them. This is correct pricing (alerts are the paid value) but it means the Free habit loop is only the waiver log growing. | Accept the trade-off. Do not ungate alerts. The Free loop is the waiver log + protected-revenue counter — make the counter visible on return (see 4.2). |
| 4.4 | No review / referral nudge tied to a loop moment | There is no prompt after a prevented dispute ("your first prevented dispute — leave a review") or after the first won dispute. The loop's highest-emotion moments pass without asking for anything. | POST-SHIP, after the first real prevented/won dispute exists: add a one-line review nudge on the dashboard when `disputes_prevented + disputes_won` first becomes ≥ 1. Do not build it before there is a real event to trigger on. |

### 5. Free-to-Paid Conversion & Pricing Power — 6/10

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 5.1 | Conversion triggers are rare-event-gated | The three upgrade triggers are: the 51st member (hard cap — good, but a hub takes time to reach 50 members), the first real dispute (packet upload + alerts are Pro — the highest-intent moment in the product, good), and wanting alerts before any dispute exists (weak — a seller who has never been hurt will not pay $39/mo for alerts about an event that has not happened). The pre-mortem's $0 mechanics apply directly here. | No pricing change. The mitigation is the Free meter (5.2) + the weekly strip (4.2): make the evidence base visible so the upgrade pitch "your next dispute is already half-won" is concrete, not hypothetical. |
| 5.2 | No Free usage meter anywhere | The dashboard shows "Signed waivers: N" but never "N of 50 members" and never the packet-preview state. A Free seller discovers the cap only when the 51st member is refused — the worst moment to learn about a limit. | Show "X / 50 members" on the Signed waivers stat and a packet-preview line on the packet page. See fix #4 (POST-SHIP). |
| 5.3 | The "1 sample packet preview" cap is defined but unenforced and ambiguous | `TIERS.free.packetPreviews: 1` and `canGeneratePacket()` exist in `src/shared/tiers.ts`, but `canGeneratePacket` has **zero callers** anywhere in `src/` — the packet page gates only on `canUploadEvidence` (Pro/Scale) for stage/submit/accept, and renders the bundle for any plan. Meanwhile the landing FAQ says "you can preview one sample evidence packet" — "sample" reads as the demo sample, not the seller's own dispute. A Free seller cannot tell whether their one preview is their own packet or the demo's. | Decide one way and write it down: either enforce the 1-preview cap (server-side count, surfaced in the meter from 5.2) or drop the "1" from the copy and let Free render its own packets read-only (stage/submit stay Pro). Do not leave a stated limit that nothing enforces. Fold into fix #4. |
| 5.4 | Upgrade modal (paywall) | Excellent: reason-specific ("Instant dispute alerts on Discord and Telegram are a Pro feature, so a $15 dispute never surprises you after the deadline"), annual default with "save $78/yr" / "save $198/yr", Escape + backdrop + "Not now" escape hatch, "Billed through Whop. Cancel anytime: you keep your signed waivers and dispute history." No dark patterns, no guilt copy. Triggered from the exact moment of need (402 on CSV, 402 on packet upload, Pro-gated alert settings). | Nothing. |
| 5.5 | Pricing structure | Pro $39/mo ($390/yr) vs Scale $99/mo ($990/yr): 2.5× jump buys CSV + analytics + custom templates + multi-admin audit trail. The jump is feature-anchored but there is no "which plan is right for me" guidance beyond the blurbs, and no trial. Flat-fee (not per-dispute) is the right metric — it does not punish the seller for the event the product exists to handle. No money-back guarantee is stated (outcomes depend on banks, so a win guarantee would be dishonest — correctly absent). | Nothing before submission. A 7-day Pro trial is a POST-SHIP test candidate, not a pre-ship change — it needs the Whop checkout to exist first. |

### 6. Organic Viral & Cross-Sell Loop — 5/10

| # | Element | Failure mode | Exact fix |
|---|---|---|---|
| 6.1 | Suite cross-link is real but one-way | ChargeShield links to PulseKeep on the landing hero, footer, and dashboard header. The PulseKeep-side link waits until after PulseKeep's review (FREEZE — correctly not touched). Until PulseKeep links back, the loop is one-directional and, worse, the hero placement (see 2.2) leaks buyers outward. | Move the hero suite link (2.2); keep footer + dashboard links. Revisit once PulseKeep is approved. |
| 6.2 | Member-facing gate carries no linkable brand asset | The Experience page footer reads "Protected by ChargeShield · N waivers signed in this hub" as plain text — no link, no icon. Every member who signs sees the brand and cannot reach it. This is the product's only member-facing impression, and it is dead text. | POST-SHIP: make "Protected by ChargeShield" a link to the landing page (or the store listing once it exists). One-line change, real viral surface. |
| 6.3 | No og:image (see 1.3) | Shares of the landing/demo render without a preview image, so the viral surface that does exist (a seller sharing the demo with another seller) converts worse than it should. | Fix #2. |
| 6.4 | No review nudge, no referral mechanism | Nothing asks a satisfied seller to review or to invite another hub. Correct at 0 customers — there is nobody to ask yet — but the trigger must be designed now, not discovered later (see 4.4). | No build now. Design the trigger (first prevented/won dispute → review nudge) and record it in the launch plan. |

### 7. New Product & Service Expansion Intelligence — 7/10

Correct answer is **"no new product yet"**. ChargeShield is App #2; the studio's next-product trigger is 5 paying Pro + 3 reviews + 1 counted recovery (PulseKeep's expansion trigger, same bar). Adjacent lanes are owned by others and are not to be chased pre-submission: Signer owns signatures-only, DisputeIQ owns analytics-only, Recoup owns AI letters + auto-submit (explicitly not our wedge, DECISIONS.md §D11). The honest expansion candidates inside ChargeShield itself are already tiered, not new products: dispute analytics + CSV (Scale), custom waiver templates per product (Scale), multi-admin audit trail (Scale). **Do not** build a third app, an AI-letter writer, or a Shopify integration before ChargeShield has paying Pro customers — all three would repeat Recoup's wedge or the pre-mortem's $0 trap. Trigger conditions to revisit: (a) 5 paying Pro + 3 reviews → consider a dispute-analytics add-on or a second app; (b) a Whop-native waiver gate ships → repositioning required, same as the Recoup finding forced this app's repositioning.

---

## 2. Shipshape 3-way review

### 🎨 Design — 8/10

| Sev | Where | Before (what's there) | After (what to do) | Why |
|---|---|---|---|---|
| MEDIUM | `index.html` | OG title/description/URL present, no `og:image`, `twitter:card=summary` | Add `og:image` + `twitter:image` (hosted icon-512 or a 1200×630 slide-01 render) | Shares render as bare text (see §1, 1.3) |
| MEDIUM | Landing hero CTA row (`Landing.tsx`) | Second CTA is the PulseKeep suite link | Move suite link to footer/dashboard only; hero row = demo + install (once URL exists) | Highest-intent slot leaks buyers to another product |
| LOW | Pricing, Pro tier (`Landing.tsx`) | "Most popular" badge on Pro | Leave it — real default tier, deliberate choice (QA V-3) | Template-shaped, but honest; changing it would hide the real default |
| LOW | Dashboard empty state | No ordered next step for a new seller | 3-step getting-started checklist (see fix #5) | Empty states explain the product but do not sequence the setup |
| NIT | `DisputeWinRateGauge.tsx` header comment | Comment still says the dashboard returns no won/lost/prevented counts (DESIGN_NOTES gap #3) | Update the comment — the server returns the counts and QA §8.2 verified them wired | Stale comment only; no user impact |

**What is already good:** obsidian `#09090B` / emerald `#10B981` / amber `#F59E0B` / rose `#F43F5E` semantic discipline holds on every page (emerald = protected/won only, amber = warnings/countdowns, rose = open/lost); zero purple/neon gradients; light theme has full parity with no dark chrome; tabular numerals on all money/counts/countdowns; `prefers-reduced-motion` block verified in source and live CSS (QA V-2 fix); 0 em dashes in the client (grep-verified this audit: 0 in `src/client/`, 0 in the live bundle); 0/56 horizontal overflow and 0/56 console errors across QA's screenshots. The four-step "gate → proof → warning → packet" cards are the classic feature-card pattern, but they carry real copy, real numbers, and a numbered sequence — a deliberate system, not filler.

**Score /10: 8** — a disciplined, honest, theme-complete UI; the deductions are the missing og:image and the hero CTA leak, not craft.
**Three highest-leverage changes:** (1) og:image, (2) hero CTA row, (3) getting-started checklist.

### 🔒 Security — 8/10

| Sev | Conf | Layer | Finding | Where (file:line / route) | Fix |
|---|---|---|---|---|---|
| MEDIUM | confirmed | Headers | **No `Strict-Transport-Security`** on any response (fresh curl this audit, 2026-12-06 22:29 UTC: `GET /` 200, `Server: cloudflare`, `CF-Cache-Status: HIT`, no HSTS, no `X-Content-Type-Options`) | `https://chargeshield.yazduniaca.workers.dev/` (all routes) | Add HSTS via Worker response headers or a Cloudflare Transform Rule (staged max-age first). Parent approval pending (QA item 7) — see fix #3 |
| LOW | confirmed | Headers | **No `X-Content-Type-Options: nosniff`** on any response (same curl) | Same | Add `nosniff` to Worker/API responses. Same fix as above |
| MEDIUM | confirmed | APIs | **No rate limiting on any `/api/*` route** — no 429, no throttle, no abuse counter anywhere in `src/` | `POST /api/experience/:id/waiver`, `POST /api/experience/:id/access`, `POST /api/checkout`, webhook endpoint | Add a per-IP/per-token rate limit on write endpoints in `src/worker.ts` (see fix #7) |
| LOW | likely | Data | `webhook_receipts` is never pruned (one row per delivery, unbounded growth) | `src/server/db.ts` (receipts table; QA D-13) | Lazy prune on webhook receipt insert, or a retention cleanup once a trigger exists |
| LOW | theoretical | APIs | Dashboard reads D1 only and never live-syncs from Whop (`listDisputes` / `getDisputeFromWhop` are dead code) — a missed webhook means a stale dashboard until the next webhook for that dispute | `src/server/disputes.ts` (QA D-8) | Accepted trade-off (webhook-driven design). Document it; do not build a sync poller pre-ship |
| LOW | theoretical | APIs | Unknown dispute status silently defaults to `"needs_response"` (`normalizeDispute`) — a future Whop terminal status would render as open with a live countdown | `src/server/disputes.ts` (QA D-10) | Preserve the raw status or default unknown statuses to non-open |
| LOW | theoretical | APIs | `checkAccess` maps ANY Whop non-OK (including a 404 for an unknown experience) to 503 `access_check_unavailable` | `src/worker.ts` (QA D-15) | Deliberate fail-safe; which status Whop returns for unknown resources is unverified live — verify at app creation |

**Checked and found sound (no finding):** JWT verification (issuer `urn:whopcom:exp-proxy`, audience = app id mandatory, `sub` = user id, no client-supplied user id trusted — QA-verified); webhook HMAC (raw `ws_` secret, `v1,<base64>`, constant-time compare, 300 s replay window, dedupe on `webhook-id` — QA-verified); **entitlement expiry now enforced read-time** (`getEffectivePlan` in `src/server/db.ts:95` returns `"free"` past `current_period_end`; all gates call it; cancel handling records period end and never shortens the paid period on a guess — QA §8.2 verified, 5 tests pass; this closes the PulseKeep-audit HIGH finding as applied to ChargeShield); server-side tier gates on every route; cents everywhere (`wholeToCents`, fee `null` vs `0` preserved); HTML escaping in `renderPacketHtml`; CSV formula-injection neutralization (`csvCell`, QA D-6 verified); idempotent waiver POST (QA D-5 verified); no secrets in source (grep this audit: only env/secret-manager references); no `innerHTML` / `dangerouslySetInnerHTML` / `eval` anywhere in `src/`; `localStorage` holds only the theme preference (`chargeshield-theme`); no CORS misconfiguration (no `Access-Control-Allow-Origin: *` anywhere); zero KV writes on public reads (D1 only).

**Score /10: 8** — the strongest security posture of the two studio apps; the deductions are the two missing headers and the absent rate limiting, both fixable without redesign.
**The attack a real adversary would try first:** hammer the token-gated write endpoints (`POST .../waiver`, `POST .../access`) — there is no rate limit — or replay/forge a webhook, which the HMAC + replay window + dedupe already blocks. The headers gap is the cheapest win on the board.
**Scope note:** static review of `src/` + fresh live header curls + QA_REPORT.md §1–§8 evidence. Live Whop paths (stage/submit/accept/upload against real Whop, webhook HMAC against real signatures, checkout) were NOT tested — the Whop app does not exist yet (see §8).

### 🚀 Founder memo — ChargeShield

**One-liner:** Signed waiver gates + access proof + early-warning dispute alerts for digital Whop sellers — the three things Recoup, DisputeIQ, Signer, and Whop native all fail to do together.

**Score: 7/10 · Vote: FUND IF**

**What's strong**
- The positioning is exactly right and was forced by live evidence: Recoup (AI letters + auto-submit, pay-per-win, 0 Whop reviews) owns the crowded wedge, so ChargeShield leads with the gate + proof + warnings nobody does. That discipline — refusing to compete on the incumbent's wedge — is the rarest thing in this audit.
- The pre-mortem mitigations are built in, not bolted on: the Free tier generates the evidence base (waivers + access logs for 50 members), the upgrade pitch is concrete ("your next dispute is already half-won"), and the price is anchored to the real $15 fee.
- The build is complete and honest: 77/77 tests, QA PASS, live Worker + D1, real numbers only, zero invented stats/reviews/win rates, zero AI-letter copy. There is nothing here that has to be rebuilt to ship.

**Top 3 kill risks**
1. **The pre-mortem $0 outcome, unmitigated by demand.** Chargebacks are rare and Whop native half-solves them free. A seller who has never lost $15 will not pay $39/mo for insurance against an event that has not happened — and the Free tier is good enough that the pain may never arrive. The whole business depends on reaching sellers who have *recently been hurt*.
2. **Recoup adds the gate.** Recoup already has the dispute pipeline, the AI letter, and auto-submit. If it ships a waiver gate + early-warning alerts, ChargeShield's differentiation collapses to "access proof" — and Recoup's pay-per-win beats $39/mo for every low-volume seller.
3. **Whop ships it natively.** The Resolution Center + Dispute Fighter already attach access logs + policy disclosures. If Whop adds a native waiver gate or native deadline alerts, the free baseline absorbs the product. The moat is a feature gap in someone else's roadmap, not a network effect.

**Conditions to change FUND IF → FUND**
- [ ] First 10 installs + 1 paying Pro (or 1 verified prevented/won dispute with a seller willing to be named) — proof that a hurt seller converts, not just installs Free.
- [ ] The install CTA path live (fix #1) and the habit-loop return trigger shipped (fix #6) — otherwise the first 10 installs churn silently and teach nothing.

**The question I'd want answered before writing a check**
Which 10 specific Whop hubs, by name, have lost a dispute in the last 90 days — and will the first outreach go to them, not to the store front page?

---

## 3. ASO + landing-page + CRO + copy-editing + humanizer findings

**ASO (Whop App Store — adapted from the mobile-store rubric; the store is keyword-driven and Challenger-scored, 0 installs / 0 reviews):**
- No listing exists, so title/subtitle/description/ratings cannot be scored — that is the finding. What can be scored: the **name** ("ChargeShield" — carries the searchable noun "charge" + the Shield mark; keep it), the **icon** (PASS at 16px — the hardest size — plus 192/48/512 and reversed), and the **visual assets** (8 gallery slides + 6 videos, all built, all honest). The missing pieces are all pre-submission work, not asset work: display line (see §1, 1.2), first-description-line keyword coverage ("waiver", "chargeback", "dispute", "Whop" — all present in the meta description already), and category (Finance & Payments — correct; Signer and Contracts sit there too).
- Competitor keyword gap: Recoup ranks on "AI chargeback defense"; DisputeIQ on "dispute analytics". ChargeShield's unowned keywords are "waiver", "signed waiver", "early warning", "access proof" — none of which any live listing targets. Put all four in the first description line.

**Landing-page audit (per the landing-page-conversion-audit procedure):**
- Message match: exact — the landing headline is the positioning headline, and the gallery slide 1 headline ("Every dispute arrives pre-answered") matches it. No ad exists yet, so ad→page match cannot be checked; the store display line must be written to match the headline (see §1, 1.2).
- Above the fold (mobile 390×844, per QA's 36 shots): one promise, one primary CTA ("See the live demo"), fee strip visible, 0 horizontal overflow. The second CTA (PulseKeep) is the leak (see §2, 2.2).
- Offer clarity: a stranger can answer in 5 seconds what it is (waiver gate + proof + warnings), who it is for (Whop sellers), what it costs (Free $0 / Pro $39 / Scale $99, annual toggle visible), and what happens on click (the demo). Price is shown, not hidden. Risk reversal: "cancel anytime", "you keep your signed waivers and dispute history" — present in the modal and footer, but **no guarantee of any kind** (see §4, Offers).
- Friction: the demo has zero form fields (checkbox + button). The upgrade modal has zero fields (one button → Whop checkout). Checkout is Whop in-app purchase when the SDK is present, with a support-message fallback — unverifiable until the app exists (see §8).
- Trust at the moment of payment: the modal shows the price, the annual saving, the current plan, and the support email — but no review, no named customer, no "X sellers" line (none exist yet; correctly absent rather than invented).
- Path after the button: the demo dead-ends (see §2, 3.2); the upgrade modal's "done" state tells the seller to complete the purchase in Whop — correct, but there is no post-upgrade guidance ("now connect Discord, now set your policy") — fold into fix #5.
- Measurement: no conversion event is named anywhere in the client (no analytics, no click-id carried through to checkout). At 0 sessions this is not a leak yet; before any paid distribution, the checkout must carry the install source. Recorded as a pre-distribution requirement, not a fix-now item.

**CRO (quick wins / high-impact / test ideas):**
- Quick win: og:image + install CTA wiring (fixes #1–#2) — both are one-line-class changes once the listing URL exists.
- High-impact: Free usage meter + getting-started checklist (fixes #4–#5) — these are the two changes that convert a Free install into a habit before the first dispute ever arrives.
- Test, don't guess (post-ship, once installs exist): 7-day Pro trial vs no trial (metric: Free→Pro conversion at 30 days); annual-default vs monthly-default in the upgrade modal (metric: checkout completion + annual share); "Most popular" badge on vs off (metric: Pro share of upgrades). No lift % is claimed for any of these.

**Copy-editing (Seven Sweeps — applied to `Landing.tsx`, `Demo.tsx`, `Dashboard.tsx`, `Experience.tsx`, `DisputePacket.tsx`, `UpgradeModal.tsx`, `AlertSettings.tsx`, `EvidencePacket.tsx`):**
- Clarity: PASS. Every claim names the mechanism ("Policy version, hash, and timestamp are stored with the signature", "Alerts fire instantly when Whop reports an event"). No jargon leaks to members; the Experience page explains the gate in two plain sentences.
- Voice: PASS, one register throughout (plain, specific, no hype). The FAQ's "Questions, answered plainly" heading matches the answers.
- So What: PASS. Every feature carries its benefit ("That row is the first page of every future evidence packet", "Resolving one in time can prevent a dispute and its $15 fee entirely").
- Prove It: PASS — and the proof discipline is the product's signature: real numbers only ($15/$29/1%), sample data badged on every demo surface, "ChargeShield never invents a win rate", the gauge shows "—" until a real dispute is decided. No "trusted by", no "leading", no invented review.
- Specificity: PASS. "$15/dispute fee · $29/early-alert fee · 1% dispute-rate threshold", "save $78/yr", "Policy v1.2 · sha256:9f2c…", "Evidence due in 1d 6h". The one vague spot is the Free tier's "1 sample evidence packet preview" (see §1, 5.3) — "sample" is doing work the sentence never explains.
- Heightened Emotion: adequate for a B2B insurance product. The pain is priced, not dramatized ("a $15 dispute never surprises you after the deadline"). Correct register; do not add drama.
- Zero Risk: partial. "Cancel anytime", "Billed through Whop", "you keep your signed waivers and dispute history" are present — but there is no guarantee, no trial, and no "what happens if it doesn't work" line anywhere. For a product whose outcome depends on banks, a win guarantee would be dishonest; a *process* guarantee ("if the packet is incomplete we tell you before you submit") is not claimed either. See §4, Offers.

**Humanizer (zero AI tells — full pass over all client copy):**
- **Zero banned-word hits** (grep this audit over `src/client/` + `src/server/policy.ts`): no "seamless", "robust", "empower", "unlock", "elevate", "cutting-edge", "revolutionary", "game-changing", "AI-powered", "delve", "leverage", "streamline", "supercharge", "in today's fast-paced world", "say goodbye", "here's the thing", "let's dive in".
- **Zero "not X, it's Y" contrast reveals** and **zero "no X, no Y, no Z" negation lists** (grep: 0 hits).
- **Zero em dashes** in user-visible client copy (grep: 0 in `src/client/`, 0 in the live JS/CSS bundle — QA V-1 fix verified and holding).
- Triads present are all real threes, kept: "signed waiver, access-activity proof, and early-warning dispute alerts" (the three lead features), "Waiver, access log, and billing receipt" (the three packet contents), "Review it, add anything extra, submit it to Whop" (the three packet actions). None is a forced triad.
- Borderline, **kept deliberately** (each corrects a belief the reader actually holds, per humanizer §1): "It is counted from real signed waivers and real payments, never estimated." — a reader could reasonably assume the counter is estimated; the negative half is the point. "That is a prevented dispute, the best outcome in the win-rate gauge." (Demo warning tab) — adds the fact that "prevented" is the best outcome; kept.
- **QA R-1 (dashboard footer) — NOT reproduced.** QA §8.5 claimed the footer sentence "The gauge above is null until your first dispute is decided." renders unconditionally even when the gauge shows a real win rate. The source in this audit (`Dashboard.tsx`, footer) renders that sentence only inside `{data.dispute_win_rate === null ? " The gauge above is null until your first dispute is decided." : null}` — it is conditional, and the gauge reads the same `dispute_win_rate`, so the two cannot disagree. R-1 is not carried forward as a finding. (If the parent re-sees it in a screenshot, the mock fixture's `win_rate` — not the render — is the suspect.)
- **Demo gauge O-1 — FIXED and verified.** The old fixture showed 67% beside legend counts implying 75% (3 won+prevented / 1 lost / 4 resolved). The demo now passes `won={1} lost={1} prevented={1}` with `winRate={2/3}` — 2/3 = 67%, consistent — and the video re-capture + gallery both use the corrected numbers (VIDEO_NOTES.md §O-1 verification, frame-checked).

---

## 4. Retention / upgrades findings

**Onboarding-UX:**
- Member onboarding (the gate) is the best first-run in either studio app: one checkbox, one button, immediate signed confirmation with timestamp + hash, access log visible on the same page. First impression score: 5/5 for members.
- Seller onboarding has no guided path (see §2, 3.4): empty states are honest but unsequenced. No welcome banner, no checklist, no "connect Discord" pointer. The AlertSettings card exists on the dashboard but nothing tells a new seller it is the second thing to do. Fix #5.
- Empty states: all honest, all with a next-step sentence — the best in the studio. The packet page for an unstaged dispute is a mostly-empty stage form (correct behaviour; the gallery correctly used the demo packet tab instead — see PLAN.md build record).
- Feature discoverability: CSV export is discoverable only by clicking it (402 → upgrade modal) — acceptable; the upgrade modal *is* the discoverability. Alert settings are visible on the dashboard. The waiver log's search is debounced and labelled. No hidden features found.
- Contextual help: evidence-stage fields carry hints ("As it appears on the membership", "When access started (YYYY-MM-DD)", "Paste the member's access events, one per line"). Destructive actions (submit, accept) have explicit confirm states. Error messages name the fix ("Could not load the dashboard. Try again." + retry button).

**Paywalls:**
- Triggers are value-led and moment-matched: CSV export (Scale) at click, packet stage/submit/accept (Pro) at click, alerts (Pro) at settings save. Every trigger opens the same reason-specific modal with the price, the annual saving, and an escape hatch. No prompt appears during onboarding or mid-flow. No frequency problem is possible yet (0 users).
- The modal's "done" state ("Checkout created. Complete the purchase in Whop to activate Pro. Your waivers, disputes, and settings stay exactly as they are.") is the right post-upgrade reassurance. The one gap: there is no post-upgrade guidance after activation (no "now connect Discord" step) — fold into fix #5.
- "Respect the no" is honoured: "Not now" is a real button, Escape and backdrop close, and the Free tier keeps working after dismissal. No guilt copy, no fake countdown, no hidden close.

**Pricing:**
- Structure is sound: Free $0 (honest limits: 50 members, 1 packet preview, no alerts/uploads/CSV), Pro $39/mo ($390/yr — saves 2 months), Scale $99/mo ($990/yr — saves 2 months). The $15-fee anchor ("One $15 dispute fee pays for a month of Pro") is the single best pricing line in the studio. Annual is the default in both the landing toggle and the upgrade modal — correct for a $39/mo insurance product.
- The Scale jump (2.5×) is feature-anchored (CSV + analytics + custom templates + multi-admin audit trail) but the buyer guidance is thin (see §2, 2.4). No per-dispute metric — correct; flat fee does not punish the event the product handles.
- AI-readiness of the pricing (paste test): prices are in text in `TIERS` and rendered as text on the landing — an agent asking "what does ChargeShield cost?" can answer Free $0 / Pro $39/mo or $390/yr / Scale $99/mo or $990/yr from the page. No `Offer` JSON-LD exists — POST-SHIP, add it with the listing.

**Offers (value equation):**
- Dream outcome (keep the revenue + the fee) — strong and priced in dollars. Perceived likelihood — **the weak lever**: 0 wins, 0 reviews, 0 named customers, and the honest admission that the seller decides what to submit. Time delay — strong: the gate works from day one, before any dispute exists. Effort — low: install, set policy, members sign.
- Anatomy: core deliverable ✓, bonus stack ✗ (none — correctly, there is nothing to stack yet), guarantee ✗ (none of any kind — the gap), scarcity ✗ (none — correctly, fake scarcity would be dishonest), name ✓ ("ChargeShield" + the checkmark Shield), price + payment ✓ (Whop billing, cancel anytime).
- The missing guarantee is the one offer component worth adding, and it must be a *process* guarantee, not an outcome guarantee (a win guarantee would be dishonest — banks decide): e.g. "if your packet is missing a piece, ChargeShield tells you before you submit." POST-SHIP, after the first real dispute flow is verified live.

**Churn-prevention:**
- **Entitlement expiry — FIXED and verified (QA §8.2, re-confirmed in this audit's source read).** `getEffectivePlan` reads `current_period_end` and returns `"free"` past it; `membership.updated` with `cancel_at_period_end` records the period end; `canceled`/`expired` ends the entitlement at the payload period end (or now); `payment.canceled`/`membership.canceled` record the period end and never shorten the paid period on a guess. A cancelled Pro/Scale no longer keeps Pro gates indefinitely — the PulseKeep-audit HIGH finding, closed for ChargeShield.
- Cancel flow: cancellation happens in Whop account settings (policy text states it; the modal states "Cancel anytime"). There is **no in-app cancel flow, no exit survey, no save offer, no pause, no downgrade path** in ChargeShield itself. At 0 customers this is not a leak — but the first paying Pro will churn through Whop with no save attempt and no reason captured. POST-SHIP (after the first 5 paying Pro): add a Whop-side or in-app cancel survey + a reason-matched save offer (discount for "too expensive", pause for "not using it", downgrade to Free for "no disputes lately").
- Dunning: Whop handles billing; ChargeShield sends no dunning emails and has no failed-payment recovery of its own. Nothing to build — but the dashboard should surface a billing-failed state if Whop reports one (verify at app creation whether `payment.failed` reaches the dashboard).
- Proactive retention: no health score, no usage-drop detection, no re-engagement. The weekly strip (fix #6) is the cheap version of this for now.

**Free tier generates the evidence base? — YES, with one ambiguity.** Free captures waivers + access logs for up to 50 members — every signed waiver is a future packet page, and the dashboard's "Signed waivers" stat + protected-revenue counter make the base visible. The upgrade pitch "your next dispute is already half-won" is therefore concrete. The ambiguity is the packet preview (see §1, 5.3): the copy says "one sample evidence packet" while the render is ungated and the "1" is unenforced. Resolve it in fix #4 — either the preview is the seller's own packet (stronger free-to-paid bridge: taste your own evidence) or it is the demo sample (weaker; say so plainly).

---

## 5. Fix now (capped at 7, ordered by expected revenue impact)

| # | Priority | Item | Exact file / surface | Concrete change |
|---|---|---|---|---|
| 1 | **SHIP-BLOCKER** | No install path — every CTA dead-ends at `/demo` | `src/client/components/TopNav.tsx`, `src/client/pages/Landing.tsx` (hero CTA row + pricing buttons), `src/client/pages/Demo.tsx` (footer EmptyState) | At Whop app creation, wire the listing URL into all three surfaces: TopNav gains "Install free", hero row becomes "See the live demo" + "Install free", pricing buttons become "Install Free / Pro / Scale" (or keep demo as secondary), demo footer gains an "Install ChargeShield free" button. Do not invent a URL before the app exists; this fix unblocks at submission, not before. |
| 2 | **SHIP-BLOCKER** | No `og:image` / `twitter:image` — shares render as bare text | `index.html` (`<head>`) | Add `og:image` + `twitter:image` pointing at the hosted `icon-512.png` (or a 1200×630 render of gallery slide-01). One-line-class change; the asset already exists. |
| 3 | **SHIP-BLOCKER** | No HSTS, no `X-Content-Type-Options: nosniff` (verified absent by fresh curl this audit, 2026-12-06 22:29 UTC) | `src/worker.ts` (response headers) or a Cloudflare Transform Rule | Add `Strict-Transport-Security` (staged max-age first) and `nosniff` to Worker/API responses. Parent approval pending since QA item 7 — this audit re-confirms the gap is still live; approve and ship it. Verify with `curl -s -D - -o /dev/null https://chargeshield.yazduniaca.workers.dev/ \| grep -iE "strict\|nosniff"`. |
| 4 | **POST-SHIP** | No Free usage meter; "1 packet preview" cap unenforced and ambiguous | `src/client/pages/Dashboard.tsx` (Signed waivers Stat), `src/client/pages/DisputePacket.tsx`, `src/shared/tiers.ts` + `src/server/tiers.ts` | Show "X / 50 members" on the Signed waivers stat and the packet-preview state on the packet page; decide the preview rule in writing (enforce the 1-preview cap server-side, or drop the "1" and let Free render its own packets read-only) and make the FAQ copy match the decision. |
| 5 | **POST-SHIP** | No seller getting-started path on first run | `src/client/pages/Dashboard.tsx` (empty state, above the stats) | Add a dismissible 3-step checklist shown until complete: (1) set your refund policy, (2) connect a Discord webhook, (3) first member signs. Include the post-upgrade step ("now connect Discord") in the UpgradeModal done state. |
| 6 | **POST-SHIP** | Habit loop ends after install — no weekly rhythm | `src/client/pages/Dashboard.tsx` (+ optional cron, parent approval required, quota 1/5 used) | Add an on-open "This week" strip (waivers signed this week, protected-revenue change, open deadlines). If the parent approves a trigger, add a weekly protected-revenue digest (Discord/Telegram); do not add a cron trigger without that approval. |
| 7 | **POST-SHIP** | No rate limiting on any `/api/*` write endpoint | `src/worker.ts` | Add a per-IP/per-token rate limit (with 429) on `POST /api/experience/:id/waiver`, `POST /api/experience/:id/access`, `POST /api/checkout`, and the webhook endpoint. Token-gated is not rate-limited. |

**Not a problem (checked, fine):** locked headline + positioning; FAQ; honest sample-data labelling everywhere; gauge counts now consistent (67% = 2/3); entitlement expiry enforced read-time; CSV neutralization; idempotent waiver POST; webhook HMAC + replay + dedupe; JWT verification; no secrets in source; no `innerHTML`; theme parity + reduced-motion; 0 overflow / 0 console errors across 56 QA screenshots; "Most popular" badge (deliberate); tracked-caps labels + icon tiles (deliberate locked system); demo gauge O-1 fixed; QA R-1 not reproduced (conditional in source).

---

## 6. Test, don't guess (post-ship, once installs exist)

- 7-day Pro trial vs no trial — metric: Free→Pro conversion at 30 days. (Needs the Whop checkout to exist first.)
- Annual-default vs monthly-default in the upgrade modal — metric: checkout completion + annual share.
- "Most popular" badge on vs off — metric: Pro share of upgrades.
- Review nudge after the first prevented/won dispute vs no nudge — metric: reviews per 10 resolved disputes.

## 7. Live verification performed in this audit (fresh evidence)

- `GET /` → 200 (2,407-byte SPA shell, `CF-Cache-Status: HIT`); `GET /demo` → 200; `GET /health` → 200 `{"ok":true,"service":"chargeshield","version":"0.1.0"}` (curl, 2026-12-06 22:29 UTC).
- Response headers on `/`: **no `Strict-Transport-Security`, no `X-Content-Type-Options`** — fix #3 re-confirmed live. (`Server: cloudflare`, `Cache-Control: public, max-age=0, must-revalidate`.)
- `browser.open` on `/` returned no extractable text (JS SPA) — same as the PulseKeep audit; the audit therefore reads shipped source + QA screenshots, not a rendered-page read. Not a product defect.
- Source greps this audit: em dash `—` in `src/client/` = **0**; banned AI-tell words = **0**; "not X, it's Y" / "no X, no Y, no Z" = **0**; `innerHTML`/`dangerouslySetInnerHTML`/`eval` = **0**; `429`/rate-limit = **0** (the fix #7 gap); `canGeneratePacket` callers = **0** (the §1, 5.3 gap); secrets committed = **0** (only env/secret-manager references).

## 8. Verify live after Whop app creation (do NOT invent fixes for these)

These are unverifiable until the app exists (`WHOP_APP_ID=app_PENDING`, no key/secret). Vitest fakes cover the logic (77/77); live verification is pending app creation. Recorded here, not fixed here:
- Stage / submit / accept / upload_evidence against a real Whop dispute (incl. whether Whop accepts stage attachment fields as bare strings or requires `{ id: file.id }` objects — QA D-12).
- Webhook HMAC against real Whop signatures (`dispute.created` / `dispute.updated` / `dispute_alert.created`), incl. replay + idempotency under real delivery.
- Checkout-configuration creation + `iframeSdk.inAppPurchase` in the Whop hub (the modal degrades to a support message without it).
- Waiver `membership_id` population from the real JWT payload + `membership.created/updated` backfill (backfill code exists and is test-covered; the real payload shape is unverified).
- Whether `payment.failed` reaches the dashboard (for a billing-failed surface — see §4, Churn).
- `checkAccess` status mapping for unknown experiences (QA D-15: Whop's real 404 vs 503 behaviour).
- Cloudflare dashboard-only zone settings (SSL mode, Always-Use-HTTPS, min TLS, Bot Fight Mode, WAF/rate-limit rules) — not checked in this audit.
- Submitted listing copy (display line, first description line, category) — write it at app creation to match the locked headline (see §1, 1.2), and re-check gallery slide 1 against it for message match.

---

*Audit Gate — ChargeShield Stage 4 · 2026-12-06 · $0 spent · Audit only, no code/copy/asset changes · PulseKeep untouched.*

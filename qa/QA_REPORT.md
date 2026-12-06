# ChargeShield QA Report — QA Critic (App #2, OmniLertLab Whop Studio)

**Date:** 2026-12-06 (21:37–22:05 UTC)
**Verdict: FAIL** — fix list in §7. Core deploy, contract, tests, and visuals pass; the failures are specific, evidenced, and fixable. A PASS would violate the verification-before-completion iron law while known contract gaps stand.
**Live:** https://chargeshield.yazduniaca.workers.dev (Worker 0.1.0, D1 `omnilert-chargeshield-db` 109eedae-02cc-4f4b-912f-8e56cb1750de, repo `omnilertlab/whop-chargeshield`)
**Scope note:** No Backend final-report file exists on disk (searched `~/workspace/whop-studio/`). The contract was reconstructed from `research/chargeshield-validation.md` §2 + `DECISIONS.md` §D11 + the contract header in `src/worker.ts` + `DESIGN_NOTES.md` §Contract mismatches. PulseKeep was not touched (frozen).

## 1. Redeploy evidence (fixed client now live)

- Ran `python3 ~/workspace/whop-studio/scripts/deploy_chargeshield.py` from the app dir. Deployment `16ff9c1206aa4ce58db45964662da255`, subdomain enabled, both D1 migrations already applied (`0001_initial.sql`, `0002_drop_unused_indexes.sql`). D1 tables verified: access_events, alert_settings, companies, d1_migrations, dispute_alerts, disputes, entitlements, experiences, packet_usage, waivers, webhook_receipts.
- Deploy-script live checks: `GET /health` 200 `{"ok":true,"service":"chargeshield","version":"0.1.0"}`, `GET /` 200, `GET /demo` 200, no-token `GET /api/experience/exp_x` 401 `{"error":"unauthorized"}`, no-token `GET /api/dashboard/biz_x` 401, `POST /api/webhooks/whop` 503 `{"error":"webhook_not_configured"}` (expected: no webhook secret set yet).
- Fresh-curl re-verification after deploy: `GET /api/nope` → 404 JSON `{"error":"not_found"}`; no-token `GET /api/experience/exp_test123` → 401 (not 503); SPA fallback `GET /nonexistent-route` → 200, serves the SPA shell (2,407 bytes, `single-page-application` handling).
- **Live JS/CSS hashes match the fresh build exactly** (SHA-256): `assets/index-DyKqsPYU.js` `18fab918…b7018`, `assets/index-YxdxO5R5.css` `bb1b13be…9476` — live bytes identical to `dist/`. The live Worker now serves the fixed client (alert_prefs wiring, gauge counts, annual billing — all three confirmed in source and live bundle; see §2).
- Bindings verified via Cloudflare API (read-only `.../workers/scripts/chargeshield/settings`): D1 `DB` (109eedae-…), `ASSETS`, plain_text `WHOP_APP_ID=app_PENDING`, `WHOP_API_VERSION_DATE=2026-12-04-3`, `WHOP_JWKS_URL=https://api.whop.com/.well-known/jwks.json`, `WHOP_API_BASE=https://api.whop.com/api/v1`. Compatibility date `2026-12-06`, flags `["nodejs_compat"]`. No secret_text bindings are set (WHOP_API_KEY / WHOP_WEBHOOK_SECRET / TELEGRAM_BOT_TOKEN unset — expected, dashboard-only, pending Whop app creation). Secrets status reported as set/not-set only; no values printed.
- Cron census (deploy script): 17 scripts on the account, **chargeshield: `schedules=[]`** — zero new cron triggers. Account total still 1 trigger (`omnilert-compliance-api`, `0 3 * * *`). $0 spent.

## 2. Fresh verification (re-run, not trusted from Backend)

All run in `~/workspace/whop-studio/apps/chargeshield/` on 2026-12-06 ~21:37 UTC:

| Check | Command | Result |
|---|---|---|
| Tests | `npm test` | **64/64 pass, 8 files** (vitest 3.2.7, 10.71s, exit 0): disputes-client 9, packet-checkout 9, webhooks 13, isolation 6, experience 9, tiers 9, auth 6, day0-attach 3 |
| Typecheck | `npm run typecheck` | exit 0, no errors |
| Build | `npm run build` | exit 0; `dist/index.html` 2.41 kB, `index-YxdxO5R5.css` 27.91 kB, `index-DyKqsPYU.js` 316.64 kB (gzip 93.48 kB); built in 11.66s |

Client-fix verification (source + live bundle):
- `/demo` route present (`src/client/App.tsx:56`; DESIGN_NOTES gap #1 closed).
- Gauge counts wired: server returns `disputes_won/lost/prevented`, client passes them to `DisputeWinRateGauge` (`Dashboard.tsx:118-120`; gap #3 closed). Visually confirmed: "67% · Won + prevented 3 disputes · Lost 1 dispute · Based on 4 resolved disputes".
- `alert_prefs` round-trip: server `GET .../settings` returns stored `alert_prefs`; client seeds `AlertSettings` from `data.settings.alert_prefs` (`Dashboard.tsx:176`; gap #6 closed).
- Annual billing: `UpgradeModal` defaults annual, sends `billing: "annual" | "monthly"` (`UpgradeModal.tsx:90`); server accepts it (`checkout.ts`, `planPriceCents`); visually confirmed modal shows "Annual save $198/yr · $990 / year · Upgrade to Scale — $990/year". Landing pricing shows $390/yr Pro / $990/yr Scale with annual toggle.

## 3. Doubt-driven adversarial review (server artifact vs contract)

**Method note (skill compliance):** I am a subagent at depth 2/2 and cannot spawn a fresh-context reviewer. This is the skill's degraded self-questioning fallback, NOT fresh-context review — flagging it as degraded. The adversarial prompt was applied verbatim ("Find what is wrong… Do NOT validate. Do NOT summarize. Find issues."). **Cross-model review skipped: non-interactive subagent context** (no external CLI invocation without explicit user authorization).
**Claim under test:** the server artifact (`src/server/**` + `src/worker.ts` + migrations) satisfies the API contract (validation doc §2 + DECISIONS §D11 + worker.ts contract header: all money in cents, win-rate 0–1, packet structured JSON with explicit billing/terms shapes, stage/submit/accept `{ok, dispute}`, Day-0 safe, cross-company isolation, webhook HMAC + replay + idempotency, server-side tier gates).

| ID | Classification | Finding (artifact text) |
|---|---|---|
| D-1 | **Valid + actionable (MEDIUM)** | `deadline_reminder_hours` is stored, validated, and rendered as chips (Dashboard "72h/24h/6h before") but **no server code consumes it**: zero cron triggers by design, no scheduler, no lazy evaluation. The UI promises deadline reminders that can never fire. Fix needs a parent decision: add a cron trigger (quota is 1/5, needs approval) or remove/de-scope the chips and the "deadline reminders" copy until a mechanism exists. |
| D-2 | **Valid + actionable (MEDIUM)** | Paid entitlements never expire: `entitlements.current_period_end` is written by the `payment.succeeded` handler but **never read anywhere** (grep-verified); `payment.canceled` is receipt-only; no downgrade/cancel path exists. A cancelled Pro/Scale keeps Pro gates indefinitely. **Independently corroborated:** the PulseKeep CRO audit (MEMORY.md, 6 Dec) found the same "cancelled Pro/Scale keeps its plan indefinitely" HIGH finding. Fix: read-time expiry check against `current_period_end` and/or a subscription-cancelled webhook handler. |
| D-3 | **Valid + actionable (LOW)** | `uploadDisputeEvidence` is implemented and validated (≤10 docs / 10 MB / 25 MB / MIME allowlist) but **no route exposes it** (grep: zero callers). The validation doc build step names `POST /disputes/{id}/upload_evidence` for extra documents. Add the route (Pro/Scale-gated, same guard as stage/submit/accept) or document it as deferred. |
| D-4 | **Valid + actionable (LOW)** | Waiver `membership_id` is **always `null`** (`worker.ts:451` hardcodes it). The brief requires the gate to capture "timestamped acceptance, policy version hash, membership ID". The verified JWT `payload` is returned by `authenticate()` but no route reads it; no webhook backfills it. Either populate it from the token payload (if present) or drop the claim; the packet HTML currently prints "Membership: —". |
| D-5 | **Valid + actionable (LOW)** | Waiver re-sign is not idempotent: `POST .../waiver` always INSERTs a new row. A double-submit/re-sign creates duplicate rows; `countWaiversSigned` counts rows (not distinct members) while the Free cap counts distinct members — the two counts can disagree, and the waiver log can show the same member twice. Fix: return the existing signed waiver for the same member + experience + policy_version instead of inserting. |
| D-6 | **Valid + actionable (LOW)** | CSV export formula injection: `waivers.csv` quotes cells but does not neutralize leading `=`, `+`, `-`, `@` in member-controlled `member_display`/`member_email`. Prefix risky cells (e.g. with a tab or `'`). |
| D-7 | **Valid trade-off** | Webhook `waitUntil` path returns 2xx before processing; a processing failure deletes the dedupe receipt, but Whop will not retry a 2xx, so the event's data is lost (only a log remains). Accepted for the <5s 2xx bound; the awaited path correctly returns 500 for retry. Document the residual risk. |
| D-8 | **Valid trade-off** | The dashboard reads D1 only and never live-syncs from Whop (`listDisputes`/`getDisputeFromWhop`/`listDisputeAlerts` are dead code — zero callers). A missed webhook means a stale dashboard until the next webhook for that dispute. Accepted webhook-driven design; document it. |
| D-9 | **Valid trade-off** | Win-rate excludes `warning_closed` from resolved (terminal per the Whop enum, but uncounted in `winRate()` and in the dashboard counts). The formula `(won + prevented) / (won + lost + prevented)` is undocumented in the contract. Document the formula; decide whether a closed warning counts as prevented. |
| D-10 | **Valid trade-off** | Unknown dispute status silently defaults to `"needs_response"` (`normalizeDispute`). A future Whop terminal status would render as open with a live countdown. Consider preserving the raw status or defaulting unknown statuses to non-open. |
| D-11 | **Noise** | `checkout.ts` header comment is stale: it says the client "currently sends {plan, company_id} with no billing period — the modal's annual toggle only changes the displayed price". The client now sends `billing` (verified §2). Update the comment. |
| D-12 | **Noise** | Stage evidence attachment fields are typed/sent as strings, while the validation doc says Whop attachments take `{ id: file.id }` objects. Whether Whop accepts bare strings is **unverifiable until the Whop app + a real dispute exist**. Not a code defect; live verification pending. |
| D-13 | **Valid trade-off (LOW)** | `webhook_receipts` is never pruned (one row per delivery, unbounded growth). Add retention cleanup (needs a trigger or a lazy prune). |
| D-14 | **Noise** | No `[observability]` config in `wrangler.toml` (workers-best-practices suggests logs/traces; Dec 2026 ingestion billing applies). Parent call; not a defect on the free tier. |
| D-15 | **Noise** | `checkAccess` maps ANY Whop non-OK (including a 404 for an unknown experience) to 503 `access_check_unavailable` rather than 403/404. Deliberate fail-safe per code comment; which status Whop actually returns for unknown resources is unverified live. |

Checked and found sound (no finding): JWT verification (issuer `urn:whopcom:exp-proxy`, audience = app id mandatory, `sub` = user id, no client-supplied user id trusted); `?company_id=` only trusted after a `checkAccess` pass; webhook HMAC (raw `ws_` secret, `v1,<base64>`, constant-time compare, 300 s replay window, dedupe on `webhook-id` with receipt removal on awaited-path failure, staged-evidence preservation across webhook upserts); cents conversion (`wholeToCents`, fee `null` vs `0` preserved for alerts); card fields (`card_brand`/`card_last4` with `brand`/`last4` fallback); stage/submit/accept guard (admin + Pro/Scale + evidence-locked/not-acceptable checks); packet shapes (explicit billing/terms, `paid_at: null` never invented, HTML escaping in `renderPacketHtml`); tier gates enforced server-side on every route; Day-0 mode (no invented company); `?format=html` packet render; `app.all("/api/*")` JSON 404 before the SPA fallback; zero KV writes on public reads (D1 only).

## 4. Playwright visual QA (local headless Chromium, NOT the live browser)

- Harness: `vite preview` serving the freshly built `dist/` + Playwright route mocks returning full contract-shaped API responses built from the demo fixtures; `qa/qa-shots.mjs` + `qa/qa-supplement.mjs` (kept in `qa/`). **36 screenshots** in `qa/`, named `cs-<page>-<viewport>-<theme>[-local].png`.
- Coverage: Landing, Demo, Experience (mocked API), Dashboard (mocked API), DisputePacket (mocked API) × 1440×900 / 980×720 / 390×844 × dark/light = 30, plus empty-dashboard × 1440 dark/light + 390 dark = 3, plus UpgradeModal × 1440 dark/light + 390 dark = 3.
- Measured on all 30: **horizontal overflow: 0/30** (`scrollWidth == innerWidth` everywhere); **console errors: 0/30**; **theme applied correctly: 30/30** (`data-theme` matches the requested theme). Theme toggle click-tested: dark → light flips `data-theme` and persists.
- Visually inspected (10 shots): landing dark/light 1440 + 390 dark, demo dark 1440, dashboard dark/light 1440 + 390 dark, experience dark 1440, packet dark 1440 + 390 dark, empty dashboard dark 1440, UpgradeModal dark 1440. Remaining 26 shots captured + measured (overflow/console/theme) but not individually eyeballed — recorded here as measured-only.
- **Live-browser screenshots were NOT obtainable:** headless Chromium in this VM cannot reach the live host (proxy tunnel failure, then connection reset with proxy disabled), while curl reaches it fine. The local shots are the live render by hash: live JS/CSS SHA-256 are byte-identical to the screenshotted build (§1). Demo tabs 2–4 were not individually screenshotted (only the default tab-1 view per page).
- Confirmed visually: locked headline (waiver gate + access proof + early warnings, evidence as closer, zero "AI-powered" copy); only real numbers ($15/dispute, $29/alert, 1% threshold); "Sample data" badges on every demo surface; gauge counts exact (67%, 3 won+prevented / 1 lost / 4 resolved); countdowns live-ticking with thresholds (6h 59m rose <24h, 1d 6h amber 24–48h); empty dashboard honest (gauge "—", "No resolved disputes yet. Win rate appears after your first dispute is decided.", "No disputes yet — your signed waivers are already building your next evidence packet."); UpgradeModal annual pricing ($390/$990, save $78/$198); no purple/neon gradients; brand tokens obsidian #09090B / emerald #10B981 / amber #F59E0B / rose #F43F5E throughout; light theme has full parity with no dark chrome.
- **Unslop-anything detector** (`scripts/detect.js src/client --json`): 33 findings — 1 noticeable, 32 minor. The noticeable (`clickable-div`, `UpgradeModal.tsx:112`) is a **false positive**: the div carries `role="dialog"` + `aria-modal`, backdrop-click only fires when `target === currentTarget`, plus a real Close button and Escape handling. Minors: `tracked-caps-label` ×5, `icon-tile` ×5, `transition-all` ×5, `reduced-motion` ×8, `hover-scale` ×4, `status-dot` ×3, `decorative-pulse` ×1, `default-font` (Inter) ×1. The tracked-caps labels and icon tiles are a deliberate, consistent system (locked in DESIGN_NOTES), not accidental slop — recorded, not failed. **One real minor: no `prefers-reduced-motion` fallback anywhere** (grep: 0 matches in `src/client/`); animations (`fade-up`, shimmer, pulse-dot) run regardless of the user's motion preference.
- **Design-review gate (per page):** layout/hierarchy/spacing/contrast/responsive all PASS on every page viewed; one hard-gate failure applies to every page — see V-1 below.

### Visual-gate findings

| ID | Severity | Page(s) | Finding |
|---|---|---|---|
| V-1 | **High (antislop Hard Gate R-02)** | Landing, Demo, Experience, Dashboard, DisputePacket — all | **Em dash `—` in user-visible copy everywhere.** Counts of `—` in user-facing strings (grep): Landing 12, Experience 9 (incl. "Northside Trading — member access", "Your waiver is on file. Your access is logged as proof — that record…"), Dashboard 4 (empty states + footer), DisputePacket 6, Demo 5, AlertSettings 8, EvidencePacket 13, DisputeWinRateGauge 5, UpgradeModal 5. R-02 forbids the character in any agent-written text. Fix: replace with `,`, `.`, `:`, or `()` per instance. Mechanical, no redesign. |
| V-2 | Medium | All (a11y) | No `prefers-reduced-motion` handling (see detector note above). Add a `@media (prefers-reduced-motion: reduce)` block disabling `fade-up`/`pop-in`/shimmer/pulse-dot motion. |
| V-3 | Low | Landing | "Most popular" badge on the middle Pro tier is the classic template pattern (antislop R-05). It is the real pricing structure (3 real tiers, Pro genuinely the default), so this is recorded as a deliberate choice, not a fail — but it is the one template-shaped element on the page. |
| V-4 | Low (mock artifact, not an app bug) | Dashboard (mocked) | Waiver log showed "1 waiver on record" while the dashboard header said 4 — my mock `/waivers` endpoint returned `total: 1` against a dashboard mock of `waivers_total: 4`. The app correctly replaced initial data with the fetched page. No fix needed. |

## 5. Prod-audit live check (read-only; nothing mutated)

| Severity | Layer | Target | Finding & Evidence | Exact Fix (NOT implemented — needs parent approval) | Verify With |
|---|---|---|---|---|---|
| MED | App | `https://chargeshield.yazduniaca.workers.dev/` | **No `Strict-Transport-Security` header** on `/`, `/health`, `/api/nope` (full header dumps captured 21:39 UTC: `Server: cloudflare`, `CF-Cache-Status: HIT` on `/`, no HSTS, no `X-Content-Type-Options`) | Add HSTS via Worker response headers or a Cloudflare Transform Rule (staged max-age recommended first) | `curl -s -D - -o /dev/null https://chargeshield.yazduniaca.workers.dev/ \| grep -i strict` |
| LOW | App | same | **No `X-Content-Type-Options: nosniff`** on any response (same dumps) | Add `nosniff` to Worker/API responses | Same curl, `grep -i nosniff` |
| OK | App | `/api/nope` | 404 JSON `{"error":"not_found"}`, `Content-Type: application/json` — verified live | — | `curl -s https://chargeshield.yazduniaca.workers.dev/api/nope` |
| OK | App | SPA fallback | Unknown path returns 200 + SPA shell (2,407 bytes) — verified live | — | `curl -s -o /dev/null -w "%{http_code}" .../nonexistent-route` |
| OK | Cache | `/` | `Cache-Control: public, max-age=0, must-revalidate`, `CF-Cache-Status: HIT` — hashed assets immutable by filename; HTML revalidated | — | Headers dump above |
| OK | Quota | Account | 1/5 cron triggers used; chargeshield has none | — | Deploy-script census (§1) |
| Unverified | Dashboard-only | Zone settings | SSL mode, Always-Use-HTTPS, min TLS, Bot Fight Mode, WAF/rate-limit rules — dashboard-only, not checked (no dashboard access in this task) | — | Cloudflare dashboard (parent) |

## 6. Screenshot inventory (`~/workspace/whop-studio/apps/chargeshield/qa/`)

30 base shots (`cs-<page>-<viewport>-<theme>-local.png`): landing/demo/experience/dashboard/packet × 1440×900, 980×720, 390×844 × dark, light. Plus: `cs-dashboard-empty-1440x900-dark-local.png`, `cs-dashboard-empty-1440x900-light-local.png`, `cs-dashboard-empty-390x844-dark-local.png`, `cs-upgrademodal-1440x900-dark-local.png`, `cs-upgrademodal-1440x900-light-local.png`, `cs-upgrademodal-390x844-dark-local.png`. Harness: `qa-shots.mjs`, `qa-supplement.mjs`, `qa-shots-results.json` (per-shot overflow/console/theme measurements).

## 7. Verdict: FAIL — exact fix list

Fix, then re-run this QA (tests + build + deploy + screenshots of the changed surfaces). Items 1–2 are the release blockers; 3–6 are contract gaps that must be fixed or explicitly accepted by the parent with a recorded decision; 7–8 are parent-approval items (presented, not implemented).

1. **D-1 (MEDIUM):** Give `deadline_reminder_hours` a real mechanism or remove the promise. Either add a scheduled trigger that sends reminders at the chosen thresholds (needs parent approval for a new cron trigger; quota allows 1/5), or remove the reminder chips + "deadline reminders" copy from `AlertSettings` and the dashboard footer until a mechanism exists.
2. **D-2 (MEDIUM):** Enforce entitlement expiry. Read `entitlements.current_period_end` at gate time (downgrade to Free past period end) and handle subscription cancellation (webhook or status sync). Same gap independently found in PulseKeep's CRO audit — fix once, apply to both apps.
3. **V-1 (HIGH, antislop R-02):** Remove every em dash `—` from user-visible client copy (Landing, Demo, Experience, Dashboard, DisputePacket, AlertSettings, EvidencePacket, Gauge, UpgradeModal) and from the server policy text if it ships to users; replace with `,`, `.`, `:`, or `()`.
4. **D-3 (LOW):** Expose `POST /api/dashboard/:companyId/disputes/:disputeId/upload_evidence` (Pro/Scale-gated, same guard as stage/submit/accept, using the existing `uploadDisputeEvidence` + its limit validation), or record a parent decision to defer it.
5. **D-4 (LOW):** Populate waiver `membership_id` (from the verified JWT payload if Whop includes it, else from member/membership webhooks) or drop "membership ID" from the gate's captured-fields claim.
6. **D-5 (LOW) + D-6 (LOW):** Make waiver POST idempotent per member + experience + policy_version (return the existing signed waiver); neutralize CSV formula injection in `waivers.csv` (prefix cells starting with `=`, `+`, `-`, `@`).
7. **Prod-audit (parent approval required):** Add `Strict-Transport-Security` (MED) and `X-Content-Type-Options: nosniff` (LOW) — presented in §5, not implemented.
8. **V-2 (Medium):** Add a `prefers-reduced-motion` fallback disabling entrance/shimmer/pulse animations.

### Unverified (carried forward, not failures)
- Live Whop API paths (stage/submit/accept/upload against real Whop, webhook HMAC against real Whop signatures, checkout-configuration creation): **cannot verify until the Whop app exists** — `WHOP_APP_ID` is `app_PENDING`, no API key/webhook secret set. Vitest fakes cover the logic (64/64); live verification is pending app creation.
- Live-browser screenshots: blocked by this VM's Chromium egress (§4); local shots are hash-identical to the live build.
- Cross-model doubt review: skipped (non-interactive subagent context); the doubt review in §3 is degraded self-review, flagged as such.
- Dashboard-only Cloudflare zone settings (SSL mode, WAF, Bot Fight Mode): not checked.
- Demo tabs 2–4: not individually screenshotted.

---

## 8. Re-verification — QA Re-check (independent, 2026-12-06 ~22:00 UTC)

**Verdict: PASS** — all 7 fix items from §7 (items 1–6 + V-2) verified real by fresh evidence below. No remaining fix list. One new LOW observation (R-1, non-blocking, carried forward for the parent). Item 7 (HSTS/nosniff) was parent-approval pending and is explicitly NOT part of this PASS — it remains unimplemented by instruction.

**Method:** independent re-run; Fix agent's numbers not trusted. Tests/typecheck/build re-run fresh; every fix re-checked in source + targeted test; live re-curled; 20 fresh screenshots re-taken and eyeballed. PulseKeep untouched. $0 spent, zero new cron triggers (no deploy performed by this agent; live bytes prove the fixed build is deployed — see §8.3). The Fix agent's claimed deployment id `5e41cc93c71b4d1ea84dfe52da967aff` was NOT independently confirmed via the Cloudflare API; the live SHA-256 match to a fresh build of the fixed source is the substantive proof.

### 8.1 Fresh gates (run in `~/workspace/whop-studio/apps/chargeshield/`)

| Check | Result |
|---|---|
| `npm test` | **77/77 pass, 9 files, exit 0** (vitest 3.2.7, 4.17s): qa-fixes 13, webhooks 13, packet-checkout 9, experience 9, tiers 9, disputes-client 9, isolation 6, auth 6, day0-attach 3 |
| `npm run typecheck` | exit 0, no errors |
| `npm run build` | exit 0, 3.30s; `dist/index.html` 2.41 kB, `index-q-NvOJMz.css` 29.61 kB, `index-DRULCRMg.js` 316.33 kB (gzip 93.43 kB) |

Targeted re-runs (each 1 passed / 12 skipped): "expired entitlement", "idempotent", "neutralized", "no em dash".

### 8.2 Per-fix verification

| Fix | Verdict | Evidence (fresh, this run) |
|---|---|---|
| D-1 deadline reminders | **VERIFIED** | `grep deadline_reminder src/` hits only code comments + the documented legacy tolerance in `src/server/db.ts:470` (stored `prefs_json` rows carrying the old field are tolerated and the field is dropped; comment states event-driven only). No reminder-hours chips anywhere in `src/client/` (only countdown-threshold comments `>48h/24–48h/<24h` in Countdown.tsx/api.ts). AlertSettings copy renders "Alerts fire instantly when Whop reports an event. Deadlines are counted down live on the dashboard, so nothing waits on a scheduled reminder." (seen in recheck dashboard shots, both themes). Test `qa-fixes.test.ts:51` passes; mock dashboard fixture still sends the legacy field and the client ignores it. |
| D-2 entitlement expiry | **VERIFIED** | `getEffectivePlan` (`src/server/db.ts:95`) reads `entitlements.current_period_end` and returns `"free"` once it has passed; all gates call `getCompanyPlan` → `getEffectivePlan` (worker.ts:525/587/646/751, tiers.ts:52). Cancel handling: `membership.updated` with `cancel_at_period_end` records the period end; status `canceled`/`expired` ends the entitlement at the payload period end (or now); `payment.canceled`/`membership.canceled` record the payload period end and never shorten the paid period on a guess (`webhooks.ts:445-467, 553-580`, `updateEntitlementPeriodEnd` db.ts:135). 5 D-2 tests pass, incl. expired-entitlement re-run individually. |
| V-1 em dash | **VERIFIED** | `grep — src/client/` = **0**. Live bundle: `curl` live JS + CSS, `grep -c —` = **0 / 0**. Server `—` (51 hits) are code comments only; user-visible server output uses `·` (packet.ts:167 "Membership: …"). All 20 recheck screenshots: measured visible em-dash count **0/20**. |
| D-3 upload_evidence route | **VERIFIED** | Route exists `src/worker.ts:880` `POST /api/dashboard/:companyId/disputes/:disputeId/upload_evidence`, via `guardDisputeAction` (admin + `checkAccess` + Pro/Scale `canUploadEvidence`, 402 otherwise; worker.ts:741-756) + `evidence_editable` lock + `uploadDisputeEvidence` limits, returns `{ok:true, dispute}`. Tests `qa-fixes.test.ts:164` (Pro success with mocked Whop, Free 402, bad MIME 400) pass. |
| D-4 membership_id backfill | **VERIFIED** | `backfillWaiverMembershipId` (`src/server/db.ts:164`) called from `membership.created/updated/activated` handlers (`webhooks.ts:434-443`); `member.created/updated` explicitly do NOT backfill (commented: `mber_…` is not a membership id). Packet prints the real id (recheck packet shot: "Membership mem_demo_001"). Test `qa-fixes.test.ts:218` passes. |
| D-5 idempotent waiver POST | **VERIFIED** | `src/worker.ts:436-450`: second accept of same policy version returns the existing signed waiver, 200, no duplicate row or `gate_accept` event; new policy version still signs fresh; Free-cap check skipped for already-signed members. Test `qa-fixes.test.ts:250` re-run individually: pass. |
| D-6 CSV neutralization | **VERIFIED** | `csvCell` (`src/worker.ts:657-665`) prefixes cells starting with `= + - @` tab/CR with `'` and quotes/doubles quotes. Applied to all waiver CSV columns (member_display, member_email, membership_id, etc.). Test `qa-fixes.test.ts:271` with a malicious value re-run individually: pass. |
| V-2 reduced motion | **VERIFIED** | `@media (prefers-reduced-motion: reduce)` block in `src/client/styles.css:220` (kills animation/transition durations, `.skeleton` animation off) and present in the built CSS (`dist/assets/index-q-NvOJMz.css`, `@media(prefers-reduced-motion:reduce)`) and in the live CSS (curl grep hit). Test `qa-fixes.test.ts:316` passes. |

### 8.3 Live re-verification (fresh curls, 2026-12-06 ~21:58 UTC)

- `GET /health` → 200 `{"ok":true,"service":"chargeshield","version":"0.1.0"}`
- `GET /` → 200 (2,407 bytes); `GET /demo` → 200 (2,407 bytes)
- No-token `GET /api/experience/exp_x` → 401 `{"error":"unauthorized"}`
- `GET /api/nope` → 404 `{"error":"not_found"}`
- Live asset refs `assets/index-DRULCRMg.js` + `assets/index-q-NvOJMz.css` match the fresh `dist/` build filenames exactly; **SHA-256 identical**: JS `02412d99…c1ae7b`, CSS `432658a1…227ee58` (live bytes = fresh dist bytes). The live Worker serves the fixed build.
- Live JS: 0 em dashes, 0 `deadline_reminder`; live CSS: 0 em dashes, `prefers-reduced-motion:reduce` present.

### 8.4 Visual re-gate (local headless Playwright, `vite preview` on :4173, mocked API)

- Harness: `qa/qa-recheck.mjs` (copy of `qa-shots.mjs`, same fixtures/mocks, recheck naming + per-shot visible em-dash count). **20 screenshots** in `qa/`, `cs-recheck-<page>-<viewport>-<theme>-local.png`: Landing, Demo, Experience, Dashboard, DisputePacket × 1440×900 / 390×844 × dark / light. Results in `qa/qa-recheck-results.json`.
- Measured on all 20: **horizontal overflow 0/20, console errors 0/20, visible em dashes 0/20, theme mismatches 0/20**. Theme toggle click-tested dark → light, toggles and persists.
- Eyeballed (7 shots): landing dark/light 1440 + 390 light, demo dark 1440, dashboard dark 1440 + 390 light, experience dark 1440, packet dark 1440. Remaining 13 measured + spot-checked via metrics only.
- Confirmed visually: locked headline; pricing $0/$390/$990 annual; gauge 67% with 3 won+prevented / 1 lost / 4 resolved; countdowns live (6h 59m rose, 1d 6h amber); AlertSettings event-driven copy with no reminder chips; packet shows real membership id; light theme full parity, no dark chrome; mobile stacks cleanly. Unslop detector re-run on `src/client`: 32 findings (was 33; `reduced-motion` 8→7 — the media query now covers the animation utilities, the detector is pattern-based and cannot see that). The 1 noticeable (`clickable-div`, UpgradeModal.tsx:112) is the same known false positive from §4 (role="dialog" + aria-modal + backdrop target check + Close button + Escape). Tracked-caps labels / icon tiles remain the deliberate locked system. No new findings.
- Design-review gate (per page): layout/hierarchy/spacing/contrast/responsive PASS on every page viewed. No purple/neon gradients; semantic colours hold (emerald won, amber warning, rose open/lost).

### 8.5 New observation (non-blocking, carried forward)

| ID | Severity | Finding |
|---|---|---|
| R-1 | LOW | Dashboard footer reads "ChargeShield never invents a win rate. The gauge above is null until your first dispute is decided." unconditionally — it renders even when the gauge shows a real win rate (67% in the mocked recheck shots). Pre-existing copy (the Fix only changed its `—` to `.`); not one of the §7 fix items and not flagged in the original FAIL, so it does not block this PASS. Suggested fix: render that sentence only when `dispute_win_rate` is null, or reword to "The gauge stays empty until your first dispute is decided." Parent call. |

### 8.6 Carried forward (unchanged from §7)

- V-3 "Most popular" badge on Pro: deliberate choice, recorded, not a fail.
- HSTS + nosniff (item 7): still unimplemented, parent approval pending — out of scope for this verdict by instruction.
- Live Whop paths (stage/submit/accept/upload against real Whop, webhook HMAC against real signatures, checkout): still unverifiable until the Whop app exists (`WHOP_APP_ID` is `app_PENDING`); vitest fakes cover the logic (77/77).
- Fix agent's deployment id `5e41cc93…` not independently confirmed via API (see method note above); live hash match is the proof relied on.

**Remaining fix list: none. Verdict: PASS.**

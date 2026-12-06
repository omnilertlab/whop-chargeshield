# SUBMISSION.md — ChargeShield App Store Submission Package (App #2, OmniLertLab Whop Studio)

**Prepared:** 2026-12-06 (Sandbox/Submission agent; no browser work, no Whop changes, no deploys, $0 spent).
**Status: NOT SUBMITTED.** The Whop app does not exist yet (`WHOP_APP_ID=app_PENDING`, no API key / webhook secret / Telegram token). Everything below is the complete, paste-ready package + the exact browser-task brief the parent runs after the live audit browser task finishes.
**Sources read first:** `research/chargeshield-validation.md`, `DECISIONS.md` §D11, `apps/chargeshield/CRO_AUDIT.md`, `apps/chargeshield/qa/QA_REPORT.md` (§1–§8, QA PASS), `apps/chargeshield/DESIGN_NOTES.md`, `apps/chargeshield/creative/QC.md`, `apps/chargeshield/creative/gallery/PLAN.md`, `apps/chargeshield/creative/videos/VIDEO_NOTES.md`, `LISTING_PREP.md` (PulseKeep precedent — structure adapted, copy NOT copied), `apps/chargeshield/src/shared/tiers.ts`, `apps/chargeshield/wrangler.toml`, `apps/chargeshield/src/server/checkout.ts`.
**Note:** `apps/chargeshield/CHARGESHIELD_BUILD_REPORT.md` does **not** exist on disk (checked 2026-12-06). No Backend final-report file exists either (per QA_REPORT.md §1 scope note). The contract was reconstructed from the validation doc + DECISIONS §D11 + `src/worker.ts` + DESIGN_NOTES, as QA did.
**Live app (verified):** https://chargeshield.yazduniaca.workers.dev — Worker 0.1.0, D1 `omnilert-chargeshield-db` (`109eedae-02cc-4f4b-912f-8e56cb1750de`), repo https://github.com/omnilertlab/whop-chargeshield, **77/77 Vitest pass, QA PASS** (QA_REPORT.md §8). `/health`, `/`, `/demo` all 200.
**Account facts (PulseKeep precedent, LISTING_PREP.md):** Business OmniLert Lab `biz_W9Dy1EQhbwsG7h`; handle **@omnilertlab**; sandbox product **'OmniLertLab App Sandbox'** (`prod_nfhzExS1Uflny`, Hidden). Developer access enabled. Payouts Inactive — KYC + bank method are Yuto-only (see §5 pre-submit gate).
**PulseKeep is FROZEN — read only, never modified by this package.** Its Worker and submitted listing were not touched.

---

## 1. App creation spec (paste-ready)

### Name
**ChargeShield**

### Tagline / display line (store card)
> Signed waivers, access proof, and early-warning dispute alerts for Whop sellers.

Source: CRO_AUDIT.md §1.2 — written from the landing headline's promise in store length. The `index.html` meta description ("signed waiver gate, access-activity proof, and early-warning dispute alerts for digital Whop communities") is the SEO variant, not the display line.

### Short description (1–2 sentences, if the form has a separate short field)
> ChargeShield makes every member sign a timestamped waiver before they access your hub, logs their activity as proof, and warns you the moment a dispute alert lands — with a live countdown to the evidence deadline. When a dispute does arrive, its evidence packet is already half-built.

### Full description (App Store description field)
> **ChargeShield — Chargeback Defense for Digital Whop Communities**
>
> Every dispute costs a Whop seller $15, and every early dispute alert costs $29. Cross the 1% dispute-rate threshold and the cost stops being a fee and starts being a risk to the whole hub. Whop's built-in Resolution Center and Dispute Fighter already attach basic evidence — but they cannot prove a member agreed to your terms before they joined, they cannot warn you before a dispute lands, and they cannot tell you a deadline is ticking until it is nearly gone.
>
> **1. Signed waiver gate — every member signs before they access.**
> A new member sees your refund policy and terms, checks one box, and clicks "Sign & enter". ChargeShield stores the timestamp, the policy version, and the policy hash with the signature. That signed row is the first page of every future evidence packet — captured on day one, before any dispute exists.
>
> **2. Access-activity proof — the log says otherwise, with dates.**
> Every member's access is logged as proof: join, page views, content opened. When a buyer claims they never got what they paid for, the waiver log and access timeline answer with timestamps, not arguments. The proof is Whop-native — it comes from your own hub, not from a Shopify store or a carrier tracking number.
>
> **3. Early-warning alerts with live countdowns — warned before the dispute.**
> The moment Whop reports a dispute alert, ChargeShield fires an instant Discord and Telegram alert (Pro) and starts a live countdown to the evidence deadline on your dashboard. Some alerts can still be prevented entirely by acting in time — resolving one in time can prevent a dispute and its $15 fee altogether.
>
> **4. One-click bank-ready evidence packet — the closer, not the headline.**
> Waiver, access log, billing receipt, and terms, assembled into one printable packet. Review it, add anything extra, and submit it to Whop in one click. ChargeShield assembles the evidence; you decide what to submit. It never writes AI representment letters and never claims a win rate it cannot prove.
>
> **Protected revenue, counted honestly.** The dashboard shows the membership revenue covered by a signed waiver, counted from real signed waivers and real payments — never estimated. The win-rate gauge stays empty until your first dispute is actually decided.
>
> **Pricing — start free, upgrade when it pays for itself.** Free $0 (waiver gate + access logs for up to 50 members, 1 sample evidence packet preview). Pro $39/mo ($390/yr — save $78/yr, 2 months free): unlimited members and packets, instant Discord/Telegram dispute alerts, 1-click Whop evidence upload. Scale $99/mo ($990/yr — save $198/yr): everything in Pro, plus dispute analytics + CSV export, custom waiver templates per product, multi-admin audit trail. One $15 dispute fee pays for a month of Pro. Billed through Whop, cancel anytime — you keep your signed waivers and dispute history. Limits are enforced server-side.
>
> **What ChargeShield does not do.** It does not write AI dispute letters, it does not promise a win rate, and it does not move your money, charge your members, or change a membership. It reads dispute, alert, payment, and membership events so it can warn you and assemble your evidence; it never refunds or edits anything on your behalf.
>
> **Live in 60 seconds.** Install, set your refund policy, and your members start signing from their first visit. No setup calls, no CSV imports. Try it with no login first: the live demo at https://chargeshield.yazduniaca.workers.dev/demo runs the full member gate, seller dashboard, and packet preview on clearly labelled sample data.
>
> **Support:** hi@omnilert.tech — **Links:** live demo https://chargeshield.yazduniaca.workers.dev/demo · code https://github.com/omnilertlab/whop-chargeshield · OmniLertLab https://omnilert.tech

### Honesty notes on the copy above (what was NOT claimed)
- Real numbers only, all verified live 2026-12-06: **$15/dispute fee, $29/early-alert fee, 1% dispute-rate threshold** (Whop fee schedule via validation doc §1). No refund-rate, churn-rate, win-rate, or revenue-lift percentages anywhere — none are verified.
- **No "AI-powered" copy, no AI-letter claims.** The validation doc (§1) establishes that Recoup owns the AI-evidence + auto-submit wedge (live on Whop, app_j93XF7EbYP0eDU, 0 Whop reviews); ChargeShield explicitly does not compete on it. The FAQ line ("It never writes AI letters or claims a win rate it cannot prove") is real landing copy.
- "Some alerts can still be prevented entirely" is the documented `early_fraud_warning` mechanic (Visa TC40 / Mastercard SAFE — refunding still avoids the chargeback; validation doc §2). It is framed as a possibility, not a promise.
- Demo/gallery sample numbers ($1,847 protected revenue, 67% win rate, 4 waivers, Jordan L. $49, Northside Trading hub) are **sample data** and are labelled as such on every surface; they appear in the listing only inside gallery slides that carry a visible SAMPLE DATA badge (see §3).
- "Live in 60 seconds" is the first-run flow (install → set policy → members sign), as built and QA-tested — not a measured onboarding time across sellers.
- The "no other live app leads with the waiver gate" positioning is the 2026-12-06 live App Store audit finding (validation doc §1: Recoup — no waiver gate/alerts/access proof; DisputeIQ — analytics only, explicitly cannot submit evidence; Signer — signatures only). **Re-verify at submission time** — a competitor could ship between now and review.

### Category + app type
- **Category: Finance & Payments.** Documented better fit than PulseKeep's Business & Productivity: CRO_AUDIT.md §3 (ASO) — "Finance & Payments — correct; Signer and Contracts sit there too." Recoup, DisputeIQ, Signer, and Contracts are all in or adjacent to this category.
- **App type: B2B** (seller-facing tool; mirrors PulseKeep's B2B type). The member-facing surface is the waiver gate inside the seller's hub, not a consumer product.

### URLs and view paths
| Field | Value |
|---|---|
| Base URL | `https://chargeshield.yazduniaca.workers.dev` |
| Experience view path | `/experiences/[experienceId]` |
| Dashboard view path | `/dashboard/[companyId]` |
| Live demo (no login) | `https://chargeshield.yazduniaca.workers.dev/demo` |
| Production app | `https://chargeshield.yazduniaca.workers.dev` |
| GitHub | `https://github.com/omnilertlab/whop-chargeshield` |
| Studio | `https://omnilert.tech` |
| Support | `hi@omnilert.tech` |

No `localhost`, no placeholder URL. The app renders in an iframe on whop.com (same-origin Worker + Static Assets + D1, per DECISIONS.md §D3).

### Icon
Upload `apps/chargeshield/creative/icon-512.png` (512×512 PNG). Shield-derived mark: OmniLertLab Shield arch (exact master geometry), centre dot replaced with a bold emerald checkmark = signed waiver / defense. Obsidian `#09090B` canvas, one accent (emerald `#10B981`), zero text, zero purple/cyan gradients. QC PASS at 512/192/48 and 16px legible (creative/QC.md). Reversed version (`icon-reversed.png`) exists if the form needs a light-background variant. Zero Whop name/logo/IP in the name or icon.

### Pricing tiers (must match `src/shared/tiers.ts` exactly)
| Tier | Price | Annual | Members | Packets | Alerts | Extras |
|---|---|---|---|---|---|---|
| Free | $0/mo | $0/yr | Up to 50 active members | 1 sample packet preview (render only, no Whop upload) | No | Waiver gate + access logs |
| Pro | $39/mo | $390/yr (save $78/yr, 2 months free) | Unlimited | Unlimited packets + 1-click Whop evidence upload | Yes — instant Discord/Telegram | — |
| Scale | $99/mo | $990/yr (save $198/yr, 2 months free) | Unlimited | Unlimited | Yes | Dispute analytics + CSV export, custom waiver templates per product, multi-admin audit trail |

- Annual is the default in both the landing toggle and the upgrade modal (correct for a $39/mo insurance product).
- Checkout is server-created per upgrade: `POST /api/v1/checkout-configurations`, variant title `ChargeShield Pro` / `ChargeShield Scale` (+ ` (Annual)` for annual), `billing_type: recurring`, `initial_price` 3900 / 9900 cents (monthly) or 39000 / 99000 cents (annual), currency `usd`, metadata `{company_id, plan, billing}`; frontend completes via `iframeSdk.inAppPurchase({planId, id})`; fulfillment from the `payment.succeeded` webhook only, never the browser (see §2 + §6).
- Free has no checkout configuration and no variant.
- **Open item (PulseKeep precedent, LISTING_PREP.md §4):** whether the dashboard offers a native "app pricing plans" UI in addition to the checkout-configuration path was NOT FOUND in the docs. If it exists at app creation, prefer the documented checkout path above and note the dashboard option in the submission report. Whop's fee / revenue share on app sales and any payout minimum were also never stated in any docs page checked — the dashboard/terms at KYC time are the source.

### Setup steps (for the listing / onboarding)
1. Install ChargeShield from the App Store into your Whop (1 click, approve the permissions in §2).
2. Set your refund policy in the dashboard (policy version + hash are stored with every signature).
3. Members see the waiver gate inside your hub from their first visit — one checkbox, one button, timestamped confirmation.
4. On Pro, connect a Discord webhook and enable Telegram alerts so dispute warnings reach you instantly.
5. When a dispute alert lands, open the dashboard countdown; when a dispute opens, review the assembled packet and submit it to Whop in one click.

---

## 2. Scopes (13, each with its own justification) + webhook

**Rule (PulseKeep precedent, DECISIONS.md §D7):** unique justification per permission — blank or copy-pasted justifications are rejected. Each justification below is distinct and tied to a specific endpoint or payload the app actually uses. Paste each next to its own permission in the app form.

| # | Scope | Justification (paste verbatim into the app form — one per permission, not copied) |
|---|---|---|
| 1 | `payment:dispute:read` | ChargeShield lists and retrieves the seller's disputes (`GET /disputes`, `GET /disputes/{id}`, `GET /disputes/summary`) so the dashboard can show every open dispute with its amount, reason, status, and evidence deadline. Without it, the command center has no disputes to display. |
| 2 | `payment:dispute` | ChargeShield stages evidence on a dispute (`PATCH /disputes/{id}`), submits the staged evidence to the processor (`POST /disputes/{id}/submit`), concedes a dispute when the seller chooses (`POST /disputes/{id}/accept`), and uploads extra evidence documents (`POST /disputes/{id}/upload_evidence`, up to 10 documents, 10 MB each, 25 MB total). Without it, the 1-click packet upload cannot work. |
| 3 | `payment:dispute_alert:read` | ChargeShield lists and retrieves early dispute alerts (`GET /dispute_alerts`, `GET /dispute_alerts/{id}`) so sellers see warnings — Visa TC40 / Mastercard SAFE, Ethoca, CDRN, RDR — before they become formal disputes, including whether an alert was auto-refunded. Without it, there is no early warning. |
| 4 | `payment:basic:read` | ChargeShield reads the amount, currency, status, decline code, and card brand/last4 of the payment behind each dispute and alert so the dashboard can price the risk in dollars and show which card was charged. Without it, disputes arrive with no amount and cannot be ranked or priced. |
| 5 | `member:basic:read` | ChargeShield reads the member record behind each dispute and alert — the buyer's identity and membership — so the waiver log and the dispute row can be matched to the same person, and so the access-activity proof is tied to a real member. Without it, disputes are anonymous rows with no member to match against the signed waivers. |
| 6 | `member:email:read` | ChargeShield reads the buyer's email from the dispute payload so the seller can identify who filed the dispute and match it to the signed waiver and access log for that email. Whop returns the buyer email as `null` without this scope, which would break the waiver-to-dispute match. |
| 7 | `member:phone:read` | ChargeShield reads the member phone field carried in the `dispute.created` and `dispute_alert.created` webhook payloads (Whop's own required-permission list for those events names this scope) so the full buyer record the processor reports is available for the evidence packet. ChargeShield never displays or alerts on a phone number it does not receive; the scope exists so the payload is complete. |
| 8 | `webhook_receive:disputes` | ChargeShield receives Whop's signed dispute events (`dispute.created`, `dispute.updated`, `dispute_alert.created`) at its webhook endpoint so a new dispute, a status change, or an early warning reaches the dashboard and the Discord/Telegram alerts instantly, without polling. Without it, no dispute event is ever delivered. |
| 9 | `plan:basic:read` | ChargeShield reads the plan fields carried in the `dispute.created` webhook payload (Whop's own required-permission list for that event names this scope) so the dispute row can show which product and variant the disputed payment bought. Without it, the payload's plan fields are withheld and the dispute cannot be tied to the product it concerns. |
| 10 | `access_pass:basic:read` | ChargeShield reads the access-pass fields carried in the `dispute.created` webhook payload (Whop's own required-permission list for that event names this scope) so the dispute can be matched to the member's access pass — the same pass the waiver gate and access log are recorded against. Without it, the payload's access-pass fields are withheld. |
| 11 | `company:basic:read` | ChargeShield reads the company/account fields carried in the `dispute.created` webhook payload (Whop's own required-permission list for that event names this scope) so each dispute is attributed to the correct installing company and cross-company isolation holds. Without it, the payload's company fields are withheld. |
| 12 | `webhook_receive:payments` | ChargeShield receives payment events (`payment.succeeded`, `payment.failed`) so a completed Pro/Scale upgrade can be fulfilled from the webhook (entitlement row written from the checkout metadata — never from the browser) and so a failed payment can be surfaced on the dashboard. Without it, upgrades can never activate. |
| 13 | `webhook_receive:memberships` | ChargeShield receives membership events (`membership.created`, `membership.updated`) so the waiver's membership id can be backfilled from the real membership record, and so a cancellation scheduled at period end (`cancel_at_period_end`) is recorded and the paid entitlement ends at the period end instead of lasting forever. Without it, waivers stay unmatched and cancelled plans never downgrade. |

### ⚠️ Conditional scope — verify at app creation, do NOT request upfront unless the live test fails
| Scope | Trigger | Reason |
|---|---|---|
| `checkout_configuration:create` | First live checkout-configuration creation returns 403 | `src/server/checkout.ts` creates the upgrade checkout via `POST /api/v1/checkout-configurations` (Current API, scope `checkout_configuration:create` per PulseKeep LISTING_PREP.md §3 live verification). DECISIONS.md §D11's 13-scope list does not include it. If the app-permission picker offers it and the first live checkout 403s, add it (+ `checkout_configuration:basic:read`, which PulseKeep verified is what keeps the checkout `metadata` — company id + plan — from returning `null` on `payment.succeeded`, breaking upgrade fulfillment). Record the exact outcome in the submission report; do not silently drop the upgrade path. |

### NOT requested — with reason
| Scope | Why ChargeShield does not ask for it |
|---|---|
| `payment:manage` | ChargeShield never creates refunds; it only reads disputes and stages/submits evidence. |
| `member:phone:read` — requested (see #7) | — |
| `promo_code:basic:read`, `shipment:basic:read` | ChargeShield is a digital-dispute app; it never reads promo codes and never ships anything. |
| `payment:resolution_center_case:read` | ChargeShield never reads resolution-center cases; disputes and alerts are its whole surface. |
| `developer:manage_webhook` | The production webhook is created by the developer in the Whop dashboard (a human action with the developer account), not by the app through the API — so the app itself does not need this scope. If the app-permission picker offers it, leave it off. |

### Webhook registration (app webhook, created in the Developer Dashboard)
| Field | Value |
|---|---|
| Endpoint URL | `https://chargeshield.yazduniaca.workers.dev/api/webhooks/whop` |
| API version | v1 (Standard Webhooks ONLY — legacy v2/v5 stopped receiving events end of Dec 6, 2026 PT) |
| `api_version_date` | `2026-12-04-3` (pin on every request via the `Api-Version-Date` header; pins ≥2026-08-14 carry `account_id` — read `account_id`, not `company_id`) |
| Events | `dispute.created`, `dispute.updated`, `dispute_alert.created`, `membership.created`, `membership.updated`, `member.created`, `member.updated`, `payment.succeeded`, `payment.failed`, `app_installation.created` |
| Secret | `ws_…` signing secret — **shown once at registration; Yuto pastes it** (see §5 human gates). Never in chat, files, or MEMORY.md. |

**Webhook mechanics (validation doc §2, live docs):** HMAC-SHA256 over `{webhook-id}.{webhook-timestamp}.{raw_body}` with the raw `ws_…` secret (do NOT strip the prefix, do NOT base64-encode it), header `v1,<base64>`, constant-time compare, 5-minute replay window, dedupe on `webhook-id`, respond 2xx in < 5 s, background work via `ctx.waitUntil`, at-least-once delivery with retries ~3 days (12 retries), unordered delivery. The server already implements all of this (QA-verified against fakes; live verification against real signatures is pending — see §6).
**Note on `membership.activated`:** the server's waiver-membership backfill also handles `membership.activated` (`webhooks.ts`). If the webhook form offers it alongside `membership.created/updated`, subscribe to it too and record that in the report; do not guess an event name that is not offered. There is **no dedicated cancel/deactivate event** — `membership.updated` carries `cancel_at_period_end` + `previous_attributes` (DECISIONS.md §D5); do not subscribe to `membership.canceled`.

### ⚠️ Flags — what could NOT be verified live, and what the app-creation flow may not offer
1. **Whether the app-permission picker offers `webhook_receive:*` as installable app permissions is UNVERIFIED** (same flag as PulseKeep LISTING_PREP.md §3). The docs describe them as API-key scopes; the permissions guide says apps declare permissions creators approve at install (max 100/app). If the picker lacks one of the 13 scopes, do NOT silently drop the feature: record the exact picker contents in the submission report, and fall back to the documented alternative (dashboard-created webhook + the developer account's own API key) only with an explicit note.
2. **`checkAccess` "no scope" is a docs inference, not a live call.** The Check User Access operation definition lists no scopes; the auth guide calls it "with the app's API key". No live `checkAccess` call has been made yet (no app/API key exists). The first real `checkAccess` call with the app API key is the final proof. If it 403s, the error will name the missing scope; add exactly that scope and re-test. Do not pre-emptively request a guessed scope.
3. **Stage attachment format unverified live (QA D-12).** The validation doc says Whop attachments take `{ id: file.id }` objects; the server types/sends stage attachment fields as strings. Whether Whop accepts bare strings is unverifiable until the app + a real dispute exist. The sandbox test (§4, step e) must stage evidence against a real dispute and record the outcome; if Whop rejects strings, fix the format before submission.
4. **`payment.succeeded` exact required-permission list was not opened live.** `payment.failed` and `payment.requires_action` were verified (same 11-scope list in PulseKeep's prep); `payment.succeeded` follows the same event-page pattern but its exact list is unverified. Verify it when registering the webhook — fulfillment depends on its `metadata` field.
5. **No scope exists in the docs for `app_installation.created` / `.deleted`.** Install/uninstall events arrive on the app-owned webhook (`resource_id` = app id) with no separate `webhook_receive:*` scope seen anywhere in the docs. If the webhook registration form asks for an install-event scope, record its exact name rather than guessing.

---

## 3. Gallery plan

**Whop form maximum: 8 images** (as PulseKeep found — LISTING_PREP.md §2). The plan below uses all 8 slots. Upload in this order; do not reorder (the story order is the positioning order: gate → proof → warning → command center → packet → protected revenue → pricing).

**Icon (listing icon, separate from the 8 gallery slots):** `apps/chargeshield/creative/icon-512.png` (512×512, QC PASS at every size incl. 16px).

| # | File | Headline | What it shows | Source |
|---|---|---|---|---|
| 1 | `creative/gallery/slide-01.png` | Every dispute arrives pre-answered | Cover — landing hero (locked headline + subcopy), fee strip ($15 / $29 / 1%, real numbers) as a bottom bento row. No metrics beyond the real fee numbers. | `/` hero |
| 2 | `creative/gallery/slide-02.png` | Members sign before they enter | Signed waiver gate — Policy v1.2, hash `sha256:9…`, accept checkbox → signed confirmation. Callout chips: "Policy v1.2", "hash stored", "timestamped". SAMPLE DATA badge. | `/demo` waiver tab (signed) |
| 3 | `creative/gallery/slide-03.png` | Every open logged as proof | Access-activity proof — waiver log, 4 waivers on record (Alex M., Priya S., Dan K. Signed; Maya R. Pending) + access timeline (5 events, Nov 18–Dec 4). SAMPLE DATA badge. | Dashboard waiver log (corrected 4-waiver mock) |
| 4 | `creative/gallery/slide-04.png` | Warned early. Deadline counting down. | Early-warning alert + countdown — early fraud warning $49 (+$29 fee) + RDR $99 auto-refunded, "Why early matters" card, Discord/Telegram chips, 1d 6h countdown. SAMPLE DATA badge. | `/demo` warning tab |
| 5 | `creative/gallery/slide-05.png` | Every open dispute, one screen | Open disputes command center — both rows (Sam O. $99, 6h 59m rose; Jordan L. $49, 1d 6h amber) with reason/code/card/fee. SAMPLE DATA badge. | `/dashboard/:id` open-disputes band |
| 6 | `creative/gallery/slide-06.png` | One click. Bank-ready packet. | 1-click evidence packet — assembled bundle (waiver + access log + billing receipt + terms), cursor on the stage/submit action. SAMPLE DATA badge. **Documented substitution:** the live packet page is a mostly-empty stage form (correct app behaviour for an unstaged dispute), so this slide uses the `/demo` packet-preview tab instead — noted in PLAN.md, not silently substituted. | `/demo` packet tab |
| 7 | `creative/gallery/slide-07.png` | Protected revenue, counted honestly | Protected revenue + win-rate gauge — $1,847 / 67% / 4 waivers with the definition line ("membership revenue covered by a signed waiver"). Big SAMPLE DATA badge. Gauge legend counts deliberately excluded (the demo fixture's legend counts implied 75% against the 67% win rate; the slide shows the donut + 67% only). | Landing counters + gauge donut |
| 8 | `creative/gallery/slide-08.png` | Free to install. Pro when it pays. | Pricing — all 3 tiers (Free $0/yr, Pro $390/yr "Most popular", Scale $990/yr), annual toggle, "One $15 dispute fee pays for a month of Pro", "Billed through Whop; cancel anytime." + PulseKeep suite link. No SAMPLE DATA badge (real pricing). | `/#pricing` |

All 8 slides: 1920×1080 PNG, dark obsidian `#09090B`, emerald/amber/rose only, icon + ChargeShield wordmark top-left, slide number top-right, framed browser chrome around every screenshot (never raw unframed), footer `ChargeShield · hi@omnilert.tech`. Per-slide QC PASS (creative/QC.md). No invented metrics, no fake reviews, no fake win rates, no "AI-powered" copy, no em dashes in slide copy.
**Build record honesty (PLAN.md):** headless Chromium in this VM cannot reach the live host (same egress block QA hit), so captures come from a local `vite preview` of the byte-identical `dist/` (live JS/CSS SHA-256 matched at build time); token-gated Experience/Dashboard/Packet shots use `/api/*` mocked from `src/client/lib/demo.ts` fixtures. After the listing is live, re-check slide 1 against the submitted display line for message match (CRO_AUDIT.md §1.5).

**Supporting video assets (NOT gallery uploads — the Whop form takes images; use for social/storefront if the form accepts a video, otherwise link the demo):**
| File | Duration | Dimensions |
|---|---|---|
| `creative/videos/chargeshield-intro-45s.mp4` | 45.00 s | 1920×1080 (16:9) |
| `creative/videos/chargeshield-intro-45s-square.mp4` | 45.00 s | 1080×1080 (1:1) |
| `creative/videos/chargeshield-intro-45s-vertical.mp4` | 45.00 s | 608×1080 (9:16) |
| `creative/videos/chargeshield-adhook-15s.mp4` | 15.00 s | 1920×1080 (16:9) |
| `creative/videos/chargeshield-adhook-15s-square.mp4` | 15.00 s | 1080×1080 (1:1) |
| `creative/videos/chargeshield-adhook-15s-vertical.mp4` | 15.00 s | 608×1080 (9:16) |

All six ffprobe-verified (exact 45.00/15.00 s, H.264/AAC, 30 fps), no AI voiceover, no watermark, CC0 foley (VIDEO_NOTES.md). Structure: problem ($15/$29/1%) → waiver gate + access proof → early warning + countdown → packet + 1-click upload → pricing/CTA end card. **Known minor:** the vertical video's caption c6 overlaps a card's lower text (still readable; documented in CRO_AUDIT.md §1.5).

**Do NOT use as gallery images:** any shot showing the "Sign in via Whop" / 503 `app_not_configured` state, any error state, any 404 page, or any raw unframed screenshot. Gallery images **may** show the app running inside Whop (the Whop sidebar/chrome around the iframe is allowed by the listing rules); what is forbidden is putting Whop IP into the app's own name/icon/gallery *content*. Do not add a Whop logo to any image, do not title any image "Whop" anything, and do not crop screenshots to hide that they are inside Whop — the iframe context is the proof. Crop only browser chrome outside the page (bookmarks bar, OS UI), never the app content.

---

## 4. Sandbox test plan (hidden sandbox product `prod_nfhzExS1Uflny`)

**Same sandbox product as PulseKeep** ('OmniLertLab App Sandbox', Hidden, business `biz_W9Dy1EQhbwsG7h`). Run only after §5 steps (i)–(iv) are complete (app exists, `WHOP_APP_ID` set + redeployed, secrets set). $0 — sandbox only, no real money, test payments only.

| Step | Action | Expected result |
|---|---|---|
| (a) | Install ChargeShield onto OmniLert Lab; add it to the sandbox product; create the experience. Open the experience as a test member with an **unmapped** `experience_id` (no company/experience mapping exists yet). | **Day-0 waiver gate renders, no error.** The gate shows the default policy (version + hash), one checkbox + "Sign & enter" button, and the "your access is logged as proof" note. No error state, no setup card, no 503. (QA-verified Day-0 behaviour; this is the live proof.) |
| (b) | As the test member, check the box and click "Sign & enter". Then open the seller dashboard as an admin. | **Waiver appears in the dashboard waiver log.** The signed waiver shows with member name, timestamp, policy version + hash; the "Signed waivers" count increments; the protected-revenue counter moves. A second identical sign returns the existing waiver (idempotent — no duplicate row, QA D-5 fix). |
| (c) | Open the seller dashboard (`/dashboard/[companyId]`) in the Whop iframe at 980×720. | **Dashboard renders fully:** Protected Revenue stat + win-rate gauge (gauge shows "—" with "Win rate appears after your first dispute is decided" — honest empty state, not a fake number), open-disputes panel (honest "No disputes yet — your signed waivers are already building your next evidence packet" when empty), early-warnings panel, waiver log with search, alert settings. No console errors, no horizontal overflow. |
| (d) | Open the evidence packet preview (demo packet tab in the sandbox, or a real dispute's packet page if a test dispute exists). | **Evidence packet preview renders:** dispute summary, signed waiver, access-activity log, billing receipt, terms + policy, as a printable bundle; stage/submit/accept controls present with explicit confirm states; on Free, stage/submit/accept open the Pro upgrade modal (402-gated) instead of submitting. |
| (e) | Fire a real test webhook delivery from the Whop dashboard (test button or `POST /api/v1/webhooks/{id}/test`); check the Worker log / webhook receipt. Then, if a test dispute exists in the sandbox, stage evidence against it via the dashboard. | **Webhook test deliveries return 200** (2xx in < 5 s, HMAC verified against the real signature, deduped on `webhook-id`). **Stage against a real dispute succeeds** (or returns Whop's exact error — record it verbatim; this is the live proof for the QA D-12 attachment-format question: bare strings vs `{ id: file.id }` objects). If no test dispute can be created in the sandbox, record that explicitly and do not fake one — the stage/submit/accept/upload live verification stays open until a real dispute exists. |

**If any step fails:** record the exact error/status/body, stop the submission at that step, and report back — do not work around a failure by staging fake data. In particular: never stage a fake dispute row, never fake a risk row, never fake a webhook 200. The honest empty state is always the correct capture.

**Optional (only if a sandbox test payment can be made):** first live checkout creation (Pro $39) + sandbox test purchase — confirm the §2 conditional scope (`checkout_configuration:create`) is not needed, and that `payment.succeeded` metadata maps the entitlement (company id + plan). Decide the cancel-at-period-end entitlement behaviour from the live test (the code now downgrades to Free at period end — QA D-2 fix verified — but confirm the live `membership.updated` payload carries the period end as expected).

---

## 5. EXACT device-Chrome browser task brief (copy-paste ready for the parent)

> **ChargeShield submission — device-Chrome browser task (local Chrome ONLY, never the cloud browser).**
> **Precondition: the live audit browser task must finish first. This task runs AFTER it, in its own window. Do not start it while the audit task is running.**
> **Standing rules:** logins ALWAYS via Yuto's own Chrome (never via a cloud browser, never via a secure-entry card login). Secrets are NEVER pasted in chat, files, or MEMORY.md — Yuto pastes the webhook secret and the Telegram token directly into the Cloudflare dashboard himself (see steps ii and iv). Report only identifiers and set/not-set status, never values.
> **Context:** ChargeShield is App #2 (OmniLertLab Whop Studio). Live app https://chargeshield.yazduniaca.workers.dev (Worker 0.1.0, D1 `omnilert-chargeshield-db`, repo https://github.com/omnilertlab/whop-chargeshield, 77/77 tests, QA PASS). Business OmniLert Lab `biz_W9Dy1EQhbwsG7h`. Sandbox product 'OmniLertLab App Sandbox' `prod_nfhzExS1Uflny` (Hidden). Full spec, scopes, gallery plan, and sandbox test plan: `~/workspace/whop-studio/apps/chargeshield/SUBMISSION.md` (§1–§4). PulseKeep is FROZEN — do not touch it, its Worker, or its submitted listing.
>
> **Step (i) — Create the ChargeShield app in the Whop Developer Dashboard.**
> Go to the Whop Developer Dashboard (business OmniLert Lab `biz_W9Dy1EQhbwsG7h`), create a new app. Enter exactly: name `ChargeShield`; tagline `Signed waivers, access proof, and early-warning dispute alerts for Whop sellers.`; full description from SUBMISSION.md §1 (paste verbatim); category **Finance & Payments**; app type **B2B**; base URL `https://chargeshield.yazduniaca.workers.dev`; experience path `/experiences/[experienceId]`; dashboard path `/dashboard/[companyId]`; support email `hi@omnilert.tech`; links — live demo `https://chargeshield.yazduniaca.workers.dev/demo`, GitHub `https://github.com/omnilertlab/whop-chargeshield`, studio `https://omnilert.tech`. Request the **13 scopes** in SUBMISSION.md §2, pasting each scope's own justification next to it (never copy-paste one justification onto another). Pricing tiers: Free $0 / Pro $39/mo ($390/yr) / Scale $99/mo ($990/yr). Upload the icon `apps/chargeshield/creative/icon-512.png` (512×512). **Record the app id (`app_…`)** and report it back. If the permission picker lacks any of the 13 scopes, STOP that scope, record the exact picker contents verbatim, and continue with the rest — do not silently drop the feature and do not guess a substitute scope.
>
> **Step (ii) — Create the app webhook and record the secret.**
> In the Developer Dashboard, register the production v1 webhook: endpoint `https://chargeshield.yazduniaca.workers.dev/api/webhooks/whop`, API version **v1**, `api_version_date` `2026-12-04-3`, events `dispute.created`, `dispute.updated`, `dispute_alert.created`, `membership.created`, `membership.updated`, `member.created`, `member.updated`, `payment.succeeded`, `payment.failed`, `app_installation.created`. **The `ws_…` secret is shown ONCE — Yuto pastes it directly into the Cloudflare dashboard himself in step (iv); the agent must never see, print, or store it.** Report only: secret set/not-set status. If the form asks for an install-event scope or offers `membership.activated`, record its exact name — do not guess.
>
> **Step (iii) — Set WHOP_APP_ID + redeploy + re-verify.**
> Set the real app id from step (i) as `WHOP_APP_ID` in **BOTH** `apps/chargeshield/wrangler.toml` (`[vars]`) **AND** `~/workspace/whop-studio/scripts/deploy_chargeshield.py` (metadata plain_text bindings) — both must match, because every deploy REPLACES plain dashboard vars with the script's vars (a dashboard-set WHOP_APP_ID was wiped on a PulseKeep deploy on 6 Dec 2026; secrets survive deploys, plain vars do not). Then run `python3 ~/workspace/whop-studio/scripts/deploy_chargeshield.py` from the app dir and re-verify live: `GET /health` 200 `{"ok":true,"service":"chargeshield","version":"0.1.0"}`, `GET /` 200, `GET /demo` 200, no-token `GET /api/experience/exp_x` 401, `POST /api/webhooks/whop` no longer 503 `webhook_not_configured` (it should now attempt HMAC verification). Confirm the deployed bindings list the new app id (read-only check via the Cloudflare API settings endpoint). Confirm still zero new Cloudflare Cron Triggers (account total stays 1).
>
> **Step (iv) — Set the secrets in the Cloudflare dashboard.**
> In the Cloudflare dashboard (Worker `chargeshield`), set as **secrets** (never plain vars, never in chat/files): `WHOP_API_KEY` (the app API key from step i), `WHOP_WEBHOOK_SECRET` (the `ws_…` secret from step ii — **Yuto pastes it himself**), `TELEGRAM_BOT_TOKEN` (**Yuto pastes it himself — verify FIRST that the token belongs to @ZCODE_mehrshadbot**, the 4 Dec @omnijobbot mix-up must not repeat; the token value lives only in Cloudflare's secret store and is never returned). **Human gate:** steps (ii) and (iv) cannot complete without Yuto pasting the two secrets in the dashboard. After setting, re-check `/api/health` (or the Worker health endpoint) — if a dashboard secret save reverts the Worker to a stale script version (this happened TWICE to SplitCraft on 6 Dec: 1.0.5→1.0.4, 1.0.6→1.0.4), re-deploy via the API script and re-verify. Report each secret as set/not-set only, never its value.
>
> **Step (v) — Install + sandbox test.**
> Install ChargeShield onto OmniLert Lab, add it to the sandbox product `prod_nfhzExS1Uflny`, create the experience, then run the sandbox test plan in SUBMISSION.md §4 in order: (a) Day-0 waiver gate renders on the unmapped experience, no error; (b) sign a waiver → it appears in the dashboard waiver log; (c) dashboard renders (protected revenue, gauge, disputes, alerts); (d) evidence packet preview renders; (e) webhook test deliveries return 200. Record the expected-vs-actual result for each step. If a step fails, record the exact error and stop the submission at that step — do not fake data. Optionally, if a sandbox test payment is possible, run the first live checkout (Pro $39) + test purchase and confirm the §2 conditional scope is not needed and `payment.succeeded` metadata maps the entitlement.
>
> **Step (vi) — Stage the listing and submit for review.**
> Stage the listing with the icon + the 8 gallery slides in order from SUBMISSION.md §3 (`creative/gallery/slide-01.png` … `slide-08.png`) + the copy in §1. **Pre-submit gate (Yuto-only, before Submit for Review): Yuto completes Whop identity verification (KYC) + a bank/payout method** — personal Verifications page (`https://whop.com/@me/settings/verifications/`) and business Verifications (`https://whop.com/dashboard/biz_W9Dy1EQhbwsG7h/settings/verifications/`). As of the Phase 1 audit: payout recipient "Not set up", Payouts capability Inactive. This blocks paid-app payouts, not the build, the sandbox test, or the listing draft. **Yuto reviews the finished listing and gives final approval to submit.** Only then click **Submit for Review** in the Developer Dashboard (Developer → Your apps → Submit app) and verify the status flips to **In Review / Pending**. Do not submit before the KYC step — a paid app with inactive payouts risks a review hold. After submission: watch the dashboard/Gmail for the review outcome. If review requests changes, fix exactly what is asked and resubmit — do not redesign the listing in response to a review note.
>
> **Human gates (explicit):** (1) Yuto pastes the webhook secret (`ws_…`) into the Cloudflare dashboard himself — shown once, never in chat/files. (2) Yuto pastes the Telegram token himself after verifying it belongs to @ZCODE_mehrshadbot. (3) Yuto completes KYC + payout method before Submit for Review. (4) Yuto gives final approval on the finished listing before submission. **Local Chrome only, never the cloud browser. The live audit browser task must finish first — this browser work runs AFTER it, in its own window.**

---

## 6. Post-app-creation wiring checklist (blocked on the app existing — not copy)

These items cannot be done until the app id / listing URL / API key / webhook secret exist. None of them is copy work; each is a code or live-verification task for the parent after §5 steps (i)–(iv).

| # | Item | Source | Exact work | Status / gate |
|---|---|---|---|---|
| 1 | **SHIP-BLOCKER #1 — Install-CTA path.** Every CTA dead-ends at `/demo` today. | CRO_AUDIT.md §5 fix #1 | At app creation, wire the Whop listing URL into: `src/client/components/TopNav.tsx` (gain "Install free"), `src/client/pages/Landing.tsx` (hero row becomes "See the live demo" + "Install free"; pricing buttons become "Install Free / Pro / Scale", demo as secondary), `src/client/pages/Demo.tsx` (footer EmptyState gains an "Install ChargeShield free" button). Also move the PulseKeep suite link OUT of the hero CTA row (keep it in the footer and dashboard, where cross-sell belongs). Do not invent a URL before the app exists. | Blocked on the listing URL (§5 step i). |
| 2 | **SHIP-BLOCKER #2 — og:image / twitter:image.** Shares render as bare text. | CRO_AUDIT.md §5 fix #2 | Add `og:image` + `twitter:image` to `index.html` (`<head>`), pointing at the hosted `icon-512.png` (or a 1200×630 render of gallery slide-01). One-line-class change; the asset already exists. | Unblocked by app creation (asset exists) — do with fix #1. |
| 3 | **SHIP-BLOCKER #3 — HSTS + nosniff headers.** Verified absent by fresh curl 2026-12-06 22:29 UTC (no `Strict-Transport-Security`, no `X-Content-Type-Options` on `/`, `/health`, `/api/nope`). | CRO_AUDIT.md §5 fix #3; QA_REPORT.md §5 + §7 item 7 | Add `Strict-Transport-Security` (staged max-age first) and `X-Content-Type-Options: nosniff` to Worker/API responses, via `src/worker.ts` response headers or a Cloudflare Transform Rule. Verify with `curl -s -D - -o /dev/null https://chargeshield.yazduniaca.workers.dev/ \| grep -iE "strict\|nosniff"`. | **Parent approval PENDING since QA item 7 — do NOT implement without it.** The audit re-confirms the gap is still live; approve and ship it. |
| 4 | **Live verification — Whop API paths.** Vitest fakes cover the logic (77/77); live paths are unverifiable until the app exists. | CRO_AUDIT.md §8; QA_REPORT.md §8.6 | Once the key/secret exist, verify live: (a) stage / submit / accept / `upload_evidence` against a **real** Whop dispute — incl. whether Whop accepts stage attachment fields as bare strings or requires `{ id: file.id }` objects (QA D-12); (b) webhook HMAC against **real** Whop signatures (`dispute.created` / `dispute.updated` / `dispute_alert.created`), incl. replay + idempotency under real delivery; (c) checkout-configuration creation + `iframeSdk.inAppPurchase` in the Whop hub (the modal degrades to a support message without it). Record each outcome verbatim; fix only what the live result proves broken. | Blocked on app + key + secret (§5 steps i–iv) and, for (a), a real dispute. |
| 5 | **First live `checkAccess` call.** Docs inference only (no scope named in the operation definition). | LISTING_PREP.md §3 flag 1 (applied to ChargeShield) | First real `checkAccess` call with the app API key is the final proof it needs no scope. If it 403s, the error names the missing scope — add exactly that scope and re-test. Do not pre-emptively request a guessed scope. | Blocked on the API key (§5 step i). |
| 6 | **POST-SHIP (not blocking submission) — audit fixes #4–#7.** | CRO_AUDIT.md §5 fixes #4–#7 | #4 Free usage meter ("X / 50 members" on the Signed waivers stat; packet-preview state on the packet page) + decide the "1 packet preview" rule in writing (enforce the cap server-side, or drop the "1" and let Free render its own packets read-only) and make the FAQ copy match. #5 3-step getting-started checklist on the empty dashboard (set policy → connect Discord webhook → first member signs) + post-upgrade step in the UpgradeModal done state. #6 "This week" strip on the dashboard (waivers signed this week, protected-revenue change, open deadlines) — on-open, no cron; a weekly digest needs separate parent approval (quota 1/5 used). #7 Per-IP/per-token rate limiting (429) on `POST /api/experience/:id/waiver`, `POST /api/experience/:id/access`, `POST /api/checkout`, and the webhook endpoint. | Post-ship. Do not hold the submission for these. |

**Also carried forward (not blocking):** QA R-1 (LOW, CRO_AUDIT §3 humanizer — the dashboard footer sentence "The gauge above is null until your first dispute is decided." renders conditionally on `dispute_win_rate === null` in source; the audit did NOT reproduce it — if it reappears in a screenshot, the mock fixture's `win_rate`, not the render, is the suspect); "Most popular" badge on Pro (deliberate choice — the real default tier, QA V-3); the `deadline_reminder_hours` legacy field is stored-but-ignored by design (event-driven only — QA D-1 fix verified, no reminder chips anywhere); `webhook_receipts` is never pruned (unbounded growth — lazy prune or retention cleanup once a trigger exists, QA D-13); dashboard reads D1 only and never live-syncs from Whop (accepted webhook-driven trade-off, QA D-8); unknown dispute status defaults to `"needs_response"` (QA D-10 — preserve the raw status or default unknown statuses to non-open, post-ship).

---

## 7. PulseKeep-side Suite cross-link — POST-APPROVAL item (record only, do NOT implement now)

**Add "Defend your revenue from friendly-fraud chargebacks with ChargeShield" to the PulseKeep dashboard once PulseKeep is approved.**
- **Status: RECORDED, NOT IMPLEMENTED.** PulseKeep is FROZEN until its review completes — do not touch `~/workspace/whop-studio/apps/pulsekeep/`, its Worker, or its submitted listing.
- The ChargeShield side already links to PulseKeep (landing hero, footer, dashboard header — CRO_AUDIT.md §6.1). The loop is one-way until PulseKeep links back; the hero placement on ChargeShield's side is itself a leak (fix #1 in §6 moves it to footer/dashboard only).
- **Trigger:** PulseKeep review outcome = approved. Then, in a separate task, add the cross-link to the PulseKeep dashboard (copy above, linking to the ChargeShield listing URL once it exists) and re-verify PulseKeep's QA gate after the change.

---

## Appendix — submission facts at a glance

| Fact | Value |
|---|---|
| App | ChargeShield (App #2) |
| Business | OmniLert Lab `biz_W9Dy1EQhbwsG7h` |
| Sandbox product | 'OmniLertLab App Sandbox' `prod_nfhzExS1Uflny` (Hidden) |
| Live app | https://chargeshield.yazduniaca.workers.dev (Worker 0.1.0) |
| D1 | `omnilert-chargeshield-db` (`109eedae-02cc-4f4b-912f-8e56cb1750de`) |
| Repo | https://github.com/omnilertlab/whop-chargeshield |
| Tests | 77/77 Vitest pass; QA PASS (2026-12-06 ~22:00 UTC) |
| Category | Finance & Payments |
| Pricing | Free $0 / Pro $39/mo ($390/yr) / Scale $99/mo ($990/yr) |
| Scopes | 13 (see §2) + 1 conditional (`checkout_configuration:create`, verify at app creation) |
| Webhook | `https://chargeshield.yazduniaca.workers.dev/api/webhooks/whop`, v1, `2026-12-04-3`, 10 events |
| Gallery | 8 slides 1920×1080 + icon-512.png (form max: 8 images) |
| Videos | 45s intro + 15s hook × 16:9/1:1/9:16 (6 files, supporting assets) |
| Support | hi@omnilert.tech |
| Spend | $0 |
| Status | **NOT SUBMITTED** — browser work pending with the parent (§5) |

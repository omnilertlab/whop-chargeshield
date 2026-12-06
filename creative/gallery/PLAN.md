# ChargeShield Gallery — 8-Slide Plan (BUILT 2026-12-06)

Status: **BUILT — `gallery/slide-01.png` … `slide-08.png` (1920×1080).**
QA passed (QA_REPORT.md §8, re-check PASS). All 8 slides visually inspected
per-slide; QC in `creative/QC.md` (Gallery section). Build script:
`gallery/build_gallery.py` (PIL, deterministic from `gallery/raw/` captures);
capture harnesses: `gallery/capture_gallery.mjs`, `recapture.mjs`,
`recapture_packet.mjs`, `recapture_waiver.mjs`, `recapture_gauge.mjs`,
`measure_hero.mjs`.

## Rules (locked)

- 1920×1080 PNGs, `gallery/slide-01.png` … `slide-08.png`.
- Storytelling mockups per stageshow: framed real UI from the live app via
  Playwright screenshots + stageshow framing (browser chrome, bento feature
  cards, cursor walkthroughs). **Never raw unframed screenshots.**
- Dark obsidian `#09090B` canvas; emerald `#10B981` (protected/won), amber
  `#F59E0B` (warnings/countdowns), rose `#F43F5E` (open disputes/fees) only.
  No purple/cyan neon gradients. Inter/system stack. Icon top-left or
  top-right on every slide for brand continuity.
- Headlines are 4–6 words, benefit-led, in the positioning order:
  waiver gate → access proof → early warning → command center → packet →
  protected revenue → pricing. Evidence is the closer, never the headline.
- **Numbers:** only real numbers or clearly labelled sample data.
  Real (verified live 2026-12-06): $15/dispute fee, $29/early-alert fee,
  1% dispute-rate threshold, pricing Free $0 / Pro $39/mo ($390/yr) /
  Scale $99/mo ($990/yr), "annual saves two months".
  Sample (must carry a visible "Sample data" badge on the slide): protected
  revenue $1,847, win rate 67%, 4 signed waivers, demo dispute Jordan L.
  $49, evidence due 1d 6h, +$15 fee if lost, Northside Trading hub,
  Policy v1.2 / sha256:9….
- No invented metrics, no fake reviews, no fake win rates, no "AI-powered"
  copy (FAQ: ChargeShield assembles evidence; the seller decides what to
  submit; it never writes AI letters).
- Support: `hi@omnilert.tech`. Suite link: PulseKeep
  `https://pulsekeep.yazduniaca.workers.dev` (slide 8 footer only).

## Sources (verify live at build time)

- Live app: `https://chargeshield.yazduniaca.workers.dev`
  - `/` Landing (locked headline, 4-step flow, pricing, FAQ)
  - `/demo` Demo (waiver signing, open dispute, early warning, packet
    preview — all "Sample data" badged; NOTE: DESIGN_NOTES flagged a
    /demo routing gap, but the route rendered live on 2026-12-06 21:40 UTC —
    re-check at build time; if it 404s, use Landing + Dashboard routes only
    and note it in QC.md)
  - `/experiences/:id` Waiver-gate Experience (Day-0 safe on unmapped id)
  - `/dashboard/:id` Dispute Defense Command Center (gauge, countdowns,
    waiver log, alert settings)
  - `/dashboard/:id/disputes/:disputeId` Evidence packet page
- Playwright (installed in `~/workspace/whop-studio/apps/chargeshield/`,
  chromium in `~/.cache/ms-playwright/`): screenshots at 1440×900 desktop;
  390×844 mobile crop only if a slide needs it. Dark theme default; check
  one light-theme frame per slide only if time allows — dark is the gallery
  standard.
- Icon: `creative/icon-512.png` (this folder).

## Slide-by-slide

### 01 — Cover
- Headline (5 words): **"Every dispute arrives pre-answered"**
- Source: `/` hero (locked headline "Every member signs before they
  access. Every dispute arrives with its proof already built." + subcopy).
- Framing: full-bleed framed browser window, icon + ChargeShield wordmark
  top-left, fee strip ($15 / $29 / 1%) as a bottom bento row. No metrics
  beyond the real fee numbers.
- Notes: the cover sells the gate, not the packet.

### 02 — Signed waiver gate
- Headline (5 words): **"Members sign before they enter"**
- Source: `/demo` waiver tab (Policy v1.2, hash sha256:9…, accept checkbox)
  or `/experiences/:id` if a stable sample id exists.
- Framing: browser frame + cursor walkthrough (cursor on the accept
  checkbox → signed confirmation state). Callout chips: "Policy v1.2",
  "hash stored", "timestamped". "Sample data" badge.
- Notes: this is the lead feature — give it the clearest frame.

### 03 — Access-activity proof
- Headline (5 words): **"Every open logged as proof"**
- Source: `/demo` proof view / dashboard waiver log (member, policy
  version + hash, timestamp) + access-activity lines.
- Framing: bento — left: waiver-log row (Alex M. sample); right: access
  timeline chips ("page view", "content opened"). "Sample data" badge.
- Notes: copy line "When a member claims they never got what they paid
  for, the log says otherwise — with dates." (landing, real copy).

### 04 — Early-warning alert + countdown
- Headline (5 words): **"Warned early. Deadline counting down."**
  (counts as 5 words: Warned / early / Deadline / counting / down)
- Source: dashboard early-warning row / landing "A deadline, ticking"
  (Jordan L. $49, "Evidence due in 1d 6h left", +$15 fee if lost).
- Framing: amber alert card + live countdown, Discord/Telegram chips.
  Countdown threshold colours per DESIGN_NOTES (>48h neutral, 24–48h
  amber, <24h rose). "Sample data" badge.
- Notes: the $29 early-alert fee is the real stakes line.

### 05 — Open disputes command center
- Headline (5 words): **"Every open dispute, one screen"**
- Source: `/dashboard/:id` open-disputes list (status badges, reason/code,
  card brand/last4, amount + fee, countdown per row).
- Framing: framed dashboard window, hard crop on the disputes panel;
  rose for open, emerald for prevented/won. Empty-state line available
  ("No disputes yet — your signed waivers are already building your next
  evidence packet") — use it only if the live dashboard is empty.
- Notes: no invented dispute counts; show exactly what the live
  dashboard shows, labelled sample if demo data.

### 06 — 1-click evidence packet
- Headline (5 words): **"One click. Bank-ready packet."**
- Source: `/dashboard/:id/disputes/:disputeId` packet page (waiver +
  access log + billing receipt + terms, printable bundle).
- Framing: browser frame + cursor on the stage/submit action; packet
  contents as a stacked-document satellite card (stageshow tilted-stack).
  "Sample data" badge. Note "You review it — you decide what to submit."
- Notes: evidence is the closer — slide 6 of 8, not the cover.

### 07 — Protected revenue + win-rate gauge
- Headline (4 words): **"Protected revenue, counted honestly"**
- Source: dashboard gauge (DisputeWinRateGauge) + landing "Protected
  revenue, counted honestly" block.
- Framing: bento — gauge left, protected-revenue stat right, definition
  line ("membership revenue covered by a signed waiver"). Big
  "Sample data" badge; sample numbers $1,847 / 67% / 4 waivers ONLY with
  the badge visible.
- Notes: if QA changed the gauge (counts gap in DESIGN_NOTES §3), show
  the final gauge as-is; never draw a win rate the app doesn't show.

### 08 — Pricing + Free-to-install CTA
- Headline (6 words): **"Free to install. Pro when it pays."**
- Source: `/` pricing (Free $0 / Pro $390/yr / Scale $990/yr, annual
  toggle, "One $15 dispute fee pays for a month of Pro").
- Framing: three-tier bento cards, Pro highlighted ("Most popular"),
  CTA bar: "Install free — hi@omnilert.tech" + PulseKeep suite link.
- Notes: monthly equivalents $39/mo / $99/mo in small print; "Billed
  through Whop; cancel anytime." (real copy).

## Build record (2026-12-06, what actually happened)

- **Live re-verification:** all five routes curl 200 live
  (`/`, `/demo`, `/experiences/exp_demo`, `/dashboard/biz_demo`,
  `/dashboard/biz_demo/disputes/dspt_demo_open`, plus `/health` 200).
  Live JS/CSS SHA-256 identical to local `dist/` byte-for-byte
  (`index-B7ExswXd.js` `4ebfacfa…`, `index-q-NvOJMz.css` `432658a1…`),
  0 em dashes in the live bundle. QA's "last copy fix" is the live build.
- **Fallback (documented, not silent):** headless Chromium in this VM
  cannot reach the live host (same egress block QA hit in QA_REPORT.md
  §4), so screenshots come from a local `vite preview` of the
  hash-identical `dist/`. `/experiences/:id` and `/dashboard/:id` are
  token-gated (401 without a token), so Experience/Dashboard/Packet shots
  use the local preview with `/api/*` mocked from `src/client/lib/demo.ts`
  fixtures (Policy v1.2, `sha256:9f2c…`, $1,847 protected, 67% win rate,
  4 waivers, Jordan L. $49). Landing + `/demo` need no API and render
  identically live and local.
- **Slide 6 source change:** the live packet page (`/dashboard/:id/disputes/:id`)
  is a mostly-empty stage form (correct app behaviour for an unstaged
  dispute), so slide 6 uses the `/demo` packet-preview tab instead — it
  shows the assembled bundle (waiver + access log + billing receipt +
  terms). Noted here, not silently substituted.
- **Slide 3 mock correction:** the first dashboard capture reused QA's
  mock, which returned `total: 1` against `waivers_total: 4` (QA V-4
  mock artifact). Re-captured with the corrected mock returning all 4
  `DEMO_WAIVERS` (Alex M., Priya S., Dan K. signed; Maya R. pending),
  `total: 4` — now matches the dashboard header.
- **Slide 7 gauge:** the demo gauge's legend counts ("Won + prevented 3 ·
  Lost 1 · Based on 4 resolved") disagree with the displayed 67% win rate
  (3/4 = 75%, not 67%; the 67% comes from `win_rate: 2/3`). This is the
  app's own demo fixture, not a gallery invention. The gallery shows the
  donut + 67% only (DSF-3 clip) and never repeats the legend counts;
  slide copy claims only $1,847 / 67% / 4 waivers. Flagged in QC.md for
  the parent; not a gallery blocker.
- **Slide 2 re-capture:** the first signed-waiver capture had
  focus-scrolled ~100px, cutting the card headers. Re-captured unscrolled
  (`g-demo-waiver-signed2.png`).
- **Headlines:** as planned, unchanged. No em dashes in any slide copy.
  No invented metrics, reviews, or win rates; every sample number carries
  a visible SAMPLE DATA badge on the slide.

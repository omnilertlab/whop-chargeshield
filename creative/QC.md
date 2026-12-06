# ChargeShield Creative — QC Log

## Icon (2026-12-06, built before QA signal — independent of QA)

Concept: **Shield-derived mark, one idea** — the OmniLertLab Shield arch,
exact geometry from the master PNG (never redesigned), centre dot replaced
with a bold emerald checkmark = signed waiver / defense. One accent only
(emerald `#10B981` = protected/won). Obsidian `#09090B` rounded-square
canvas, radius 22.5% per BRAND_STANDARD §3.1. Zero text in the mark, zero
purple/cyan gradients.

Build: `creative/build_icon.py` (PIL + scipy). Base =
`omnilertlab-brand/logo/shield/omnilertlab-shield-transparent-white-512.png`
(dot component identified by connected-components, erased; check drawn
vertices (218,240)→(247,269)→(290,212), stroke 26, round caps/joins;
content scaled 1.9×, centred). Two fixes during build:
1. Grey fringe arc around the old dot + full-canvas low-alpha speckle in
   the master (17,413 px alpha 1–127) — fixed by thresholding master alpha
   at 128 before compositing; re-rendered clean.
2. Audit-sheet layout overlap (192px label under enlarged 48px) — sheet
   re-laid out, no asset change.

No SVG master shipped: the Shield's source of truth is the master PNG
("no SVG trace exists yet", BRAND_STANDARD §4); a hand-approximated SVG
would not match the PNG geometry, so PNGs are the canonical assets.

### Audit results (logo-design: 16px / 48px / reversed / shelf)

| Asset | Size | Result | What was checked |
|---|---|---|---|
| `icon-512.png` | 512×512 | **PASS** | Opened + inspected: white arch crisp, emerald check clear and not touching the arch, no fringe/specks, rounded corners correct (extreme corners transparent). |
| `icon-192.png` | 192×192 | **PASS** | Downscaled from 512 (LANCZOS); arch + check both legible in audit sheet. |
| `icon-48.png` | 48×48 | **PASS** | True size + 4× nearest enlargement: arch reads, check is a clear green check. |
| `icon-16.png` | 16×16 | **PASS with note** | True size + 8× nearest enlargement: arch reads as shield/bell, check reads as a small green check (V shape visible). Same class as the Shield master's own 32px note (dot = faint speck). No small-size cut needed — the mark survives 16px. |
| `icon-reversed.png` | 512×512 | **PASS** | Ink `#0B0D12` arch + emerald check on `#FAFAFA` canvas; inspected at 192px in audit sheet — clean, high contrast, check unchanged. |
| `discover-shelf.png` | 1440×900 | **PASS** | Concept mock inspected: ChargeShield card (icon at true 96px Discover size, name, real tagline, "Free to install" chip, "Finance & Payments") stands out vs two blank grey placeholder neighbours; no ratings/installs/reviews invented; caption states it is a concept mock. |
| `audit-sheet.png` | 1200×700 | **PASS** | Working sheet (true-size 16/48/192 + reversed 192 + enlarged inspections); layout fixed, no overlaps. |

Files:
- `creative/icon-512.png`, `icon-192.png`, `icon-48.png`, `icon-16.png`
- `creative/icon-reversed.png`
- `creative/discover-shelf.png`
- `creative/audit-sheet.png` (working audit sheet)
- `creative/build_icon.py`, `creative/build_shelf.py` (reproducible builds)

## Gallery (built 2026-12-06, QA passed — final build live)

Build: `creative/gallery/build_gallery.py` (PIL) from Playwright captures in
`creative/gallery/raw/` (1440×900 dark, DSF 2; gauge donut DSF 3).
Every slide 1920×1080, dark obsidian `#09090B`, emerald/amber/rose only,
icon + ChargeShield wordmark top-left, slide number top-right, browser
chrome frame around every screenshot (never raw unframed), footer
`ChargeShield · hi@omnilert.tech`. All 8 slides opened and inspected as
PNGs (full slides + full-res frame crops for slides 3 and 6); three
fix passes applied (crop anchoring, bento overflow, cut card headers).

**Live verification (this build):** all 5 routes curl 200 live; live JS/CSS
SHA-256 identical to local `dist/` (`index-B7ExswXd.js` `4ebfacfa…`,
`index-q-NvOJMz.css` `432658a1…`); 0 em dashes in the live bundle.
**Fallback:** headless Chromium in this VM cannot reach the live host
(same egress block as QA_REPORT.md §4), so shots are from a local
`vite preview` of the byte-identical build; token-gated
Experience/Dashboard/Packet shots use `/api/*` mocked from
`src/client/lib/demo.ts` fixtures. 0 console errors on every capture.
See PLAN.md "Build record" for the full fallback + correction list.

### Per-slide QC

| Slide | Headline | Source shot | Result | What was checked |
|---|---|---|---|---|
| `slide-01.png` | Every dispute arrives pre-answered | `g-landing-hero.png` (`/`) | **PASS** | Locked headline + subcopy + badge + both CTA buttons fully visible in frame; 4 step cards + fee footer ($15/$29/1%, real) legible; no overflow. |
| `slide-02.png` | Members sign before they enter | `g-demo-waiver-signed2.png` (`/demo` waiver tab, signed) | **PASS** | Policy card title + hash line + all 4 policy items + full "Waiver signed" confirmation visible; cursor on the confirmation check; rail chips (Policy v1.2 / hash stored / timestamped 10:11 PM) match the frame; SAMPLE DATA badge visible. |
| `slide-03.png` | Every open logged as proof | `g-dashboard-waivers2.png` (corrected 4-waiver mock) | **PASS** | "4 waivers on record", all 4 rows (Alex M., Priya S., Dan K. Signed; Maya R. Pending) with Policy v1.2 + hash; "Dispute alerts" card complete; right rail access timeline (5 events, Nov 18–Dec 4) matches `DEMO_PACKET`; full-res crop legible. |
| `slide-04.png` | Warned early. Deadline counting down. | `g-demo-warning.png` (`/demo` warning tab) | **PASS** | Both alert rows (early fraud warning $49 +$29 fee; RDR $99 auto-refunded) + "Why early matters" card fully visible; bento chips ($29 fee, 1d 6h countdown, auto-refunded) match the frame; SAMPLE DATA badge visible. |
| `slide-05.png` | Every open dispute, one screen | `g-dashboard-top.png` (open-disputes band) | **PASS** | Both rows (Sam O. $99, 6h 59m rose; Jordan L. $49, 1d 6h amber) with reason/code/card/fee legible; bento cards match frame values; no overflow. |
| `slide-06.png` | One click. Bank-ready packet. | `g-demo-packet-full.png` (`/demo` packet tab, full page) | **PASS** | Packet heading + intro + sections 1–3 (summary, signed waiver, access log) visible; cursor on "2 · Signed waiver"; rail lists all 5 packet contents with real values; full-res crop legible. Source is the demo packet tab, not the live packet page (empty stage form) — see PLAN.md. |
| `slide-07.png` | Protected revenue, counted honestly | `g-landing-counters.png` + `g-gauge-donut.png` (DSF 3) | **PASS** | Counters card shows $1,847 / 67% / 4 with sub-labels; donut (67%, emerald arc + rose sliver) crisp at 440px; bottom cards + footer sample line legible; SAMPLE DATA badge visible. Gauge legend counts deliberately excluded (see observation below). |
| `slide-08.png` | Free to install. Pro when it pays. | `g-landing-pricing.png` (`/#pricing`) | **PASS** | All 3 tiers legible (Free $0/yr, Pro $390/yr Most popular, Scale $990/yr) with real feature lines; annual toggle visible; emerald CTA bar (Install free + monthly equivalents + "Billed through Whop; cancel anytime." + hi@omnilert.tech) + PulseKeep suite link; no SAMPLE DATA badge (real pricing). |

### Observations (non-blocking, for the parent)

- **O-1 (app demo fixture, not gallery):** the demo gauge's legend counts
  ("Won + prevented 3 · Lost 1 · Based on 4 resolved") imply 75%, but the
  gauge displays 67% (`win_rate: 2/3` from `DEMO_DASHBOARD`). The gallery
  never shows or repeats the legend counts. If the parent wants the
  fixture fixed, the demo gauge props (`Demo.tsx` dispute tab:
  `won={2} lost={1} prevented={1}` vs `winRate={2/3}`) are the place.
- **O-2:** slide 6 shows 4 of the 5 access-log rows in frame (the 5th,
  Dec 4 page view, sits just below the crop edge); the rail's "Five logged
  opens, Nov 18 to Dec 4" is still accurate per `DEMO_PACKET`.
- **O-3:** slide 5's bento cards have generous empty space at the bottom
  (200px tall, ~130px of content) — cosmetic only.

Files:
- `creative/gallery/slide-01.png` … `slide-08.png` (1920×1080)
- `creative/gallery/PLAN.md` (status BUILT + build record)
- `creative/gallery/build_gallery.py` (composer)
- `creative/gallery/capture_gallery.mjs`, `recapture.mjs`,
  `recapture_packet.mjs`, `recapture_waiver.mjs`, `recapture_gauge.mjs`,
  `measure_hero.mjs` (capture + measurement harnesses)
- `creative/gallery/raw/` (17 source captures incl. `g-gauge-donut.png`)

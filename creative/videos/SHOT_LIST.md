# ChargeShield Video — Shot List, Captions & Capture Plan (Stage 3, v2.2 pipeline)

**Status (2026-12-06): PLAN ONLY — capture on hold until parent sends "QA passed".**
No footage captured yet; no video files exist. This file is the complete build
plan so capture + assembly can run immediately on the signal.

## Skill choice (documented)

- **Primary: `video-shotcraft`** — chosen because the shots are *real page
  captures* of the live app with shot-card motion grammar + beat sync, which is
  exactly what video-shotcraft covers (Remotion + real page captures + shot
  cards + beat sync). Mode: autonomous free creation per `references/pipeline.md`,
  with one adaptation — the parent's "QA passed" signal replaces the user
  confirmation gate (the video must show the FINAL UI, so capture waits).
- **NOT `hyperframes`** — it renders HTML to video (motion graphics from
  hand-written scenes). Rebuilding the ChargeShield UI in HTML would produce
  mock UI, violating the "real page captures" rule; the proven PulseKeep
  fallback (Playwright capture + FFmpeg assembly) is the correct route here.
- **Audio: `sound-design-foley`** — spotting list below; subtle UI/product
  sounds only, no music bed, no voiceover.
- **Exports/QC: `ffmpeg-skill`** — assembly follows the proven PulseKeep raw
  FFmpeg filter-script pattern (multi-take concat + `drawtext` title/end cards
  in one pass, which the skill's per-tool scripts don't cover as a single
  operation); verification uses ffprobe + the skill's `check.py` / `look.py`
  where they fit. 30 fps, H.264, yuv420p, CRF 20, no audio track on the
  silent master (foley mixed in only if sourced + licensed — see §Audio).
- **Brand:** `~/workspace/BRAND_STANDARD.md` — dark obsidian `#09090B` canvas,
  white Shield mark, emerald `#10B981` accent only. Zero purple/cyan neon
  gradients. No watermarks.

## Positioning (mandatory, DECISIONS.md §D11 + chargeshield-validation.md)

Lead: **signed waiver gate + access proof + early warnings**. Evidence upload is
the closer, never the headline. Never compete with Recoup on AI letters; zero
"AI-powered" copy. Real numbers only (verified live 2026-12-06):

- **$15** per dispute fee · **$29** per early-dispute-alert fee ·
  **1%** dispute-rate threshold (Whop fee schedule; also printed on the live
  Landing page: "$15/dispute fee · $29/early-alert fee · 1% dispute-rate
  threshold — the real numbers, up front.")
- Pricing: **Free $0 / Pro $39/mo ($390/yr) / Scale $99/mo ($990/yr)**
- Demo sample data (labelled "Sample data" in-frame; usable as on-screen
  values, never presented as real seller results): protected revenue **$1,847**;
  open dispute Jordan L. **$49 + $15 fee**, countdown ~31h; urgent dispute Sam O.
  **$99 + $15 fee**, countdown ~7h; early warning Ethoca **$49, $29 fee**;
  win rate 2/3 in the demo dashboard — **do NOT caption a win rate** (sample
  fixture, would read as a claim; the gauge may appear in-frame only as part
  of the real UI).
- No invented stats, no fake reviews, no fake win rates. Demo URL:
  `chargeshield.yazduniaca.workers.dev` (landing `/`, demo `/demo` — both
  returned HTTP 200 on 2026-12-06; the old DESIGN_NOTES §"Contract mismatches"
  gap #1 (`/demo` route missing from App.tsx) appears resolved — re-verify at
  capture time; if `/demo` 404s, fall back to Landing + Experience +
  Dashboard surfaces and re-plan the waiver/warning/packet beats).

## 45-SECOND STUDIO INTRO — shot list

Structure mirrors the proven PulseKeep 45s build: FFmpeg title card (8s) +
real captured middle (34s) + FFmpeg end card (3s); 0.5s fade-in at 0:00,
0.5s fade-out at 44.5–45.0; hard cuts between beats. Captions: lower-third,
white 34px DejaVu Sans on a 45%-black box (16:9; 26px, y=h−120 on vertical),
windows offset 0.1s at boundaries (FFmpeg `between()` is inclusive both ends —
PulseKeep found/fixed this). All captions readable on muted autoplay.

| Time | Beat | Shot (real capture unless noted) | Kinetic caption (exact text) |
|---|---|---|---|
| 0–8s | **The problem** | FFmpeg title card (obsidian `#09090B` + Shield) 0–3s, then Landing hero + fee strip: headline "Every member signs before they access…" + "$15/dispute fee · $29/early-alert fee · 1% dispute-rate threshold". Slow ease-in zoom (100→103%) on the fee strip. Source take: `take1-problem.webm`. | "A dispute you never saw coming." (0.5–3.9s) · "$15 fee. 1% threshold. No warning." (4.0–7.9s) |
| 8–22s | **Waiver gate + access proof** | `/demo` "Waiver signing" tab: checkbox tick → click ripple on "Sign & enter" → "Waiver signed" confirmation + "Your access is logged as proof" hold. Smooth push-in on the signed card. Source take: `take2-waiver.webm` (14s). | "Every member signs before they access." (8.1–14.9s) · "Signed, timestamped — proof from day one." (15.0–21.9s) |
| 22–34s | **Early warning + countdown** | `/demo` "Early warning" tab (Ethoca alert row, $29 fee) → "Open dispute" tab: urgent Sam O. countdown ticking live (~7h, rose) + Jordan L. ~31h. Hold so the ticking is visible. Source take: `take3-warning.webm` (12s). | "The warning lands before the dispute." (22.1–27.9s) · "Countdown live. Hours to respond." (28.0–33.9s) |
| 34–42s | **Evidence packet + 1-click upload** | `/demo` "Packet preview" tab: slow scroll through the bundle (waiver + access-activity log + billing receipt + terms/policy), hold on the waiver + access-log section. Source take: `take4-packet.webm` (8s). | "Waiver + access log + receipt — one packet." (34.1–37.9s) · "One click. Evidence uploaded." (38.0–41.9s) |
| 42–45s | **Pricing / CTA** | FFmpeg end card (obsidian + Shield): "ChargeShield" / "Free $0 · Pro $39/mo" / "Try the live demo — chargeshield.yazduniaca.workers.dev". Hold ≥1s on the lockup (video-shotcraft rule: brand lockup hold ≥1s). | — (end card carries its own text; no lower-third) |

**Caption honesty check:** "One click. Evidence uploaded." describes the
product's 1-click upload action shown in the packet flow (stage/submit via
`PATCH /disputes/{id}` + submit); it does not claim a dispute was won. The
packet-tab capture shows the preview bundle; if the live demo's packet tab has
no visible upload button at capture time, the caption becomes "One packet.
Ready to submit." — decide from frames, record in VIDEO_NOTES.md.

## 15-SECOND AD HOOK — shot list

Re-cut of intro takes + FFmpeg end card; no separate capture. First 2.5s must
visually show the exact dollar leak AND the 1-click fix.

| Time | Beat | Shot | Kinetic caption (exact text) |
|---|---|---|---|
| 0–2.5s | **The leak** | Tight zoom on Landing fee strip: "$15/dispute fee · $29/early-alert fee · 1% threshold" + open-dispute row "$49 + $15 fee". Fast ease-in, no slow fade. | "$15 fee + a dispute you never saw coming" (0.2–2.4s) |
| 2.5–8s | **The fix** | Waiver sign click (take2, trimmed to the click + signed confirmation, ~5.5s). Click ripple on "Sign & enter". | "One signed waiver. Proof already built." (2.6–7.9s) |
| 8–12s | **Warning + packet** | Countdown ticking (take3, 2s) → packet bundle (take4, 2s). Hard cut between them. | "Warned early. Packet ready in one click." (8.1–11.9s) |
| 12–15s | **CTA** | FFmpeg end card: "ChargeShield" / "Free $0 · Pro $39/mo" / demo URL. | — (end card text only) |

## Capture approach (prepared, NOT run)

- **Scripts (written, in `creative/videos/`):**
  `capture-chargeshield.mjs` (desktop 1920×1080) and
  `capture-chargeshield-vertical.mjs` (mobile 608×1080, native — NOT a centre
  crop; PulseKeep proved centre-crop clips). Both adapted from the proven
  PulseKeep scripts: `@playwright/test` Chromium from
  `~/workspace/whop-studio/apps/chargeshield/node_modules` (playwright +
  playwright-core present), `recordVideo` VP9 webm, via the local CONNECT
  relay `~/workspace/whop-studio/qa/relay.mjs` on 127.0.0.1:18080 (Chromium
  from exec fails against the egress proxy — PulseKeep VIDEO_NOTES.md).
- **Selectors verified against source** (`Demo.tsx`, `Landing.tsx`): tab roles
  "Waiver signing" / "Open dispute" / "Early warning" / "Packet preview";
  label `/I have read the refund/`; button "Sign & enter". Dark theme forced
  via `colorScheme: "dark"` on the context.
- **Takes (8 total):** desktop `take1-problem`, `take2-waiver`,
  `take3-warning`, `take4-packet`; vertical `take1v…take4v` equivalents.
  Output: `creative/videos/capture/`.
- **Pre-capture verification (on "QA passed"):** `curl` the live app again;
  confirm `/demo` renders the four tabs (DESIGN_NOTES gap #1); confirm dark
  theme renders (first frames); confirm countdowns tick.
- **Assembly (planned, FFmpeg 8.1.2):** trim loading black from each take →
  concat middle per aspect → title/end cards via `color` + Shield overlay
  (`~/workspace/omnilertlab-brand/logo/shield/omnilertlab-shield-transparent-white-512.png`)
  + `drawtext` (per-aspect filter scripts generated like PulseKeep's
  `/tmp/gen_assemble.py` pattern; note: FFmpeg filter-script files do NOT
  accept `#` comments) → `libx264, yuv420p, CRF 20, preset medium, 30 fps`.
  Square 1:1 = centre crop of the 16:9 master (captions fit in 1080px —
  PulseKeep-proven); vertical 9:16 = native mobile middle + per-aspect cards.
  Fade-in 0.5s / fade-out 0.5s. Ad hook assembled the same way from trimmed
  takes (12s middle + 3s end card).
- **Foley (planned, `sound-design-foley` spotting):** subtle only, no BGM, no
  voiceover. Spotting list: (a) soft UI tick @ waiver-sign click (~10s intro /
  ~3s hook); (b) soft notification chime @ early-warning reveal (~22s intro /
  ~8s hook); (c) soft paper/thock @ packet reveal (~34s intro); (d) near-silence
  elsewhere + low room-tone bed. Source: Freesound CC0 via
  `video-shotcraft/assets/scripts/sfx-source.py` (search, verify licence per
  asset, record provenance in VIDEO_NOTES.md); mix low, loudness-check with
  ffmpeg-skill `loudness.py`. **Fallback:** if no CC0 source verifies in time,
  ship silent like PulseKeep (no audio track) — never use uncleared audio.

## Deliverables (on "QA passed")

| File | Spec |
|---|---|
| `chargeshield-intro-45s.mp4` | 45.00s, 1920×1080, 30fps, H.264 |
| `chargeshield-intro-45s-square.mp4` | 45.00s, 1080×1080, 30fps, H.264 |
| `chargeshield-intro-45s-vertical.mp4` | 45.00s, 608×1080, 30fps, H.264 |
| `chargeshield-adhook-15s.mp4` | 15.00s, 1920×1080, 30fps, H.264 |
| `chargeshield-adhook-15s-square.mp4` | 15.00s, 1080×1080, 30fps, H.264 |
| `chargeshield-adhook-15s-vertical.mp4` | 15.00s, 608×1080, 30fps, H.264 |
| `VIDEO_NOTES.md` | captured shots, overlay text, durations, exact commands, frame-QC per file |
| `SHOT_LIST.md` | this file |

## Visual gate (before approving any file)

Extract first/middle/last + beat-boundary frames with ffprobe/ffmpeg and
inspect them (via `ffmpeg-skill look.py` tiles + direct frame views):
title card, each caption boundary (both captions must never co-render),
waiver signed state, countdown ticking, packet bundle, end card — per aspect.
Record pass/fail per file in VIDEO_NOTES.md with frame timestamps. Verify every
file with ffprobe (duration, dimensions, fps, codec) and `check.py`.

## Open items / risks

1. **QA gate:** capture waits on parent's "QA passed" — the video must show the
   FINAL UI; any post-QA UI change invalidates takes.
2. **`/demo` route:** DESIGN_NOTES gap #1 said the route was missing; live
   `/demo` returned 200 on 2026-12-06 — re-verify tabs render at capture time.
3. **Countdown values are live-relative** (urgent ~7h, open ~31h from load);
   captions deliberately avoid hard-coding hours.
4. **Packet-tab upload button:** verify at capture whether a 1-click upload
   action is visible in the demo preview; adjust the 38–42s caption if not
   (see note above).
5. **Foley sourcing** is the only external dependency (Freesound CC0); silent
   fallback is pre-approved by the PulseKeep precedent.

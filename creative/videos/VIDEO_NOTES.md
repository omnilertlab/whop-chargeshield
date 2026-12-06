# ChargeShield Video — Notes

Produced 2026-12-06 (re-capture run, ~22:05–22:30 UTC). $0 spent. No AI voiceover, no watermark.
All footage is the real live demo at https://chargeshield.yazduniaca.workers.dev
(dark-obsidian UI). Nothing deployed, Whop listing untouched, PulseKeep untouched,
`~/workspace/whop-studio/assets/v2-creative/` untouched.

## Status: DONE — all 6 files delivered, frame-QC passed

This run re-captured all 8 takes and rebuilt all 4 middles from scratch: the
previous agent's takes (22:05) showed the O-1 gauge inconsistency (67% vs legend
3+1/4) and were deleted along with the 3 assembled outputs. O-1 was fixed and
redeployed before this capture (see §O-1 verification).

## Deliverables

| File | Size | Duration | Dimensions | Codec |
| --- | --- | --- | --- | --- |
| `chargeshield-intro-45s.mp4` | 2,586,063 B | 45.00 s | 1920×1080 (16:9) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |
| `chargeshield-intro-45s-square.mp4` | 2,451,661 B | 45.00 s | 1080×1080 (1:1) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |
| `chargeshield-intro-45s-vertical.mp4` | 1,996,489 B | 45.00 s | 608×1080 (9:16) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |
| `chargeshield-adhook-15s.mp4` | 1,200,818 B | 15.00 s | 1920×1080 (16:9) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |
| `chargeshield-adhook-15s-square.mp4` | 1,068,505 B | 15.00 s | 1080×1080 (1:1) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |
| `chargeshield-adhook-15s-vertical.mp4` | 852,071 B | 15.00 s | 608×1080 (9:16) | H.264 + AAC, 30 fps, yuv420p, CRF 20 |

ffprobe-verified per file (duration, dimensions, fps, codec) — see §Verification.
All six carry an AAC audio track (CC0 foley, §Foley); no silent master.

## Structure (as SHOT_LIST.md)

| Time | Beat | Content |
| --- | --- | --- |
| 0–8 s | The problem | Title card + Landing hero + fee strip ($15 / $29 / 1%) |
| 8–22 s | Waiver gate + access proof | /demo waiver signing: check → "Sign & enter" → signed proof |
| 22–34 s | Early warning + countdown | /demo early-warning alert + open-dispute countdowns ticking |
| 34–42 s | Evidence packet + 1-click upload | /demo packet preview bundle |
| 42–45 s | Pricing / CTA | End card: Free $0 · Pro $39/mo · demo URL |

Ad hook (15 s): 0–2.5 s dollar leak (fee strip, tight crop-zoom) → 2.5–8 s waiver fix →
8–12 s warning + packet → 12–15 s end card.

Captions (lower-third, white DejaVu Sans on 45%-black box; 34px 16:9, 26px vertical;
windows offset 0.1s at boundaries). Intro: c1 "A dispute you never saw coming."
(0.5–3.9) · c2 "$15 fee. 1% threshold. No warning." (4.0–7.9) · c3 "Every member
signs before they access." (8.1–14.9) · c4 "Signed, timestamped — proof from day
one." (15.0–21.9) · c5 "The warning lands before the dispute." (22.1–27.9) ·
c6 "Countdown live. Hours to respond." (28.0–33.9) · c7 "Waiver + access log +
receipt — one packet." (34.1–37.9) · c8 "One packet. Ready to submit." (38.0–41.9).
Hook: h1 "$15 fee + a dispute you never saw coming" (0.2–2.4) · h2 "One signed
waiver. Proof already built." (2.6–7.9) · h3 "Warned early. Packet ready to
submit." (8.1–11.9). End card (no lower-third): Shield + "ChargeShield" /
"Free $0 · Pro $39/mo" (emerald #10B981) / "Try the live demo —
chargeshield.yazduniaca.workers.dev" (vertical: two 22px lines).

## O-1 verification (before capture)

- Live JS bundle md5 via relay: `db42a0d319aa92ce35a03beab461e22e`
  (`/assets/index-CQpZTBvf.js`) — matches the corrected build.
- Gauge in captured frames (desktop take3 t8, vertical take3v t8, final intro
  t28.5 all aspects): centre **67%**, legend **"Won + prevented 2 disputes ·
  Lost 1 dispute · Based on 3 resolved disputes"** — 2/3 = 67%, consistent.
  The 2/3 win rate is never captioned (sample fixture, per SHOT_LIST.md).
- Relay: pid 1709 from the previous session was dead on arrival (port 18080
  refused; no /proc/1709). Restarted with
  `nohup node ~/workspace/whop-studio/qa/relay.mjs > /tmp/relay-restart.log 2>&1 &`
  — "relay listening on 127.0.0.1:18080", demo via relay returned HTTP 200.

## Capture (re-run 2026-12-06 ~22:20 UTC)

Playwright (`@playwright/test` from `apps/chargeshield/`), via the local CONNECT
relay on 127.0.0.1:18080. Desktop 1920×1080 + vertical 608×1080 (native, never
centre-cropped). Raw takes in `capture/`:

| Take | Duration | Key timings this run |
| --- | --- | --- |
| `take1-problem.webm` | 10.92 s | hero hold, scroll ~3.7 s, fee strip |
| `take2-waiver.webm` | 14.96 s | "Sign & enter" click 4.7 s into take |
| `take3-warning.webm` | 13.48 s | Early-warning click 3.1 s, Open-dispute click 7.6 s |
| `take4-packet.webm` | 11.56 s | packet click 1.6 s |
| `take1v-problem.webm` | 10.88 s | scroll ~5.0 s |
| `take2v-waiver.webm` | 14.20 s | click 4.6 s (ran short — see §Assembly) |
| `take3v-warning.webm` | 12.60 s | EW click 2.9 s, OD click 7.5 s |
| `take4v-packet.webm` | 11.56 s | packet click ~2.0 s |

Commands (from `~/workspace/whop-studio/apps/chargeshield/`):

```bash
node creative/videos/capture-chargeshield.mjs
node creative/videos/capture-chargeshield-vertical.mjs
```

Take QC (frames extracted to /tmp/cs-qc, inspected): dark theme on all takes;
hero + fee line "$15/dispute fee · $29/early-alert fee · 1% dispute-rate
threshold" (take1 t2); protected revenue $1,847 + 67% stat (take1 t5);
"Waiver signed" + "Your access is logged as proof" (take2 t12); Ethoca early
warning $49, $29 fee (take3 t3→EW tab); gauge 67% + corrected legend, Sam O.
$99 + $15 fee ~7h rose, Jordan L. $49 + $15 fee ~31h (take3 t8, take3v t8);
packet bundle sections 1–5: dispute summary, signed waiver, access-activity
log, billing receipt, terms & policy (take4 t3/t6).

## Assembly (FFmpeg 8.1.2)

`gen_assemble.py` regenerated all filter scripts in `assemble/` (text files in
`assemble/text/`). `expansion=none` confirmed on all drawtexts: 12 (intro
16:9), 13 (intro 9:16, split URL lines), 6 (hook 16:9), 7 (hook 9:16) — the
`%`-in-textfile `Stray %` fix is intact. `-filter_complex_script` is required
(multi-input graphs; plain `-filter_script:v` fails with "Output with label
'out' does not exist").

Middles (39 s intro / 12 s hook, 30 fps, yuv420p, CRF 20):

```bash
ffmpeg -v error -y -i capture/take1-problem.webm -i capture/take2-waiver.webm \
  -i capture/take3-warning.webm -i capture/take4-packet.webm \
  -filter_complex_script assemble/middle_16x9.txt -map '[out]' \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -r 30 -an assemble/middle-39s.mp4
# same pattern for middle-v-39s (take*v), hook-middle-12s, hook-middle-v-12s
```

Finals (middle + Shield + 3 SFX inputs; `-t` pins the exact duration):

```bash
ffmpeg -v error -y -i assemble/middle-39s.mp4 -i $SHIELD \
  -i sfx/fs-528561.mp3 -i sfx/fs-878601.mp3 -i sfx/fs-615337.mp3 \
  -filter_complex_script assemble/intro_16x9.txt -map '[out]' -map '[aout]' -t 45 \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -r 30 -c:a aac -b:a 128k \
  chargeshield-intro-45s.mp4
# same pattern: intro_9x16 (vertical middle), hook_16x9 / hook_9x16 with -t 15
ffmpeg -v error -y -i chargeshield-intro-45s.mp4 -vf 'crop=1080:1080:420:0' \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -r 30 -c:a copy chargeshield-intro-45s-square.mp4
# same pattern: adhook square from chargeshield-adhook-15s.mp4
```

where `$SHIELD` =
`/home/hatch/workspace/omnilertlab-brand/logo/shield/omnilertlab-shield-transparent-white-512.png`.

Middles measured 39.03 s (25→30 fps rounding adds ~1 frame; `trim=end=39`
keeps the frame at t=39.0) and hook middles 12.03 s; the final `-t 45` / `-t 15`
pins exact output durations.

## Foley

3 CC0 Freesound assets, sha256-verified against `sfx/audio-manifest.json`
(tick fs:528561 `6f7f55…`, chime fs:878601 `3d269b…`, paper fs:615337
`768a63…`; credits in `sfx/FREESOUND-CREDITS.md`). Mixed via
adelay+amix, apad+atrim to full duration. Retimed to this run's click times
(see §Deviations). Audio check: intro mean −39.2 dB / max −4.9 dB, hook mean
−34.4 dB / max −4.9 dB, vertical intro mean −39.2 dB / max −5.2 dB — sparse
one-shots on silence, no clipping. No BGM, no voiceover.

## Verification

ffprobe per file (all pass): durations exactly 45.00 / 15.00 s; dimensions
1920×1080 / 1080×1080 / 608×1080; 30/1 fps; video h264, audio aac.

Frame QC (frames extracted to /tmp/cs-fin, inspected per file — first/middle/
last + beat boundaries):

| File | t=1s | Boundaries | Gauge 67% + corrected legend | End card |
| --- | --- | --- | --- | --- |
| intro-45s 16:9 | title card + Shield + c1 ✓ | t3.95 c1 only / t4.05 c2 only, no co-render ✓; t7.95/t8.05, t14.95/t15.05 checked ✓ | t28.5 ✓ (Sam O. 6h 59m, Jordan L. 1d 6h) | t43 ✓ Shield + Free $0 · Pro $39/mo + URL |
| intro-45s vertical | title ✓ | — | t28.5 ✓ | t43 ✓ (URL split to two lines) |
| intro-45s square | title ✓ | — | t28.5 ✓ (gauge + legend fully readable in centre crop) | t43 ✓ |
| adhook-15s 16:9 | leak crop-zoom: hero + fee line + h1 ✓ | t2.4 h1 / t4.2 waiver click + h2 / t8.6 countdown ✓ | n/a (gauge not in hook cut) | t13.5 ✓ |
| adhook-15s vertical | hero + fee line + h1 ✓ | t4.2 ✓ | n/a | t13.5 ✓ |
| adhook-15s square | — | — | n/a | t13.5 ✓ |

Also verified in finals: t11.4 "Waiver signed" + c3; t22.5 Early-warning tab
(Ethoca $49 +$29 fee, RDR $99 auto-refunded) + c5; t38.5 packet bundle + c8.
Hook first 2.5 s shows the fee line ($15/$29/1%) and the dispute row — the
dollar leak — plus the waiver fix follows at 2.5 s.

## Deviations from SHOT_LIST.md (with reasons)

1. **Packet caption uses the fallback.** SHOT_LIST.md's "One click. Evidence
   uploaded." (38.0–41.9s) assumes a visible 1-click upload action in the demo
   packet preview. Frames show none: the Packet preview tab is a read-only
   bundle ("ready to review and submit to Whop… stage extra evidence and print
   this page"); the submit action lives in the Open-dispute tab, not the packet
   tab. Used the pre-approved fallback already in `gen_assemble.py`: c8
   "One packet. Ready to submit." and hook h3 "Warned early. Packet ready to
   submit." No other caption changed.
2. **Take3 trims moved later.** This run's tab clicks landed later than the
   previous run's (desktop EW 3.1 s vs 1.9 s, OD 7.6 s vs 6.4 s). Trim starts
   moved to 2.6 s (desktop) / 2.4 s (vertical) so caption c5 ("The warning
   lands…") sits over the Early-warning tab, not the unsigned waiver tab;
   take4 trims extended (desktop 2.0–11.3, vertical 3.2–11.5) to keep the
   middle at 39 s.
3. **Vertical middle padding.** take2v ran short (14.20 s total; trim end 15.3
   unreachable → 12.9 s real) and take1v was extended to 7.3 s; `tpad`
   stop_duration raised 1→2 s for the vertical middle only. The ~1.6 s of
   cloned packet frames land at intro ~40.4–42.0 s as a frozen packet hold
   under c8 — visually indistinguishable from the existing hold.
4. **SFX retimed to this run's clicks.** Intro 16:9 tick 11000→11400 ms
   (click at 11.4 s); intro 9:16 chime 23400→22500 ms (EW at 22.5 s); hook
   16:9 tick 3800→4200 ms, chime 8000→8600 ms. Other SFX times unchanged.
5. **Exact durations via `-t`.** Middles measure 39.03 s / hook middles
   12.03 s (fps-rounding frame); finals pin exact 45.00 / 15.00 s with `-t`.
6. **Square is a centre crop of the 16:9 master** (`crop=1080:1080:420:0`),
   per SHOT_LIST.md. Outer page chrome is clipped at the edges (e.g. nav
   buttons, "Sample data" pills); the gauge card and all captions remain
   fully readable.

## Substitutions / known artefacts

- Countdown values are live-relative (Sam O. ~7h, Jordan L. ~31h at capture);
  captions deliberately avoid hard-coding hours. The gauge's 67% is demo
  sample data, labelled "Sample data" in-frame, and is never captioned.
- Vertical caption c6 overlaps the "The urgent one" card's lower text in the
  608px frame — lower-third overlay, still readable.
- No invented metrics, no fake reviews, no fake win rates. All on-screen
  numbers are the live demo's own sample data or the verified fee/pricing
  figures ($15/$29/1%; Free $0 / Pro $39/mo / Scale $99/mo).

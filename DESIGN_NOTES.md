# ChargeShield — Design Notes

Design Director build. Client only: `src/client/**` (pages, components, lib,
styles). Backend owns `package.json`, `wrangler.toml`, vite config, tsconfig,
`src/server/**`, `src/worker.ts`, `src/shared/**`, migrations, tests. PulseKeep
is frozen — read only as reference, never modified.

## Design tokens

PulseKeep v2 obsidian bar, theme-parity. Same layout, hairlines,
edge-highlight, radius, and type scale in both themes; only the CSS variable
values swap under `[data-theme]` (see `src/client/styles.css`).

| Token | Dark (default) | Light |
|---|---|---|
| canvas | `#09090B` | `#FAFAFA` |
| surface | `#111114` | `#FFFFFF` |
| surface2 | `#16161A` | `#F4F4F5` |
| hairline | `rgba(255,255,255,0.08)` | `rgba(0,0,0,0.10)` |
| ink | `#FAFAFA` | `#09090B` |
| muted | `#A1A1AA` | `#52525B` |

Tailwind v4 `@theme` colours reference the variables (`--color-canvas:
var(--canvas)` etc.), so every utility (`bg-canvas`, `text-ink`,
`border-hairline`, `bg-surface2`…) is theme-aware automatically. Extra
theme-aware vars: `--hairline-strong`, `--edge` (top-edge highlight),
`--skeleton-a/b` (monochrome shimmer), `--track` (range sliders),
`--backdrop` (modal scrim).

**Theme behaviour:** `index.html` (backend-owned) already ships the no-flash
snippet reading localStorage key `chargeshield-theme` and defaulting to
`prefers-color-scheme`. `lib/theme.ts` mirrors that key (`getStoredTheme`,
`applyTheme`, `toggleTheme`); `TopNav` has the manual Sun/Moon toggle. Light
theme has no dark chrome: the header uses `bg-canvas/90`, the modal scrim uses
`--backdrop` (lighter in light mode), and the skeleton/shimmer, edge
highlight, and range tracks all read theme vars. Print (`@media print`) forces
white page + dark ink regardless of theme.

**Semantic colour discipline (locked):**

- emerald `#10B981` = protected revenue + won/prevented disputes ONLY.
- amber `#F59E0B` = early warnings + countdown urgency.
- rose `#F43F5E` = open disputes, fees, lost.

No purple / neon gradients anywhere. Inter/system stack. Animations reused
from PulseKeep: `animate-fade-up`, `animate-pop-in`, `animate-shimmer`,
`animate-pulse-dot`. Tabular numerals (`.tnum`) on all money, counts,
percentages, and countdowns.

## Page inventory

| Route | File | What it does |
|---|---|---|
| `/` | `pages/Landing.tsx` | Locked headline (waiver gate + access proof + early warnings), how-it-works gate→proof→warning→packet, protected-revenue counter concept (sample data, labelled), pricing from `TIERS` with annual toggle, FAQ, footer with `hi@omnilert.tech` + PulseKeep suite link. |
| `/demo` | `pages/Demo.tsx` | Tabbed demo, **never calls `/api/*`**: waiver signing (in-memory sign), open dispute, early warning, packet preview. Every surface carries a "Sample data" badge. **ROUTING GAP — see §Contract mismatches.** |
| `/experiences/:id` | `pages/Experience.tsx` | Policy version + hash, single accept action, timestamped confirmation, "your access is logged as proof" note. `gate_view` + `page_view` on load, `gate_accept` after a successful waiver POST. Day-0 safe: unmapped id renders fully, no error, no setup card. `is_admin` never gates UI. |
| `/dashboard/:id` | `pages/Dashboard.tsx` | Protected Revenue + win-rate gauge top; open disputes with live countdowns; early warnings; waiver log (search + CSV); alert settings; suite link. Honest empty states when unconnected ("No disputes yet — your signed waivers are already building your next evidence packet"). |
| `/dashboard/:id/disputes/:disputeId` | `pages/DisputePacket.tsx` | Packet JSON rendered as printable bundle; stage/submit/accept with explicit confirm states; print via `window.print()` + `@media print` rules. Stage/submit/accept gated to Pro/Scale via `canUploadEvidence(plan)` → UpgradeModal. |

## Component inventory (`src/client/components/`)

- `TopNav.tsx` — ShieldMark (theme-aware `currentColor` stroke), nav, theme
  toggle, PulseKeep suite link, "Try the demo".
- `Stat.tsx` — label/value/sub, tones default/emerald/amber/rose.
- `DisputeWinRateGauge.tsx` — donut adapted from PulseKeep's
  RevenueRiskGauge: emerald arc = won + prevented, rose = lost, scaled by the
  server's `dispute_win_rate` (0–1, null → "—", empty ring). See count gap below.
- `Countdown.tsx` — live-ticking (1s) to `evidence_due_at`: >48h neutral,
  24–48h amber, <24h rose, overdue rose, null → "No deadline reported".
- `DisputeRow.tsx` — buyer, status badge, reason/code/card, amount + fee,
  countdown; navigates to the packet page.
- `AlertRow.tsx` — amber for early fraud warnings, rose for dispute/fraud;
  auto-refunded badge; fee or "No fee yet".
- `WaiverLog.tsx` — debounced server search (member name/email), Scale-gated
  CSV export (402 → UpgradeModal), signed/pending badges, policy hash.
- `EvidencePacket.tsx` — printable bundle: dispute summary, signed waiver,
  access-activity log, billing receipt, terms + policy. Print rules in
  `styles.css`.
- `AlertSettings.tsx` — Discord webhook field (URL never echoed back),
  Telegram toggle bound to `dispute_alerts_enabled`, dispute-created checkbox.
  No deadline-reminder chips (QA D-1, 6 Dec 2026): deadline alerts are
  event-driven only (instant webhook alerts + live dashboard countdowns).
  Pro-gated.
- `UpgradeModal.tsx` — Free $0 / Pro $39/mo or $390/yr / Scale $99/mo or
  $990/yr from `TIERS`, annual toggle (saves $78/yr Pro, $198/yr Scale),
  Escape/backdrop close, Whop `iframeSdk.inAppPurchase` when present.
- `Skeleton.tsx` / `PageSkeleton.tsx`, `EmptyState.tsx`, `BentoCard.tsx` —
  adapted from PulseKeep, theme-aware.

## Lib (`src/client/lib/`)

- `api.ts` — typed `apiFetch` + `ApiError` (401/402/403/503 handling, same
  messages as PulseKeep), all contract endpoints, `ExperienceResponse` /
  `DashboardResponse` / `Dispute` / `DisputeAlert` / `Waiver` /
  `AlertPrefs` / `DisputeEvidence` / `PacketResponse` types, `formatMoney`
  (cents), `formatCount`, `formatDate`, `formatDateTime`, `formatCountdown`,
  `shortHash`, `getCardLabel`. Money is **cents everywhere**; tier prices are
  whole USD display only.
- `disputes.ts` — the 12-value reason enum, 9-value status enum, alert
  type/source labels, access-event labels, status tones.
- `demo.ts` — clearly-labelled sample fixtures for `/demo` only.
- `theme.ts` — theme get/apply/toggle around `chargeshield-theme`.

## Copy decisions (locked)

- Headline leads waiver gate + access proof + early warnings:
  "Every member signs before they access. Every dispute arrives with its
  proof already built." Evidence upload is the closer, never the headline.
- Real numbers only: $15/dispute fee, $29/early-alert fee, 1% dispute-rate
  threshold. No invented stats, reviews, or win rates; demo data labelled
  "Sample data" on every demo surface.
- Zero "AI-powered" / AI-letter copy — ChargeShield never competes with
  Recoup on AI letters; the FAQ states plainly that it assembles evidence and
  the seller decides what to submit.
- Support/footer: `hi@omnilert.tech`. Suite cross-link on Landing +
  Dashboard: "Activate members & collect verified wins with PulseKeep" →
  `https://pulsekeep.yazduniaca.workers.dev`.
- Live counters show honest empty states when unconnected.

## Contract mismatches / gaps found (for Backend)

1. **No `/demo` route in `App.tsx` (backend-owned).** The router handles `/`,
   `/experiences/:id`, `/dashboard/:id`, `/dashboard/:id/disputes/:disputeId`
   only. `pages/Demo.tsx` is written and TopNav/Landing link to `/demo`, but
   it 404s until Backend adds the route. Do not "fix" by editing `App.tsx`
   from the client side — that file is backend-owned.
2. **Server not live yet.** `src/worker.ts` returns 404 for all `/api/*`
   (scaffold entry; full server routes land next). The client is built
   strictly to the resolved contract and is unverified against live
   endpoints — every fetch path will 404 until the server lands. The UI
   degrades to its error states in that case.
3. **No won/lost/prevented counts on the dashboard.** `GET /api/dashboard`
   returns `dispute_win_rate` (fraction) but no resolved-dispute counts, so
   the gauge legend counts only what the returned `open_disputes` array
   contains (won/lost/prevented are terminal statuses, so in practice they
   will usually be 0 there and the legend will read "0 disputes" beside a
   real win-rate ring). If Backend can add `disputes_won` /
   `disputes_lost` / `disputes_prevented` (or a `resolved_disputes` list),
   the gauge becomes exact. Demo passes explicit counts.
4. **Payment card field names ambiguous.** The contract lists
   `payment{id,amount,card brand/last4,processor}` without exact keys.
   The client reads `card_brand`/`card_last4` first and falls back to
   `brand`/`last4` (`getCardLabel` in `lib/api.ts`). Confirm the real keys.
5. **`POST /api/checkout` not in the ChargeShield contract.** `UpgradeModal`
   follows the PulseKeep shape (`{plan, company_id}` →
   `{checkout_configuration_id, plan_id}`) and degrades to a support message
   on 404/503, but if ChargeShield checkout lives elsewhere, the modal needs
   re-pointing. Confirm or add the endpoint.
6. **Alert settings round-trip is partial.** `GET /api/dashboard` returns
   only `{discord_webhook_set, telegram_enabled}` — no stored `alert_prefs`,
   so `AlertSettings` seeds prefs from defaults (`{dispute_alerts_enabled:
   false, dispute_created_enabled: true}`) [deadline_reminder_hours removed QA D-1]
   and there is no GET for current prefs. The Telegram "toggle" is bound to
   `alert_prefs.dispute_alerts_enabled` (alerts across connected channels)
   and `telegram_enabled` is shown as connection status, since no
   Telegram-specific toggle exists in the contract. If Backend adds a
   settings GET returning `alert_prefs`, wire `initialPrefs` through.
7. **Packet `billing` / `terms` shapes are loose.** The contract gives the
   packet as `{dispute, waiver, access_events, billing, terms, policy}`
   without inner shapes; the client types `billing` as
   `Record<string, unknown>` and reads `amount_cents`, `paid_at`,
   `payment_id`, `card_brand`, `card_last4`, `processor` defensively, and
   `terms`/`policy` as `{title?, text?, version?, hash?}`. Confirm the real
   inner fields.
8. **Dispute-detail response shape assumed.** `GET .../disputes/:id` is
   typed as `{dispute, evidence?, waiver?}` — the contract does not state
   its return shape. The packet page needs `evidence` (staged) from
   somewhere; if the detail endpoint returns the dispute row only, stage
   prefills break (form starts empty, which is still usable).

## QA checklist

- [ ] `npm run typecheck` clean
- [ ] `npm run build` clean
- [ ] 1440×900 light + dark: Landing hero, pricing, dashboard top stats
- [ ] 980×720 light + dark: dashboard grid collapse, packet stage form
- [ ] 390×844 light + dark: TopNav (theme toggle visible, nav collapses),
      gauge stacks, countdowns wrap, modal bottom-sheet
- [ ] Theme toggle: no flash on reload (index.html snippet), light theme
      shows no dark chrome inside a Whop hub iframe
- [ ] Countdown thresholds: >48h neutral, 24–48h amber, <24h rose, overdue
      rose, null → "No deadline reported"
- [ ] Demo: all four tabs render, "Sample data" badges present, no `/api/*`
      calls (Network tab)
- [ ] Experience Day-0: unmapped id renders fully, no error, no setup card
- [ ] Dashboard empty state: "No disputes yet — your signed waivers are
      already building your next evidence packet"
- [ ] Packet print: `window.print()` shows only the bundle, white page
- [ ] Upgrade modal: annual toggle prices ($390/$990), Escape closes,
      402 on CSV → modal opens
- [ ] No purple/neon gradients; no invented stats; no "AI-powered" copy
- [ ] Live-endpoint verification pending server landing (gap #2 above)

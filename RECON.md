# Replica Recon — Idle Engine Simulator: Tycoon

Source: https://play.google.com/pc-store/games/details?id=com.studioadept.engine
Cross-checked against the Android store page, the iOS store page (much longer description),
AppBrain telemetry, and the 7 official portrait screenshots (downloaded to `recon/screenshots/`).

> **How to use this doc:** it is a clean-room spec for building an *inspired* replica —
> same mechanics/structure, original name, art, text and sound. Do not ship the original's
> screenshots, icon, copy, or audio. Engine *layouts* (V8, radial…) are generic facts;
> the original's branding is not.

---

## 1. Identity card

| Field | Value |
|---|---|
| Title (store) | Idle Engine Simulator: Tycoon |
| Package | `com.studioadept.engine` |
| Developer / publisher | Mamboo Entertainment ME FZ LLC (Abu Dhabi, twofour54); © Adept Games / Studio Adept (iOS listing) |
| Support | support@studioadept.com · studioadept.com |
| Genre | Casual (Play) / Simulation (iOS) — idle tycoon + engine-builder sim + tuning mini-game + gacha cards + league racer |
| Tech size | Android 48.9 MB, v1.4.1 (20 Nov 2026), Android 7.0+, ~91 libraries, 20 permissions; iOS 173.4 MB, v1.4.2 (26 Nov 2026), iOS 15+, 11–14 languages |
| Launch | Oct 2026 → 500K+ bucket (AppBrain tracked ≈570K by 10 Dec 2026; ~520K installs in last 30 days) |
| Ratings | Play ≈4.5★ / 3.43K reviews (region-dependent: US 4.5, AU 4.6; AppBrain 4.36 / 3,308). iOS 4.9 / 330 ratings |
| Rating histogram (Play snapshot) | 5★ 2,640 · 4★ 270 · 3★ 67 · 2★ 270 · 1★ 67 — oddly bimodal (see §9) |
| Content | PEGI 3 / Everyone (9+ iOS). "Contains ads · In-app purchases (Includes Random Items)" |
| Charts (AppBrain) | Top Free Casual: #5 Canada, #5 Australia, #15 UK, #22 US (peak) |
| Account | None. Save is local on-device ("nothing to sign in to") |
| PC | Same Android build via Google Play Games on PC (Win10 2004+, 8GB RAM) — no native PC build |

## 2. Positioning (one-liner)

> A relaxing idle tycoon where the "factory" is a real, procedurally-simulated engine:
> rev it, bolt on parts, tune it on a dyno, certify it against power + efficiency targets,
> then build the next, bigger engine — from a 50cc lawn mower to a 28-cylinder radial.

Key differentiator vs generic idle games: **the engine is actually simulated** (see §6),
not a static sprite with a click counter. Sound is a feature, not decoration —
players repeatedly cite "engine noises" as the reason they stay.

Studio pattern context: Mamboo ships a series of "idle simulator" titles with the same
shell (Idle CPU, Idle Reactor, Idle Rocket Launchpad, Fish Away). The 5-tab shell and
number-suffix economy are house templates — easy to replicate, hard to differentiate on UI alone.

## 3. Core loop

```
REV (tap/hold engine → RPM rises → cash ticks in, more near redline)
  → BUY PARTS (cash) ──fixes bottleneck badges──┐
  → TUNE on dyno (AFR / spark / cam dials) ─────┤
  → CERTIFY at redline: POWER target AND EFFICIENCY target
  → BUILD NEXT engine (24-engine ladder) ───────┘
Meta loops running underneath:
  • LAB research (cash + real-time timer, runs offline) — unlocks dials & permanent %
  • CHESTS/CARDS (gacha 56 cards, 5 rarities) — passive bonuses, some parts card-gated
  • DYNO LEAGUE races (tries regen) — income %, trophies, league rank Rookie→Legend
  • Dailies (goals, spin, gift, calendar) + Season Pass + weekly events/cups
  • OFFLINE earnings (capped at "a few hours")
  • REBUILD prestige: finish #24 → restart ladder as Mk II, Mk III… keeping cards/research/rank
```

## 4. Global shell (seen in every screenshot)

- **Portrait 1080×1920 (9:16).** Dark "blueprint" theme: near-black navy bg (`#07131D`-ish),
  faint blueprint grid in the engine area, panel fill `#0C1E2C`, borders `#1D3A4F`,
  cyan `#55C7F5` (selection/links), green `#2EE89A` (primary CTA), purple `#C07CFF` (gems),
  amber `#FFB84D` (warnings/BEST), red `#FF5A5A` (rival/danger), muted steel text `#7FA3B8`.
- **Top bar (persistent):** left pill = 🏆 trophies **16–17** + ◆ gems **2,000–3,011** (purple);
  center = current engine name (e.g. `V8 5.0`) over **income/min** in green (`$31.5AB /min`);
  right pill = green `$` chip + cash balance (`$1.90AC`).
- **Number formatting:** K → M → B → T → **AA → AB → AC…** (two-letter suffixes).
  Observed: `$52.4AA`, `$833AA`, `$586AB`, `$43.0AB`, `$1.90AC`, `$275AB/min`.
  A replica needs the same formatter (implement AA, AB, … ZZ, then AAA…).
- **Bottom nav (5 tabs):** `CHESTS` (toolbox) · `LAB` (flask) · **`ENGINE`** (center, raised
  cyan pill when active) · `GARAGE` (house) · `DYNO` (gauge). Green notification dots on
  CHESTS and DYNO in the shots.
- **Buttons:** big green CTAs have a "3D" darker bottom edge; locked things are dashed-border.
  Headings are ALL-CAPS, letter-spaced; numerals use a tabular techno sans.

## 5. Screen-by-screen breakdown

Files in `recon/screenshots/` (1080×1920). Mapping:

| # | File | Screen |
|---|---|---|
| 1 | `01-engine-radial9.jpg` | ENGINE — RADIAL-9 |
| 2 | `02-engine-v8.jpg` | ENGINE — V8 5.0 |
| 3 | `03-dyno-race.jpg` | DYNO ▸ RACE |
| 4 | `04-chests.jpg` | CHESTS ▸ CHESTS |
| 5 | `05-dyno-tune.jpg` | DYNO ▸ TUNE |
| 6 | `06-lab.jpg` | LAB |
| 7 | `07-garage.jpg` | GARAGE ladder |

### 5.1 ENGINE (shots 1–2) — the main screen

**Dashboard cards around the engine drawing:**
- `TACH RPM` — analog gauge, red zone at top right, digital readout under (510 / 690 idle-ish)
- `TORQUE` — Nm (2.24K Nm radial / 472 Nm V8)
- `TEMP` — °C (82°/81°) over a blue→amber→red gradient bar
- `POWER HP` — gauge with a **green target marker** on the dial + readout (159 / 45.5)
- `EFF ≥28.3` — efficiency % (26% / 31%) with amber target tick
- `AFR GOOD 14.7` — air/fuel ratio with a position marker on a rich↔lean strip

**Center stage:** animated 2D **cutaway engine drawing** on blueprint grid.
White/silver pistons with wrist-pin dot, dark finned cylinder barrels, grey con-rods to a
central crank disc with bolt holes, valve stems topped with teardrop "balloons"
(intake cyan, exhaust green). The RADIAL-9 shows all 9 cylinders arranged around the crank;
the V8 is drawn front-on as two banks (2 representative pistons). One cylinder is
**highlighted orange** on the radial (top-right) — appears to mark the problem cylinder.
A floating `+$4.59AB` / `+$526AA` payout popup appears right-of-engine per rev/tick.
Thin scrollbar on the right edge (page scrolls).

**Hint bar:** ⚑ *"Tap or hold the engine to rev it."* — plus, to its right, a dotted-circle
widget with a red `11%` badge (misfire %? both shots show 11%) and a circular `$` progress
ring (payout/auto-rev timer). Exact semantics unverified — see §11.

**Certification progress row:** `17/24` (ladder position) · ☆☆☆ stars ·
HP bar `314 / 1.22K hp` · efficiency bar `27.5 / 31.3%`.
→ **Both bars must fill to certify.** This is the gate for BUILD NEXT (§5.5).

**Upgrade tabs:** `CORE` · `BREATHING` · `SPARK & COOLING` — green count badges (1, 2),
amber ★ on the tab containing the recommended upgrade. (Groupings per-engine;
description promises intake/exhaust/ignition/fuel/cooling/boost parts.)

**Part cards (grid, 3-across):**
- Name + tier tag (`STOCK`) + level pips `0/12`, `0/14`, `0/16` (max levels vary per part)
- Green buy button shows delta + price (`+9.6 hp · $556AA`) or price only (`$833AA`)
- **★ BEST** card gets a gold outline — the game's "what to buy next" recommender
- Locked cards are dashed: *"🔒 Needs CYL BAFFLES Lv 3"*, *"ECU TUNE — Needs INJECTORS Lv 3"*,
  *"INTERCOOLER — Needs SUPERCHARGER Lv 2"* → **prerequisite chains inside each engine's tree**
- Examples: RADIAL-9 → DUAL MAGNETOS, CYL BAFFLES, COWL FLAPS (locked);
  V8 5.0 → COLD PLUGS (★BEST), ECU TUNE (locked), ALLOY RADIATOR, INTERCOOLER (locked).
  Part names are **engine-specific** (cowl flaps for a radial, alloy radiator for a V8).
- Upgraded parts **visually appear on the drawing** (wider bores, bigger valves, fins, turbo…)

**Bottleneck badges** (from descriptions): `BOTTLENECK / OVERHEAT / KNOCK / MISFIRE / THROTTLED`
— the guilty part wears a badge / gold ★ so the player always knows the next purchase.
Garage shot shows it as text: *"Misfiring 11%: upgrade COLD PLUGS for a cleaner spark."*

### 5.2 DYNO (shots 3 & 5) — three sub-tabs: RACE · TUNE · SETUP

**RACE (shot 3):**
- League card: shield `1`, `ROOKIE LEAGUE · STAGE 1`, 5 stage dots with a 💎 boss node
  ("BOSS in 4"), `+0% INCOME` box, `RANKS` button.
  Ladder (iOS desc): ROOKIE → BRONZE → SILVER → GOLD → PLATINUM → DIAMOND → MASTER → LEGEND.
- VS card: YOU (cyan thumb, ⚡181 DYNO SCORE, `V8 5.0`) vs RIVAL (red thumb, ⚡2.18,
  named rival `MARGE / MOWER`) with a taunt bubble *"Nice paint. Where's the hp?"*,
  a live dyno-curve chart (cyan vs red lines to a checkered finish), and
  `WIN CHANCE` bar → `SURE WIN`.
- Economy of racing: `Tries 5/5` (ticket icons, regenerating), `DOUBLE CASH ready` rewarded-ad button,
  `CHALLENGE ▶ SURE WIN` (manual run) vs **`AUTO-WIN ×25`** (bulk instant wins, green CTA).
- iOS description of the manual race: *one dyno pull through 4 gears — hold to run, lift at
  each shift light; a PERFECT lift improves odds; nitro boost*. Android copy calls it
  "Drag League… climb from Rookie to Legend". Reviewers complain the mini-game outcome feels
  predetermined (see §9) — treat the "skill" layer as suspect in the original; do better.

**TUNE (shot 5):**
- `DYNO TARGETS · AT REDLINE` header + `● KNOCK` status pill.
- POWER `315 / 1.22K hp` and EFFICIENCY `27.6% / 31.3%` progress bars (same cert targets).
- Hint: *"Slide each dial into the green band."* + `AUTO-TUNE ▶AD` (rewarded ad auto-solves).
- **AIR / FUEL dial:** value `14.7 :1`, `! NEEDS PARTS` amber warning, `−`/`+` side steppers,
  a chart with two curves (power = cyan, efficiency = green) whose peaks don't coincide,
  optimum dots and a draggable thumb — the core tuning trade-off made visible.
- **SPARK ADVANCE — locked:** *"Research TIMING LIGHT in the LAB"* → LAB button.
- **CAM TIMING — locked:** *"Research CAM TOOLS in the LAB"* → LAB button.
  → Tuning depth is **progression-gated through the Lab**, not given at start.

**SETUP (no screenshot; iOS desc):** piston crown (**8 kinds**), engine shape/layout,
firing order. From INLINE-5 onward you can write a **custom firing order** yourself;
cross-plane vs flat-plane V8 *sound different because audio follows the order*.

### 5.3 CHESTS (shot 4) — gacha

- Sub-tabs: `CHESTS` · `CARDS`.
- Currencies row: ◆ gems `2,000` with `+` buy button; **three key tiers** — grey `1`, purple `3`, gold `4`.
- Top reward row: `DAILY GIFT` (+16◆, +1 key, CLAIM) · `FREE CHEST BASIC — 1 ready` (OPEN) ·
  `AD CHEST BASIC — 3 left today` (▶ WATCH, rewarded ad).
- Chest cards: `BASIC CHEST` (grey toolbox) — odds strip, **GUARANTEED RARE in 10** (pity track
  of 10 segments), cost `KEY ×1` (grey) or `CASH ×1 ($586AB)`.
  `PREMIUM CHEST` (purple toolbox) — **GUARANTEED EPIC in 10**, **LEGENDARY in 40**, `KEY ×1` (purple).
  A third (gold-key) tier is implied below the fold.
- Pool (**56 part cards, 5 rarities COMMON→MYTHIC**): engine parts, fluids, crew, tools.
  Every owned card adds a passive bonus; **some engine parts stay locked until their card drops**.
  Each chest "lists its drop rates" (the ⓘ button) — required by the "Includes Random Items" label.

### 5.4 LAB (shot 6) — research tree

- Header: `1/26 RESEARCHED`. Explainer: *"Pay cash, then wait for the timer (it runs offline
  too). Research is kept on every BUILD NEXT."* Active bonuses as pills: `-2% research time`,
  `-5% research price`.
- **Benches (parallel research slots):** `BENCH 1` empty (+) · `BENCH 2` 🔒 ◆2,500
  *"Opens in Mk II (after REBUILD)"* · `BENCH 3` ◆6,000 *"after bench 2"*.
- **6 branches:** `FUEL · IGNITION · VALVETRAIN · BOOST · COMPUTER · TEAM`
  (green ready-dots; IGNITION selected: *"Spark timing and knock. 1 ready"*).
- Project chain on a dotted timeline: `TIMING LIGHT` [DIAL tag] ★NEXT —
  *"Unlocks the SPARK ADVANCE dial"* — `$43.0AB`, `⏱ 4m 54s`, green `START`.
  Next: `DEGREE WHEEL` — *"Finer SPARK ADVANCE steps. +2% power."* 🔒 *Needs TIMING LIGHT*.
- Total **26 projects**. Known unlocks: spark dial, cam dial, ECU-managed boost,
  rev limiter, water-methanol. Research is the long-term progression spine; timers run offline.

### 5.5 GARAGE (shot 7) — the 24-engine ladder

- Vertical timeline: green ✓ nodes = certified, glowing blue = current, dashed = future.
- Certified rows: thumbnail + `#15 · 7400cc · 5 cyl` + name `RADIAL-5` + `✓ 75 hp · 21.7%` + ☆☆☆.
- Current card (`NOW`): `#17 V8 5.0 — 5000cc · 8 cyl · 4-stroke`, POWER/EFFICIENCY bars vs targets,
  amber bottleneck hint (see §5.1), and a disabled dashed **`BUILD NEXT — pass both tests first`**.
- Next card (`UP NEXT`): `RADIAL-9` — flavor line *"Slipper piston: light and rev-happy."* +
  *"Targets 2.06K hp + 28.3%"*.
- **Rebuild (prestige):** certify engine #24 (the "CORN COB 28", 28-cyl radial, 71.5L) →
  rebuild the whole ladder as **Mk II, Mk III…**, keeping cards, research and league rank.
- Each new engine shows a **"DID YOU KNOW?"** fact card about real engines (iOS desc).
- Stars: 3 per engine; exact award rule unverified (one reviewer: missing a star on an
  earlier engine can't be fixed later — suggesting stars are one-shot at certification).

**Known ladder anchors** (from shots + iOS copy; gaps = must verify by playing):

| # | Engine | Spec observed |
|---|---|---|
| 1 | LAWN MOWER | 50cc, 2-stroke |
| 2–5 | moped, dirt bike, snowmobile twin, thumper (single) | order per iOS copy |
| 6 | PARALLEL TWIN 650 | unlocks Weekly Cup + daily events |
| 7–13 | V-twin, boxer twin, triple, inline-4, flat-4, inline-5, straight-6 | (iOS copy order; numbering unverified) |
| 14 | V6 3.5 | 3500cc · 6 cyl → certified 140 hp · 26.9% |
| 15 | RADIAL-5 | 7400cc · 5 cyl → 75 hp · 21.7% |
| 16 | RADIAL-7 | 12000cc · 7 cyl → 128 hp · 21.6% |
| 17 | V8 5.0 | 5000cc · 8 cyl · 4-stroke → targets 1.22K hp + 31.3% |
| 18 | RADIAL-9 | targets 2.06K hp + 28.3% |
| 19–23 | presumably V10, V12, W12, W16, RADIAL-14 | unverified |
| 24 | CORN COB 28 | 4 rows × 7 = 28 cyl, 71.5 litres — final engine / rebuild gate |

⚠️ The ladder is **not sorted by displacement or power** (a 12.0L radial certifies at
128 hp, then a 5.0L V8 targets 1.22K hp). Treat each row's targets as hand-tuned data, not physics.

## 6. The simulated engine (the part that makes or breaks the replica)

Per the iOS description (the most technical source):

- *"Airflow, mixture, compression, spark timing, knock, heat and friction are worked out
  for each of its 24 engines."*
- *"Pistons, rods and valves move in firing order on a cutaway drawing, and the exhaust
  note is built live from those same firings. Nothing you hear is a recording."*
- Inputs: AFR, spark advance, cam timing, piston crown (8), layout/shape, firing order
  (custom from inline-5), and the part tree (intake/exhaust/ignition/fuel/cooling/boost).
- Outputs: RPM, torque, power, temperature, efficiency %, knock flag, misfire %.
- Income: *"A running engine pays cash every minute, and more near the redline"*
  (tap/hold to rev; Auto-Rev hands-free mode; Auto-Tune via rewarded ad).

**Replica implication:** build one deterministic sim core —
per-cylinder firing events → crank angle integration → torque/power/temp/efficiency —
and drive *everything* (animation, audio pulses, gauges, income) from that single event stream.
Audio = synthesized pulses (oscillator burst + filtered noise per firing), scheduled from the
same firing order; zero audio samples needed. This is also the honest way to promise
"each engine sounds different": firing frequency/pattern differs by layout + order.

## 7. Meta & live-ops systems (from store copy; version differences flagged)

- **Daily loop:** 4 daily goals, free daily chest, daily gift, **DAILY SPIN**, daily-rewards calendar.
- **Season Pass:** free track + optional **ELITE** track (paid).
- **ENGINE WEEK** (1.4 headline): weekly themed event — build a themed machine
  (steam / electric / airplane in copy), climb a ~1,000-player leaderboard, win prizes.
  Store event card: *"New Weekly Leagues: race your engine to the World"*.
- **WEEKLY CUP** (iOS copy): from engine #6; weekly room of **30 seats**, 7 cups
  STREET→WORLD (top 12 promote, bottom 3 relegate), weekly + all-time WORLD boards, online,
  racing name = player-chosen. Functional description also mentions these modes
  (rollout "step by step" per 1.4 notes — may differ between Android/iOS builds):
  - **SPRINT:** 6-minute heat behind other screens; held throttle + timed NITRO.
  - **KNOCKOUT:** bracket of dyno pulls, 16-entry CITY CUP → 64-entry WORLD SERIES.
  - **OVERREV:** hold past redline, lift before it blows.
  - Daily events: from engine #6 one of 3 runs constantly, rotating every ~30 h.
- **Offline:** engine keeps paying "for a few hours" (cap), lab timers keep running.
  From engine #3 the game **must be online** (iOS small print) — likely anti-cheat/ad gating.
- **Languages:** 11–14. **Save:** local only; reviewers ask for cloud save.

## 8. Economy

| Currency | Source | Sink |
|---|---|---|
| Cash `$` (AA/AB/AC suffixes) | rev income/min, races, chest cash option, offline | part levels (exponential cost growth), research (cash + time), chest cash-open |
| Gems ◆ (purple, premium) | IAP packs, daily gift (+16), spin/goals | benches 2–3 (◆2,500 / ◆6,000), speedups?, premium keys |
| Trophies 🏆 | league/dyno wins (16–17 held in shots) | league rank display / season rewards? |
| Keys ×3 tiers (grey/purple/gold) | daily gift, goals, rewards | chests (Basic/Premium/… ) |
| Race tries (tickets, 5/5) | regen over time | dyno races |

- Income/min is *the* headline number (top-center) and scales with tune quality —
  though see the detune exploit in §9.
- Chest pity: Basic guarantees Rare in 10; Premium guarantees Epic in 10 / Legendary in 40 —
  a visible pity track, good practice to copy.
- Part costs observed at high ladder: `$52.4AA`–`$833AA` per level; research `$43.0AB` ≈ 5 min.

## 9. Monetization & review sentiment (what to copy, what to fix)

**Monetization as shipped:**
- Forced **ad breaks** during play (accumulate while away — reviewers report an ad within
  seconds of launching, and breaks stacking offline).
- **Remove Ads** IAP ≈ $10 (reviewer-reported) — stops *forced* breaks only; rewarded ads remain.
  iOS copy: ad breaks also end with **REMOVE ADS** or the **VIP BUNDLE**.
- Rewarded ads: AUTO-TUNE, AD CHEST (3/day), DOUBLE CASH, presumably spin/rev boosts.
- IAP: gem packs, Season Pass ELITE track, chest keys (random items disclosure).
- Android build rated 4.5★ *despite* this — the engine fantasy carries it.

**Top complaints (recurring across many reviews — your differentiation list):**
1. Forced-ad cadence is the #1 churn driver ("ad within 0.5s of opening", "~$10 to remove").
2. **Detune exploit:** max power/efficiency tune earns *least* $/min; sliding dials to
   minimum and tapping right earns more. Income must track tune quality in a replica.
3. Dyno mini-game feels **predetermined** — input appears to have no effect.
4. Engine variety feels shallow: different engines ≈ same loop, longer grind;
   several players say all engines sound alike (Android build).
5. Lab prices scale with engine tier, erasing the research bonus feel.
6. Can't revisit an earlier engine to earn a missed star.
7. Online requirement (from engine 3) + turning data off blocks play — resented.
8. Wants: cloud save.

## 10. Art direction spec (from shots + icon)

- **Icon** (`recon/icon.jpg`): black rounded square, front-on V-engine — two silver pistons
  with cyan/green valve stems angled in a V over a central crank pulley; blue rim light.
- Everything is **flat vector**: pistons = white/silver shapes, barrels = dark blue with fin
  lines, rods = light grey, crank = grey disc with holes, valves = cyan (intake) / green
  (exhaust) teardrops. No photos, no 3D.
- Engine drawing is **parametrized by layout**: radial = cylinders around one crank;
  V = two banks front-view (representative pistons, not all cylinders). Inline/boxer/W
  drawing conventions are *not* in the screenshots — capture by playing engines #1–13
  before locking the replica's renderer (§11).
- Motion cues from stills: orange-highlighted cylinder = problem cylinder; floating `+$` popups;
  gauge needles; the `11%` badge + dotted ring widget beside the hint bar.

## 11. Open unknowns — verify on-device before building

1. Part trees for engines #1–13, #19–24 (names, tiers, max levels — pips seen: 12/14/16).
2. Full engine list order/specs/targets; star-award rule; certification interaction
   (hold-at-redline duration? auto-check?).
3. Dyno RACE interaction on the current Android build (hold/lift shift lights per iOS copy
   vs the instant SURE WIN shown in shot 3 — maybe AUTO-WIN bypasses the mini-game).
4. Income formula (per-minute tick vs per-rev popup) and the detune-exploit curve.
5. Chest drop-rate tables (tap ⓘ), the 56-card list and each card's bonus; third chest tier.
6. Lab: all 26 projects, branch lists, timers/prices; bench-2/3 gating; speedup costs.
7. Offline earnings cap ("a few hours" — exact), ad-break cadence, online-from-engine-3 behavior.
8. The `11%` badge + circular `$` ring widget semantics on the ENGINE screen.
9. Drawing convention + sound per layout (inline, boxer, W, triples…).
10. SETUP screen specifics: 8 piston crowns (names/effects), layout choices, custom firing order UI.

## 12. Suggested replica build order

1. **Core sim + ENGINE screen** — parametrized cutaway renderer (single / inline / V / radial
   first), firing-order scheduler, rev-by-hold, gauges, parts tree with BEST recommender,
   cert targets. This is the product; everything else is retention chrome.
2. **Procedural audio** from firing events (Web Audio / native synth pulses) — no samples.
3. **GARAGE ladder data** (24 engines as JSON configs) + BUILD NEXT gating + stars.
4. **DYNO TUNE** (AFR first; spark/cam unlock via Lab) + **DYNO RACE** (league ladder,
   tries, AUTO-WIN) with *honest* skill input (fix complaint #3) and income ∝ tune (fix #2).
5. **LAB** — 6 branches × 26 projects, benches, offline timers.
6. **CHESTS/CARDS** — 3 tiers, pity tracks, published odds, 56-card pool.
7. **Dailies + Season Pass skeleton**, fake-rival weekly cup (server later).
8. **Prestige REBUILD Mk II+** (keeps cards/research/rank, resets ladder, bench 2 unlock).

Stack suggestion for this workspace: TypeScript + Vite, Canvas/SVG engine renderer,
Web Audio synth, localStorage save (then Capacitor for mobile / Play Games later).
Keep all balance data in JSON configs (`engines.json`, `parts.json`, `research.json`, `cards.json`)
so the ladder can be re-tuned without code changes.

## 13. Sources & assets

- Play PC page (given URL) · Android page · iOS page (long desc, §6–7 details)
- AppBrain app page — installs/ratings/rankings/history, permissions/libraries, review corpus
- Screenshots: `recon/screenshots/01…07` (1080×1920, official listing art — **reference only,
  do not ship**), icon `recon/icon.jpg`, duplicates in `recon/appbrain/`
- Recon date: 10 Dec 2026. Store numbers drift by region/day — re-check before quoting.

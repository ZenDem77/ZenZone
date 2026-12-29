# Master Pash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Master Pash, the first real boss of Moonglass: an old martial artist whose punches cross the room as fists of air.

**Architecture:** `Pash` extends `DungeonBoss`, so combos, stun bar, cues and second phase come from code that already works. New are `AirFist` (a projectile that can turn, burst or be sent back), `CountedSurge` (the blue attack that counts hits) and two scenes that run as `ultimateScene`, first in 2D, then with a 3D picture on top of the same timeline.

**Tech Stack:** HTML5 Canvas, WebGL for the 3D scenes, vanilla JavaScript ES modules, `node --test`. No dependencies.

**Spec:** `docs/specs/master-pash.md`, parts 3 to 8 of its §10. The checklist he must pass is `docs/specs/boss-arena.md` §6.

## Global Constraints

- One class per file, no inline comments, canvas shapes only, no image files. Still things use `SeededRandom`.
- Tunable numbers live in `data/`: his moves in `data/dungeonBosses.js`, sounds in `data/bossSounds.js` and `data/bossRecordings.js`, look and scenes in `data/pash/`.
- All damage goes through `systems/DamageSystem.js`, all saving through `systems/SaveSystem.js`.
- Everything works with fingers only (GDD §16): texts at least 20 px, buttons at least 64 px on a phone.
- Every player text has a standard and a simple version, and touch words when it names a key.
- Every new animation gets its sounds in the same task. Free recordings are listed in `CREDITS.md`. No drum-like sounds except the heartbeat.
- Every new file is listed in GDD §13. After every part, the GDD sections about Moonglass match the game.
- Level 75, stun bar, 9s stun, no normal attacks, 3s breath with 5 hits, heavy counts as 3. **These were decided by the user and are not tuned.**
- Matt, Terence, Qyrie, Frank, Kiyo and Zen behave exactly as before. In particular, a heavy, E or ultimate still breaks their blue attacks at once.
- At most 3 full flashes in a second, also with Reduced Flashes. Nothing covers the player at the moment of a hit.
- **Commits:** the user decides. No task commits by itself. At the end of a part, ask; the body is a numbered feature list without a Co-Authored-By line. Ask before pushing.
- **After each part:** explain briefly, say how to test on a computer and a phone, and wait for approval.
- **Test commands:** one file: `node --test tests/<file>`. Everything: `node tools/check.mjs` (it may be split into parallel runs, but every test must run).

## Decisions made here

These fill gaps in the spec. The user can change any of them.

1. **The edge burst has the color of its fist** and shares its hit: whoever was hit by the fist, or answered it, is not hit by its burst.
2. **Evading instead of parrying:** classes that evade (Archer, Summoner, Mage) let the Mountain Fist pass. It is not sent back, and the stun bar gets the normal amount.
3. **Hundred Fists does not hold the player.** A touch is 0.3 of a red hit and does not stagger. Otherwise the 0.7s stagger of a red hit would be longer than the 0.6s between two touches, and there would be no way out.
4. **Every hit of an E skill counts 3** in Deep Breath, except the Reaper's quick cuts, which count 1. The Summoner's beasts do not count, as today.
5. **He never walks.** One Step is his only movement.
6. **His stars stay test stars** (win only) until the user has played him.
7. **He stays hidden in a released game** (`finished: false`) until every line of the checklist is done.

## Review Focus

1. The stun bar fills while a fist, a burst or a sent-back Mountain Fist is on the way: everything is gone at once and nobody is hurt (Task 5).
2. The player dies, leaves or hides the game during a scene: one result, no player stuck in a grip, no frozen clock (Task 10).
3. The player stands at the edge or right on top of him when a scene begins or ends: both end inside the floor and not inside each other (Task 10).
4. The graphics card drops the 3D picture in the middle of a scene: the 2D goes on from the same moment and the hit lands exactly once (Task 13).
5. A Deep Breath starts while the player holds a heavy attack, or is a Ronin or Reaper whose heavy has no cooldown: the charge is kept (Task 6).

## File Map

| File | Job |
|---|---|
| `data/arenaBosses/pash.js` | His entry on the list: level, stun, floor, hint, stars |
| `data/dungeonBosses.js` (`pash`) | Moves, combos, signature, breath |
| `data/pash/look.js`, `scenes.js`, `solid.js` | Body and poses; beats of both scenes; their 3D settings |
| `entities/pash/Pash.js` | The boss |
| `entities/pash/AirFist.js` | A fist of air |
| `entities/pash/CountedSurge.js` | Blue attack with worth per hit |
| `entities/pash/Storm.js` | Hundred Fists |
| `ai/PashBrain.js` | Waits so that two answers never clash; prefers fair combos |
| `render/bosses/PashArt.js`, `PashPoses.js`, `FistArt.js` | Body; poses; air fists and palms |
| `cinematics/pash/BreathScene.js` | What both scenes share: time, hit, damage, end |
| `cinematics/pash/OneFinger.js`, `ThroughMirror.js` | The two scenes in 2D |
| `cinematics/pash/PashRehearsal.js` | Draws both once while loading |
| `cinematics/pash/PashBow.js` | Defeat |
| `cinematics/pash/solid/BreathSet.js`, `BreathPicture.js`, `OneFingerPlay.js`, `ThroughMirrorPlay.js`, `PashModel.js`, `FistModel.js` | 3D |
| `assets/audio/pash/` with `CREDITS.md` | Recordings |
| `tests/helpers/pash.mjs`, `tests/pash.test.mjs`, `pashBreath.test.mjs`, `pashScenes.test.mjs`, `pash3d.test.mjs` | Tests |
| `tools/scenes/pash.mjs` | Screenshots of every attack, pose and beat |

---

# Part 3: His fight, with a simple look

### Task 1: He stands on the list

**Files:**
- Create: `data/arenaBosses/pash.js`, `entities/pash/Pash.js`, `tests/helpers/pash.mjs`, `tests/pash.test.mjs`
- Modify: `data/arenaBosses/index.js` (he comes first), `data/dungeonBosses.js`, `data/enemies.js`, `data/bossSounds.js`, `data/config.js` (`deathEffects.tiers` and `.sounds`), `systems/DungeonSpawner.js` (`TYPES`), `render/bosses/BossBody.js` (`ARTS`), `render/MoonSign.js` (sign `fist`), `data/bossLetters.js`, `cinematics/DungeonBossIntro.js`, `tools/balance/bossDuel.mjs`, `tools/balance/arena.mjs`

**Interfaces:**
- Produces: `ARENA_PASH = { id: 'pash', kind: 'pash', level: 75, hits: 200, rank: 'B', finished: false, color: '#f0d9a0', sign: 'fist', floor: { deep: '#141228', glow: '#a08a5c', mist: '#f4e6c0' }, stun: { method: 'bar', time: 9, gains: { heavy: 0.06, parry: 0.1, dodge: 0.06, strikeBack: 0.3, sentBack: 0.16, normal: 0.006 } }, hint, stars }`
- Produces: `class Pash extends DungeonBoss`; `setRank(rank)` keeps `BOSS_RANKS[rank]` and adds `kit.rules` (`{ opening: 1.4 }`)
- Produces in the helper: `pashFight(options)` → the result of `arenaFight({ id: 'pash', level: 75, ...options })` plus `boss`, awake, and with a brain that starts nothing on its own; `order(fight, moveId)` runs `boss.perform(moveId, 0, state)`; `awake(fight)` gives the brain back

Tier values: name `Master Pash`, `sides: 32`, `radius: 40`, `moveSpeed: 0`, `recovery: 0.5`, `material: 'armor'`, like Frank, until his own sounds come in Task 9. `enemyHitsToKill: 6`, like Matt and Frank.

- [ ] **Step 1: Write the failing tests** in `tests/pash.test.mjs`
  - `'Pash is on the list at level 75 with a 9s stun bar'`: `boss.level === 75`, `boss.stun.time === 9`, `boss.gauge instanceof BarStun`, `boss.maxHp === Math.round(200 * StatSystem.referenceHit(75, boss.stat('defense')))`
  - `'a released game does not show him yet'`: `ArenaRoster.shown(true)` has no `pash`
  - `'his name can be written in the intro'`: every character of every `DUNGEON_TIERS` boss name except the space has an entry in `BOSS_LETTERS`, and `new DungeonBossIntro(state, boss)` has one letter fewer than `'MASTER PASH'.length`
  - `'he never walks'`: with the player 500 px away and no attack for 5s, his position is unchanged
- [ ] **Step 2:** Run `node --test tests/pash.test.mjs`. Expected: FAIL, the entry is missing.
- [ ] **Step 3: Implement.** Letters to add: `H`, `O`, `P`, `S`. A space takes 0.4 of the letter height and draws nothing. Hint: standard "Parry and evade to fill his bar. Five hits break his breath.", simple "Parry him. Hit him 5 times when he breathes in." Until Task 8 `PashArt` draws only a circle with a beard and two hands.
- [ ] **Step 4:** Run the file again. Expected: PASS. Run `node --test tests/arena.test.mjs tests/bosses.test.mjs`. Expected: PASS.

### Task 2: Air fists

**Files:**
- Create: `entities/pash/AirFist.js`, `render/bosses/FistArt.js`
- Modify: `entities/pash/Pash.js`, `data/dungeonBosses.js` (moves, and `HAZARD_VIEW.colors.gold`)
- Test: `tests/pash.test.mjs`

**Interfaces:**
- Consumes: `Projectile`, `GroundHazard`, `ArenaMap.edgeDistance(point, angle, radius)`
- Produces: `new AirFist({ ...Projectile fields, clenched, sentBack = null, turn = null, volley = {} })`; `fist.armed` (false until a returning fist has turned); `fist.sendBack(clock, world)`
- Produces: `Pash.throwFist(world, { angle, from = this, ...settings })` → `AirFist`, with its edge burst when `settings.burst` is set

| Move | Type | Windup | Speed | Radius | Extra |
|---|---|---|---|---|---|
| `long` Long Fist | red | 0.75 | 900 | 34 | edge burst |
| `mountain` Mountain Fist | gold | 1.1 | 380 | 62 | edge burst, sent back at 1100, worth 2 normal hits |
| `twins` Twin Mountains | gold | 0.9 | 420 | 56 | two, 0.6s apart, sent back too, no burst |
| `returning` Returning Fist | gold | 0.8 | 760 | 44 | passes 130 px beside the player, turns 260 px behind them, comes back at 560 |

- [ ] **Step 1: Write the failing tests**
  - `'a Long Fist crosses the room and is red'`: with the player 700 px away, they are hit once by `moveId` `long`; after a sidestep of 120 px they are not
  - `'a parried Mountain Fist flies back and fills the bar more'`: a Swordsman defends at the cue; within 2s the boss loses HP to it and `boss.gauge.value` is at least `parry + sentBack - 0.001`
  - `'an evaded Mountain Fist flies on'`: an Archer defends; `boss.gauge.value` rises by `parry` only and the fist is still alive
  - `'a Returning Fist only hits on its way back'`: standing still, the player has full HP until `fist.armed`, then is hit from behind; `goldHitIn(player)` is `Infinity` before it turns
  - `'a fist bursts at the edge, 120 px wide, and is shown first'`: right after the throw one hazard of radius 60 exists at the edge; it lands within 0.05s of the fist's arrival
  - `'whoever was hit by the fist or answered it is not hit by its burst'`: with the player's back to the edge, hit, parry and evade each cost at most one hit
- [ ] **Step 2:** Run the file. Expected: the six new tests FAIL.
- [ ] **Step 3: Implement.** `sendBack` runs from `onHit` when the outcome is `defended`: it turns the fist to `hits: 'enemies'` with the player as owner, deletes the pending burst, and on reaching him calls `CombatSystem.resolveHit` with `attackType: 'parry'` and then `gauge.add('sentBack', time)`. `FistArt.fist(ctx, fist, clock)` draws a clenched, narrow red fist or a round, open gold one with a clear outline and a trail of wind.
- [ ] **Step 4:** Run the file. Expected: PASS.

### Task 3: The close and the ground attacks

**Files:**
- Modify: `entities/pash/Pash.js`, `data/dungeonBosses.js`
- Test: `tests/pash.test.mjs`

**Interfaces:**
- Produces: casts `fallingPalm(world)` and `closingHands(world)`. Moves that hit through a cast carry `lands: 'red'`, because their windup itself hits nobody

| Move | How |
|---|---|
| `door` Close Door | red slash, full circle, windup 0.8, radius 210, reach 190, `instead: 'palm'` |
| `palm` Falling Palm | cast, windup 0.5, then a red circle of radius 115 at the player's place, 0.75s later |
| `hands` Closing Hands | cast, windup 0.6, then two red fists from 420 px left and right of the player, seen from him, both arriving 0.8s later |
| `step` One Step | gold lunge, windup 0.95, reach 300, 190 px in 0.2s, `instead: 'mountain'` |

- [ ] **Step 1: Write the failing tests**
  - `'Close Door is only used when the player is near'`: at 400 px `brain.reaching('door', 400)` is `'palm'`
  - `'Falling Palm lands where the player stood'`: standing still is a hit, 130 px further is not
  - `'both Closing Hands arrive together and hit once'`: both land within 0.05s and cost one hit; a dash at the cue costs nothing
  - `'One Step moves him once and stays on the floor'`: he moves at most 190 px and `map.reach(boss) <= map.floor - boss.radius`, also when the player stands at the edge
  - `'he has no normal attack'`: every move except `storm` has type `red`, `gold` or `blue`, or `lands: 'red'`
- [ ] **Step 2:** Run the file. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Closing Hands are two `AirFist`s that share one `volley`.
- [ ] **Step 4:** Run the file. Expected: PASS.

### Task 4: Hundred Fists

**Files:**
- Create: `entities/pash/Storm.js`
- Modify: `entities/pash/Pash.js`, `data/dungeonBosses.js`
- Test: `tests/pash.test.mjs`

**Interfaces:**
- Produces: script move `storm`; `class Storm { constructor(boss, settings, world); update(dt, clock, world); render(ctx); get live(); get finished() }`
- Settings: `{ warn: 1, time: 4, width: 230, turn: 0.35, hitGap: 0.6, share: 0.3, fists: 26 }`; `kit.signature = { cooldown: 26, moves: ['storm', 'mountain'], enraged: ['storm', 'twins'] }`

- [ ] **Step 1: Write the failing tests**
  - `'the storm hits at most once every 0.6s and never staggers'`: a player who stands still for the whole storm takes at most 7 touches of 0.3 red hits, and `player.isStaggered(clock)` is never true
  - `'every class can walk out of the storm'`: for each class, a player at 350 px who walks around him from the first warning is touched at most once
  - `'the storm shows its lane first'`: nobody is hurt during the first second
  - `'a stun ends the storm at once'`: after `boss.collapse(state)` there is no touch for 9s
- [ ] **Step 2:** Run the file. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Touches call `CombatSystem.resolveHit` with `attackType: 'red'`, `multiplier: share`, `moveId: 'storm'` and `effects: { stagger: 0, knockback: false }`. The drawn fists come from `SeededRandom` and are pictures only; the lane decides who is hit. Its edge burst runs along with the lane as a red strip at the edge.
- [ ] **Step 4:** Run the file. Expected: PASS.

### Task 5: Fair combos

**Files:**
- Create: `ai/PashBrain.js`
- Modify: `entities/pash/Pash.js` (`createBrain`, `dangers`), `data/dungeonBosses.js` (combos)
- Test: `tests/pash.test.mjs`

**Interfaces:**
- Produces: `Pash.dangers(world)` → `[{ answer: 'dash' | 'defend', at }]`, `at` in seconds from now, for every fist, burst and hazard that can still hit the player
- Produces: `PashBrain extends BossBrain`: `clears(moveId, world)` is true when the move would land at least `kit.gap` (0.45s) away from every danger that needs another answer. `engage` keeps waiting while it is false; an attack that waited never breaks the 1.4s opening

Combos (the last column is the phase from which they are used):

| Moves | Weight | Suits | Phase |
|---|---|---|---|
| `long`, `mountain` | 2 | far | 1 |
| `long`, `palm`, `returning` | 2 | far, early | 1 |
| `door`, `step` | 2.6 | near | 1 |
| `hands`, `mountain` | 1.8 | cornered, early | 1 |
| `palm`, `long`, `twins` | 1.8 | greedy | 1 |
| `returning`, `door`, `mountain` | 1.6 | near, greedy | 1 |
| `long`, `hands`, `twins`, `palm` | 1.8 | far | 2 |
| `step`, `door`, `returning`, `long` | 1.8 | near | 2 |

- [ ] **Step 1: Write the failing tests**
  - `'no combo asks for more than two dashes in a row'`: over all combos and signatures, with each `instead` swapped in, never 3 reds in a row; lengths are 2 to 3 in phase 1 and 2 to 4 in phase 2
  - `'after a combo he waits at least 1.4s'`: over 60s of play with seeds 1 to 5, the time from the end of a combo to the next windup is at least 1.4s
  - `'two different answers never land together'`: over 60s with seeds 1 to 10, both phases, at 150, 350 and 600 px, no `dash` danger is within 0.3s of a `defend` danger
  - `'a stun removes every fist, burst and palm'`: `collapse` with each move on the way, also with a fist that was sent back; the player loses no HP for 9s, and he is hit by the sent-back fist or it is gone, without an error
- [ ] **Step 2:** Run the file. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the brain, the combos and `dangers`.
- [ ] **Step 4:** Run the file and `node --test tests/arenaStun.test.mjs`. Expected: PASS.

### Task 6: Deep Breath

**Files:**
- Create: `entities/pash/CountedSurge.js`, `tests/pashBreath.test.mjs`
- Modify: `entities/Enemy.js` (`createSurge()` returns `new Surge(this, this.surgeSettings)`; `beginWindup` uses it), `entities/HeavyCharge.js` (`makeReady()`), `entities/ReaperPlayer.js`, `systems/CombatSystem.js`, `ui/SurgeRing.js`, `entities/pash/Pash.js`, `data/dungeonBosses.js`

**Interfaces:**
- Produces: `kit.breath = { windup: 3, still: 0, marks: 5, stun: 1, strong: ['ultimate'], worth: { normal: 1, heavy: 3, skill: 3, parry: 3 }, pull: 70 }`; `Pash.surgeSettings` is `{ ...CONFIG.combat.blue, ...kit.breath }`; `moves.surge.pace = { first: 15, cooldown: 25 }`
- Produces: `CountedSurge.strike(attackType, worth = settings.worth[attackType] ?? 0)`; `resolveHit` takes an optional `breathWorth` and passes it to `target.struck(attackType, clock, world, breathWorth)`; the Reaper's quick E cuts pass 1
- Produces: `HeavyCharge.makeReady()` ends the cooldown and leaves a running charge alone
- Produces: `Pash.landBreath(clock, world)`: 3 normal hits of damage, and the player keeps at least 1 HP if they had more than half. In this part `releaseSurge` shows today's blue blast and calls it; Task 10 replaces the show

- [ ] **Step 1: Write the failing tests** in `tests/pashBreath.test.mjs`
  - `'five normal hits break it and four do not'`
  - `'a heavy counts as three'`: heavy + 1 normal does not break it, heavy + 2 normal does
  - `'an E skill counts as three and a quick Reaper cut as one'`
  - `'an ultimate breaks it at once'`
  - `'a heavy still breaks every other boss at once'`: Matt, Terence, Qyrie and Frank with one `heavy`, one `skill`
  - `'the heavy attack is ready when he breathes in, and a held one goes on'`: with the cooldown running, `player.heavy.isReady(clock)` is true on the first frame; with a charge running, `chargeStartedAt` is unchanged; the same for Ronin and Reaper
  - `'every class can break it in 3s without its ultimate'`: a scripted player of each class who starts at 350 px, walks in and uses one heavy and normal attacks
  - `'the air pulls the player in and never through him'`: a player who stands still at 500 px is closer after 3s, and never closer than `boss.radius + player.radius`
  - `'broken: he is stunned for 1s and the bar rises by strikeBack'`
  - `'not broken: three normal hits, and more than half HP keeps 1 HP'`: at 100% and 51% HP the player lives, at 40% they fall
  - `'never during a combo, a signature or a stun, first after 15s'`: over 90s with seeds 1 to 5
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3: Implement.** Damage: `DamageSystem.deal(boss, player, { attackType: 'blue', multiplier: 3 * normal / blue, leaves })` with the two values from `CONFIG.damage.multipliers`. `SurgeRing` draws one mark for each `settings.marks` already; check that five fit on a phone.
- [ ] **Step 4:** Run the file, `node --test tests/bosses.test.mjs` and `node --test tests/touch.test.mjs`. Expected: PASS.

### Task 7: The stun bar measured, and the end of part 3

**Files:**
- Modify: `data/arenaBosses/pash.js`, `data/dungeonBosses.js`, `tools/balance/DuelBot.mjs` (answers for his scripts), `tools/scenes/pash.mjs` (new), `docs/GDD.md`

- [ ] **Step 1:** Teach the balance bots his moves: they leave the storm's lane, wait for a Returning Fist to turn, and attack during Deep Breath. Without this the numbers mean nothing.
- [ ] **Step 2:** Run `node tools/balance/arena.mjs 12 decently`. Change only `gains`, `hits` and pauses until all six classes have: first stun at 25s or sooner, one stun every 20 to 25s, 90 to 120s for a fight, no win before the second stun. These are first values; Task 15 checks them again with the scenes.
- [ ] **Step 3:** Make `tools/scenes/pash.mjs`: every attack at its first sign, in flight and at the hit, on 1280x720 and both phone sizes. Look at every picture. Red and gold must be told apart in gray too.
- [ ] **Step 4:** Update GDD §13 and the Moonglass sections. Run `node tools/check.mjs` and `node tools/qa/hunt.mjs --plans=arena --seconds=45`. Expected: no failures.
- [ ] **Step 5: STOP.** Explain, say how to test, ask for approval and about the commit.

---

# Part 4: His look and sounds

### Task 8: Body, poses and faces

**Files:**
- Create: `data/pash/look.js`, `render/bosses/PashArt.js`, `render/bosses/PashPoses.js`
- Modify: `render/bosses/BossBody.js`, `render/bosses/FistArt.js`, `entities/pash/Pash.js`
- Test: `tests/pash.test.mjs`

**Interfaces:**
- Produces: `PashPoses.at(boss)` → `{ lean, lift, squash, left: { x, y, turn, open }, right: {…}, robe, face }`, a pure function of the boss's state and time; `PashArt.under/over(ctx, boss, body, clock)`

- [ ] **Step 1: Write the failing tests**
  - `'every attack has its own first sign'`: at 40% of the windup, the hands of any two moves differ by at least 18 px in total
  - `'poses flow without a jump'`: over 30s of fighting, no hand moves more than 60 px in one frame, except during a punch
  - `'he kneels while stunned and stands up again'`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement** the look from spec §2: thin old man, white beard, topknot, open robe, wrapped hands apart from the body. Beard, robe and topknot follow late and settle. First signs as in the table of spec §4. Faces: calm, breathing in, laughing on one knee, coughing, sad smile. The portrait on the card comes from `BossPicture` and must show beard and hands.
- [ ] **Step 4:** Run the tests. Expected: PASS. Look at every pose on both phone sizes, and at the bodies in all 2D and 3D class ultimates and in Flicker. If the 3D card cuts off hands or beard, give him a wider drawing area there; his full 3D body comes in Task 12.

### Task 9: Sounds, mist, bow, second phase and defeat

**Files:**
- Create: `cinematics/pash/PashBow.js`, `assets/audio/pash/CREDITS.md` and clips
- Modify: `data/bossSounds.js`, `data/bossRecordings.js`, `entities/pash/Pash.js`, `render/MirrorFloor.js`, `cinematics/DungeonBossIntro.js`, `states/ArenaState.js`, `data/dungeonBosses.js`
- Test: `tests/pash.test.mjs`, `tests/audio.test.mjs`

**Interfaces:**
- Produces: `MirrorFloor.mist` (torn open by fists, closes in about 2s); an actor may have `reflection(clock)` → a pose, `null` for today's copy; `Pash.reflection(clock)`
- Produces: `rising` move: cast, `lands: 'red'`, a dark ring for 1s, radius 105; `kit.bow = 1.6` seconds for the phase change
- Produces: `ArenaState` waits for `foe.farewell` (`PashBow`, 2.4s) before the result

- [ ] **Step 1: Write the failing tests**
  - `'every move has a windup and an attack sound of its own'`, and no sound is shared by a red and a gold move
  - `'at half HP he bows, and never during a stun'`: with `hp` at 50% in the middle of a stun, the phase begins after it ends
  - `'Rising Fist comes only in the second phase, and alone'`: nothing else lands within 0.45s of it, seeds 1 to 10
  - `'his reflection copies him until the second phase'`
  - `'beaten, he bows and sinks, and the win counts once'`: also when he is beaten during a storm, a breath or a stun; leaving during the bow keeps the win
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Sounds as in spec §8, recordings layered with synthesized bass, all listed in `CREDITS.md`. Add `rising` to the two combos of phase 2 as a possible first move. The intro uses `DungeonBossIntro` with his bow in it.
- [ ] **Step 4:** Run the tests. Expected: PASS. Listen by measuring: level and length of every clip like the other bosses.
- [ ] **Step 5:** Screenshots of bow, phase change, kneeling, defeat. Update the GDD. Run `node tools/check.mjs`.
- [ ] **Step 6: STOP.** Explain, say how to test, ask for approval and about the commit.

---

# Part 5: The scenes in 2D

### Task 10: What both scenes share

**Files:**
- Create: `data/pash/scenes.js`, `cinematics/pash/BreathScene.js`, `tests/pashScenes.test.mjs`
- Modify: `states/ArenaState.js`, `entities/pash/Pash.js` (`releaseSurge`, `sheltered`)

**Interfaces:**
- Consumes: `Pash.landBreath(clock, world)`
- Produces: `ArenaState.startBreath(boss)` opens `OneFinger` in phase 1 and `ThroughMirror` in phase 2 as `ultimateScene`; `boss.scenesSeen` (a `Set`, new for each fight) picks the short version
- Produces: `class BreathScene { constructor(state, boss, { kind, short }) }` with everything `CombatState` asks of an `ultimateScene` (the public members of `cinematics/flicker/FlickerScene.js`), plus `beats`, `spots: { start, end }`, `hit()`, `finish()`
- Beats in `data/pash/scenes.js`: One Finger `{ drag: 0, still: 1.1, touch: 1.5, tap: 2.1, hit: 2.2, skip: 2.4, end: 3.6 }`, short `{ drag: 0, still: 0.45, touch: 0.6, tap: 0.85, hit: 0.95, skip: 1.05, end: 2 }`; Through the Mirror `{ lift: 0, punch: 0.9, under: 1.3, hit: 1.9, burst: 2.2, end: 3.6 }`, short `{ lift: 0, punch: 0.4, under: 0.6, hit: 0.95, burst: 1.15, end: 2 }`

- [ ] **Step 1: Write the failing tests**
  - `'the right scene plays in each phase, long once and then short'`: 3.6s, then 2s
  - `'the hit lands exactly once, at its beat'`: HP is unchanged before `beats.hit`; one hit after; the same amount as `landBreath`
  - `'the game clock stands still'`: `game.clock`, `state.time` and all cooldowns are the same before and after
  - `'afterwards nobody is hurt for 1s, he waits 1.5s and all dashes are ready'`
  - `'it starts and ends on the view of the fight'`: camera position and zoom on the first frame differ from the frame before by less than 2 px, and on the last from `camera.follow` by less than 2 px
  - `'everyone ends inside the floor and apart'`: from the center, the edge and on top of him, at every 45°
  - `'falling during a scene shows one result'`: at 40% HP
  - `'leaving or hiding the game during a scene sets the player free'`: `player.captor === null`, back at the pool with the stored HP
  - `'it cannot be skipped'`: skip key, tap and pause button change nothing about its length; pausing holds it
- [ ] **Step 2:** Run `node --test tests/pashScenes.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** with a plain picture (camera, player and boss at their spots). `finish()` calls `player.letGo(scene)`, `player.guard(clock, 1)`, fills the dashes, sets `boss.calmUntil` (read by `sheltered`) and `brain.restUntil`. Beasts of the Summoner stand still and unhurt.
- [ ] **Step 4:** Run the file. Expected: PASS.

### Task 11: One Finger and Through the Mirror in 2D

**Files:**
- Create: `cinematics/pash/OneFinger.js`, `cinematics/pash/ThroughMirror.js`, `cinematics/pash/PashRehearsal.js`
- Modify: `data/pash/scenes.js`, `data/bossSounds.js`, `data/bossRecordings.js`, `states/ArenaState.js` (`sceneSteps` adds the rehearsal), `tools/scenes/pash.mjs`
- Test: `tests/pashScenes.test.mjs`

**Interfaces:**
- Produces: `OneFinger` and `ThroughMirror extends BreathScene`, each with `timeline()`, `framing()` and its `render…` methods

- [ ] **Step 1: Write the failing tests**
  - `'One Finger is silent between the stop and the tap'`: from 1.1 to 2.1 no sound starts, and loops and music are at 0; the tap is the first sound, the hit the loudest
  - `'the player skips three times, each softer'`: three rings, three sounds with falling volume
  - `'nothing covers the player at the hit'`: in both scenes the last thing drawn within one player radius at `beats.hit` is the player
  - `'never more than 3 full flashes in a second'`: both scenes, both lengths, with and without Reduced Flashes
  - `'both work with every class, look and weapon'`: every class with its full path, each frame draws without an error
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement** the beats of spec §6.1 and §6.2. The player is drawn with the real `renderPlayer` body in all poses; upside down is the same drawing turned over inside the reflected room.
- [ ] **Step 4:** Run the tests. Expected: PASS. Screenshots at every beat, both lengths, 1280x720 and both phone sizes, on a melee and a ranged class. Look at all of them.
- [ ] **Step 5:** Measure with `node tools/qa/speed.mjs`: no frame of a scene slower than today's 2D ultimates. Update the GDD. Run `node tools/check.mjs`.
- [ ] **Step 6: STOP.** Explain, say how to test (Settings: Cinematics on 2D), ask for approval and about the commit.

---

# Part 6: The scenes in 3D, at Morning grade

### Task 12: Stage, bodies and mirror

**Files:**
- Create: `data/pash/solid.js`, `cinematics/pash/solid/BreathSet.js`, `BreathPicture.js`, `PashModel.js`, `FistModel.js`, `tests/pash3d.test.mjs`
- Modify: `cinematics/ultimates/solid/UltimateSet.js`, `states/ArenaState.js`

**Interfaces:**
- Produces: `UltimateSet` with instance methods `stagesOf(state)` and `lookOf(state)` in place of the static ones; behavior unchanged
- Produces: `BreathSet extends UltimateSet`, owned by `ArenaState` and only made for Pash; `BreathPicture extends UltimateSolid` with a mirror floor, a water surface that can break, and the moon
- Produces: `PashModel` (body, beard, robe, hands with fingers) and `FistModel` (a fist of wind, any size)

- [ ] **Step 1: Research first.** Look up current ways to do planar reflections, breaking water, wind made visible and soft light in WebGL. List the sources in GDD §12 next to those of the other scenes.
- [ ] **Step 2: Write the failing tests**
  - `'the class ultimates still get ready as before'`: `tests/ultimates3d.test.mjs`, `flicker3d` and `moonless3d` pass unchanged
  - `'the 3D stage is ready before his fight and only for him'`: ready after loading Pash, `null` for Matt and Frank
  - `'it is freed on leaving'`: 5 visits in a row leave no picture and no GL object behind
  - `'it shows the real player'`: `picture.hero.id` for every class equals that of its own ultimate
- [ ] **Step 3: Implement.** Use the quality levels of `UltimateSet` (`keepUp`), so a slow device gets fewer pixels and then 2D.
- [ ] **Step 4:** Run the four files. Expected: PASS.

### Task 13: Both scenes in 3D

**Files:**
- Create: `cinematics/pash/solid/OneFingerPlay.js`, `ThroughMirrorPlay.js`
- Modify: `data/pash/solid.js`, `cinematics/pash/BreathScene.js` (opens the picture, `isSolid`, `fallBack(error)`), `tools/scenes/pash.mjs`
- Test: `tests/pash3d.test.mjs`

**Interfaces:**
- Consumes: `beats` and `spots` of `BreathScene`; the 3D has no times of its own
- Produces: `OneFingerPlay` and `ThroughMirrorPlay extends SolidPlay`

- [ ] **Step 1: Write the failing tests**
  - `'2D and 3D have the same beats, damage and end'`: both kinds, both lengths, all six classes
  - `'when the 3D fails, the 2D goes on from the same moment'`: lose the context at 0.5s, at the hit and at 3s; `scene.time` does not jump, one hit in total, no error on screen
  - `'with Cinematics on 2D no 3D is made'`
  - `'first and last frame match the fight'`: player and boss are within 3 px of their 2D places
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Morning grade: light and shadow, air you can see, water that answers every touch; anticipation, follow-through and settling in every movement; one clear picture for each beat. The room-sized fist and the moon behind the broken mirror are the two pictures to remember.
- [ ] **Step 4:** Run the tests. Expected: PASS. Screenshots of every beat for all six classes and on both phone sizes. Look at all of them, improve, and look again.
- [ ] **Step 5:** Measure the frame rate at every quality level. Update the GDD. Run `node tools/check.mjs`.
- [ ] **Step 6: STOP.** Explain, say how to test, ask for approval and about the commit.

---

# Part 7: Balance and bug hunt

### Task 14: Bug hunt

**Files:**
- Modify: `tools/qa/plans.mjs`, `tests/pash*.test.mjs` for every bug found

- [ ] **Step 1:** Add to the arena plan: both scenes in both lengths, leaving at every moment, resizing and pausing during a scene, switching Cinematics between fights. Problems to report: a player with a captor outside a scene, anyone outside the floor, a value that is not a number.
- [ ] **Step 2:** Run `node tools/qa/hunt.mjs --plans=arena --seconds=45` until 200 runs in a row are clean. Every bug gets a test that fails without the fix.

### Task 15: Balance

**Files:**
- Modify: `data/arenaBosses/pash.js`, `data/dungeonBosses.js`, `docs/specs/master-pash.md` (the measured numbers), `docs/GDD.md`

- [ ] **Step 1:** Run `node tools/balance/arena.mjs 20` with `badly`, `decently` and `mastered`. Goals for `decently`: 90 to 120s; the slowest class needs at most 1.5 times the fastest; first stun at 25s or sooner; about 4 stuns; no win before the second; every class breaks at least half of the breaths.
- [ ] **Step 2:** For every class, play its longest combo that should fit into 9s: it fits, unhurt, and with the target in reach.
- [ ] **Step 3:** Fight at level 100 and 85: he is as hard as at 75. At 60 it is hard but nothing breaks.
- [ ] **Step 4:** Phone: `LIST=9 node tools/shot.mjs tools/scenes/phone.mjs <folder> --phone=1280x720x0` reports nothing too small in his scenes; warnings stay clear under the thumbs.
- [ ] **Step 5:** Go through `docs/specs/boss-arena.md` §6 line by line and write down the proof for each. Run `node tools/check.mjs` and `node tools/qa/offline.mjs`.
- [ ] **Step 6: STOP.** Report the table, say what is still open, ask for approval and about the commit.

---

# Part 8: Stars and reward, together with the user

### Task 16: After the user has played him

- [ ] **Step 1:** Measure with the bots what is possible for every class: time, parries and evades, breaths broken, hits by each move, hits in one stun.
- [ ] **Step 2:** Bring the user 3 to 5 star conditions with these numbers, and 2 or 3 ideas for the first 3-star reward. **Do not suggest** relics, farming, levels, medals, twists, dyes, trails or meals. Wait for the decision.
- [ ] **Step 3:** Build what was chosen, test first. `ArenaStars` knows `win`, `time`, `unhit`, `defends` and `stunHits`; a new kind gets its own test. The reward goes into `ArenaState.onThreeStars(entry)`, once per run, and must survive saving.
- [ ] **Step 4:** Every star is earned at least once by a bot for every class.
- [ ] **Step 5:** When the user is happy with the fight and every line of the checklist is done: set `finished: true`, and Matt and Frank stay hidden in a released game.
- [ ] **Step 6:** One fresh reviewer checks everything about Pash against both specs, this plan and its Review Focus. Fix what is important, run `node tools/check.mjs`, and report.
- [ ] **Step 7: STOP.** Ask about the commit, and separately about pushing.

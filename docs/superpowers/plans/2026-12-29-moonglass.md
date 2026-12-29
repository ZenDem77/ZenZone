# Moonglass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Moonglass, a place on Apex where the player picks a boss, fights it as often as they like and loses nothing, with long, safe stuns for combos.

**Architecture:** The pool is a landmark on the Apex map, added after the map's random trees and rocks are made. Fights run in a new `ArenaState`, built on the shared `CombatState` and the existing dungeon boss code. Three small classes hold the new rules: `ArenaVisit` (nothing lost), `ArenaStun` (the stun, the same for every boss) and one class per stun method.

**Tech Stack:** HTML5 Canvas, vanilla JavaScript ES modules, `node --test`. No dependencies.

**Spec:** `docs/specs/boss-arena.md`, parts 1 to 3 of its §8. Master Pash (`docs/specs/master-pash.md`) gets his own plan afterwards.

## Global Constraints

- One class per file, no inline comments, canvas shapes only, no image files.
- Tunable numbers live in `data/`, never in game logic. All damage goes through `systems/DamageSystem.js`, all saving through `systems/SaveSystem.js`.
- Everything works with fingers only (GDD §16): finger-sized buttons, readable at both phone sizes, no key, hover or wheel needed.
- Every player text has a standard and a simple version; a text that names a key also has touch words.
- Every new animation gets its sounds in the same task. Free recordings are listed in a `CREDITS.md` next to the clips. No drum-like sounds.
- Every new file is listed in GDD §13; `tools/check.mjs` fails without it.
- Dungeon bosses, Kiyo and Zen behave exactly as before.
- Never in the arena: exp, materials, crystals, keys, bond points, levels I to V, medals, relics.
- **Commits:** the user decides. No task commits by itself. At the end of a part, ask; the body is a numbered feature list without a Co-Authored-By line. Ask before pushing.
- **After each part:** explain briefly, say how to test on a computer and a phone, and wait for approval.
- **Test commands:** one file: `node --test tests/<file>`. Everything: `node tools/check.mjs` (about 5 minutes; it may be split into parallel runs, but every test must run).

## Decisions made here

These fill gaps in the spec. The user can change any of them.

1. **The pool is not game water.** You can walk on it, it doesn't slow you, and it is no `lake` in `data/areas.js`.
2. **Two stand-ins:** Matt (stun bar, 12s) and Frank (stunned at 75%, 50% and 25% HP, 6s). They show only while testing: `finished: false` hides them when `Device.released` is true.
3. **A released game without a finished boss** says "The water shows nothing yet." The branch should not be released before Master Pash is done.
4. **Bosses are level 75 or higher,** because stats stop growing at 75 and the level gap is then the only difference.
5. **Test stars** on the stand-ins follow the two proposals in spec §4: the first is winning, and stars may come from different fights.

## Review Focus

1. A save made before this update, with a gate, enemy or quest site where the pool now stands: it moves or is dropped, and the player is never stuck (Task 1).
2. Closing or hiding the game during the fight, the fall or the result screen: the player is back at the pool with their old HP, cooldowns and items (Task 6).
3. Winning and falling at the same moment, or pressing Again twice quickly: exactly one result and one fight (Task 6).
4. A Summoner above the boss's level: the beasts follow the level rule too (Task 5).
5. A stun that begins while the boss holds the player, or while poison or a shot is on the way: the player is free and unhurt at once (Task 10).

## File Map

| File | Job |
|---|---|
| `data/arena.js` | Place, scene, visit, stun, screens, colors and texts |
| `data/arenaSounds.js`, `data/arenaRecordings.js` | Sounds |
| `data/arenaBosses/matt.js`, `frank.js`, `index.js` | One entry per boss, and the list |
| `world/MoonglassPlace.js` | Position, clearing, path, stones |
| `world/ArenaLog.js` | What is saved |
| `world/ArenaMap.js` | Round floor of the fight |
| `systems/MoonglassSystem.js` | On the map: near, F, first sight, glimpses |
| `systems/ArenaRoster.js` | Which bosses show, and creating one |
| `systems/ArenaVisit.js` | Stores the player before a fight and restores them after |
| `systems/ArenaStars.js` | Checks star conditions |
| `states/ArenaState.js` | The fight |
| `entities/arena/ArenaStun.js` | Stun rules for every boss |
| `entities/arena/BarStun.js`, `MomentStun.js` | Stun methods |
| `cinematics/MoonglassSight.js`, `cinematics/ArenaSink.js` | First sight; sinking in and waking up |
| `render/MoonglassRenderer.js`, `render/MirrorFloor.js` | The place; the floor inside |
| `ui/arena/BossList.js`, `BossCard.js`, `ArenaResult.js`, `StunCounter.js` | Screens |
| `tests/helpers/moonglass.mjs`, `tests/moonglass.test.mjs`, `arena.test.mjs`, `arenaStun.test.mjs`, `arenaStars.test.mjs` | Tests |
| `tools/scenes/moonglass.mjs` | Screenshots |

---

# Part 1: The place

### Task 1: The clearing and the waypoint

**Files:**
- Create: `data/arena.js`, `world/MoonglassPlace.js`, `tests/moonglass.test.mjs`, `tests/helpers/moonglass.mjs`
- Modify: `data/areas.js` (Apex `landscape`), `world/Landscape.js`, `world/TerrainLayout.js`, `systems/SpawnSystem.js` (`isReserved`), `systems/GateSystem.js` (`freeBlocked`)

**Interfaces:**
- Produces: `MOONGLASS` in `data/arena.js`: `{ x: 7800, y: 1100, pool: 190, stones: 290, clear: 380, reach: 250, path: [[7980, 2300], [7930, 1900], [7850, 1550], [7800, 1330]], waypoint: { id: 'moonglass', name: 'Moonglass', x: 7960, y: 1390 } }`
- Produces: `new MoonglassPlace(spec)` with `contains(point, margin = 0): boolean`, `edge: { x, y }` (dry ground south of the pool) and `stoneSpots(count): { x, y }[]`
- Produces: `landscape.moonglass: MoonglassPlace | null`
- Produces: `apexVisit({ classId = 'melee', path = [], level = 85, seen = true, seed = 1 }) → { game, state, player, place }`, modeled on `lakeVisit` in `tests/helpers/kiyo.mjs`

**Trap:** `Landscape.isFree` decides where the seeded random puts trees and rocks. If it knew about the pool or its waypoint, trees and rocks could change place all over Apex. Create everything as today, then remove what stands inside the clearing. Today that is two rocks (7751,572 and 7694,1362) and no tree.

- [ ] **Step 1: Write the failing tests**

```js
test('the clearing removes only what stands in it', () => {
  const apex = AREAS[2];
  const build = (area) => {
    const landscape = new Landscape(area);
    const rocks = TerrainLayout.obstacles(area, landscape).filter(({ kind }) => !kind);
    return { trees: landscape.trees, rocks };
  };
  const before = build({ ...apex, landscape: { ...apex.landscape, moonglass: undefined } });
  const after = build(apex);
  const place = (list) => list.map(({ x, y }) => `${x},${y}`);
  assert.deepEqual(place(after.trees), place(before.trees));
  assert.equal(after.rocks.length, before.rocks.length - 2);
  assert.ok(place(after.rocks).every((spot) => place(before.rocks).includes(spot)));
});

test('the way to the pool is open', () => {
  const { state } = apexVisit();
  for (const [x, y] of MOONGLASS.path) assert.equal(state.map.blocksCircle({ x, y, radius: 40 }), false);
});

test('nothing appears at the pool', () => {
  const { state, place } = apexVisit();
  assert.equal(state.spawner.isReserved({ x: MOONGLASS.x, y: MOONGLASS.y }), true);
  assert.equal(place.contains({ x: MOONGLASS.x + 379, y: MOONGLASS.y }), true);
  assert.equal(place.contains({ x: MOONGLASS.x + 381, y: MOONGLASS.y }), false);
});
```

Also write `test('an old save with a gate, an enemy and a quest site at the pool')`: put all three at the pool, save, continue. Assert that no open gate, enemy or active quest site is inside `place.contains`, that the quest is still active, and that `map.blocksCircle(player)` is false.

- [ ] **Step 2: Run** `node --test tests/moonglass.test.mjs`. Expected: FAIL, `data/arena.js` not found.
- [ ] **Step 3: Implement.** `Landscape` creates the place and its waypoint after `createTrees` and keeps `spec.waypoints` for `isFree`. `TerrainLayout.obstacles` filters `placed` with `TerrainLayout.distance(rect, place) >= clear` after its loop. Loading a save moves gates and quest sites with their existing placement functions and drops enemies in the clearing.
- [ ] **Step 4: Run** the same command plus `node --test tests/landscape.test.mjs tests/areas.test.mjs tests/dungeon.test.mjs`. Expected: PASS.

### Task 2: The pool, the stones and F

**Files:**
- Create: `render/MoonglassRenderer.js`, `systems/MoonglassSystem.js`, `tools/scenes/moonglass.mjs`
- Modify: `states/MapState.js` (`loadArea`, `update`, `touchAction`, `renderArea`, `renderLabels`, `renderSkyLife`, `mapMarkers`), `data/arena.js`
- Test: `tests/moonglass.test.mjs`, `tests/touch.test.mjs`

**Interfaces:**
- Consumes: `landscape.moonglass` (Task 1)
- Produces: `new MoonglassSystem(world)` with `near: boolean`, `update(dt)`, `open(input): boolean`, `render(ctx, time)`, `renderLabels(ctx, simple)`; `MapState.moonglass` is null outside Apex
- Produces: `MapState.openBossList()`, which only sets `this.bossListOpen = true` until Task 7

**Look:** round pool with the moon in it, broken steps, one standing stone per shown boss with its sign and 3 star marks, a pale light column seen from afar, and moon stones along `MOONGLASS.path` that get closer together. Rain drops are not drawn over the pool. The player's reflection follows 0.25s late. Every 20 to 40s the shape of a shown boss passes below. Seeded random for everything that stands still.

- [ ] **Step 1: Write the failing tests**

```js
test('F opens the boss list only at the pool and only out of a fight', () => {
  const { game, state, player } = apexVisit();
  press(game, 'KeyF');
  assert.equal(state.bossListOpen, false);
  Object.assign(player, state.map.landscape.moonglass.edge);
  run(game, 0.1);
  assert.equal(state.bossListOpen, false);
  state.isFighting = () => true;
  press(game, 'KeyF');
  assert.equal(state.bossListOpen, false);
  delete state.isFighting;
  press(game, 'KeyF');
  assert.equal(state.bossListOpen, true);
});

test('walking on the pool does not slow the player', () => {
  const { state, player } = apexVisit();
  Object.assign(player, { x: MOONGLASS.x, y: MOONGLASS.y });
  assert.equal(state.water.ponds.some((pond) => pond.contains(player)), false);
});
```

In `tests/touch.test.mjs`: at the pool `state.touchAction` is truthy, away from it it is not, and tapping the hand button sets `bossListOpen`.

- [ ] **Step 2: Run** both files. Expected: FAIL, `moonglass` undefined.
- [ ] **Step 3: Implement,** following `systems/StorySpots.js` for `near`, the F key and the label. Prompt: "{talkKey} · Look into the water", simple "{talkKey} · Look in". Add a map marker. Add the sounds `moonglassHum` (a quiet bed near the pool) and `moonglassStep` (a ring under the feet).
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Look.** `node tools/shot.mjs tools/scenes/moonglass.mjs <folder>` for: path, pool from afar, at the edge, on the water, a glimpse, both phone sizes. No label may cover the player or another label.

### Task 3: What is saved

**Files:**
- Create: `world/ArenaLog.js`
- Modify: `world/Run.js`, `systems/SaveSystem.js`
- Test: `tests/moonglass.test.mjs`

**Interfaces:**
- Produces: `run.arena: ArenaLog` with `seen: boolean`, `record(id): { stars: boolean[3], time: number | null, stun: number, rewarded: boolean }`, `noteWin(id, { time, stars }): { newStars: number[], bestTime: boolean }`, `noteStun(id, damage): boolean` (true for a new best), `serialize()`

- [ ] **Step 1: Write the failing tests**

```js
test('stars add up over several fights and the best time stays', () => {
  const log = new ArenaLog();
  assert.deepEqual(log.noteWin('matt', { time: 90, stars: [true, false, false] }), { newStars: [0], bestTime: true });
  assert.deepEqual(log.noteWin('matt', { time: 95, stars: [true, true, false] }), { newStars: [1], bestTime: false });
  assert.deepEqual(log.record('matt'), { stars: [true, true, false], time: 90, stun: 0, rewarded: false });
});

test('broken arena data is cleaned', () => {
  for (const data of [null, 5, 'x', { seen: 1, bosses: [] }, { bosses: { matt: { stars: 'yes', time: -4, stun: NaN, rewarded: 2 } } }]) {
    const log = new ArenaLog(data);
    assert.equal(log.seen, false);
    assert.deepEqual(log.record('matt'), { stars: [false, false, false], time: null, stun: 0, rewarded: false });
  }
});
```

Also: a run saved and loaded with `SaveSystem` keeps the log, a save without `arena` starts empty, and records survive a fall elsewhere (`recordDeath`, then `reviveRun`).

- [ ] **Step 2: Run.** Expected: FAIL, `ArenaLog` not found.
- [ ] **Step 3: Implement** like `world/KiyoLog.js`. Records of bosses that are not in the list are kept, so removing a boss for a while loses nothing.
- [ ] **Step 4: Run** `node --test tests/moonglass.test.mjs tests/saves.test.mjs`. Expected: PASS.

### Task 4: First sight

**Files:**
- Create: `cinematics/MoonglassSight.js`, `data/arenaSounds.js`, `data/arenaRecordings.js`
- Modify: `systems/MoonglassSystem.js`, `states/MapState.js` (`updateStory`), `data/arena.js`
- Test: `tests/moonglass.test.mjs`

**Interfaces:**
- Consumes: `run.arena.seen` (Task 3)
- Produces: `MoonglassSystem.waitsToBeSeen(): boolean`; `new MoonglassSight(world, place)` extends `StoryScene`, 9s

**Beats** (spec §2.3): 0s rain silent, camera glides; 2s moon in the water, none above; 4s one drop, huge shapes in the reflection; 6s the player's reflection steps to the edge alone and looks up; 7.5s the name; 9s back.

- [ ] **Step 1: Write the failing tests**

```js
test('the first sight plays once, whole, and is saved', () => {
  const { game, state } = apexVisit({ seen: false });
  Object.assign(state.player, state.map.landscape.moonglass.edge);
  state.camera.follow(state.player, state.map, 0);
  run(game, 0.1);
  assert.ok(state.cinematic);
  const { hp } = state.player;
  press(game, 'Enter');
  watch({ state }, 8.8);
  assert.ok(state.cinematic);
  watch({ state }, 0.4);
  assert.equal(Boolean(state.cinematic), false);
  assert.equal(state.player.hp, hp);
  assert.equal(game.run.arena.seen, true);
  assert.equal(SaveSystem.load(1).arena.seen, true);
});
```

Also: it does not start during a fight or while Kiyo's first sight waits.

- [ ] **Step 2: Run.** Expected: FAIL, no scene.
- [ ] **Step 3: Implement** after `cinematics/kiyo/FirstSight.js`: empty `skip()`, `finish()` sets `seen` and saves. Sounds: rain cut off, a deep still tone, one real water drop (recording), a low swell for the shapes, a soft glass note for the name.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Look** at screenshots at 1, 3, 4.6, 6.5 and 8s, on a computer and a phone.

### Task 5: The list of bosses and the level rule

**Files:**
- Create: `data/arenaBosses/matt.js`, `data/arenaBosses/frank.js`, `data/arenaBosses/index.js`, `systems/ArenaRoster.js`, `tests/arena.test.mjs`
- Modify: `systems/DamageSystem.js`

**Interfaces:**
- Produces: `ARENA_BOSSES: Entry[]`. Entry: `{ id, kind, level, hits, finished, sign, stun: { method, time, ...settings }, hint, stars, floor }`. `hits` is the HP in normal hits
- Produces: `ArenaRoster.shown(released = Device.released): Entry[]`, `ArenaRoster.create(entry, spot, run): DungeonBoss`
- Produces: `player.levelMatch: number | null`; `DamageSystem.levelGap(attacker, target): number`

- [ ] **Step 1: Write the failing tests**

```js
test('every boss entry is complete', () => {
  for (const entry of ARENA_BOSSES) {
    assert.ok(entry.level >= 75 && entry.level <= 100, entry.id);
    assert.ok(entry.stun.time > 0 && entry.hits > 0 && entry.stars.length === 3, entry.id);
    assert.ok(entry.hint.standard && entry.hint.simple, entry.id);
  }
  assert.deepEqual(ArenaRoster.shown(false).map(({ id }) => id), ['matt', 'frank']);
  assert.deepEqual(ArenaRoster.shown(true), []);
});

test('a player above the boss fights at its level, one below does not', () => {
  const gap = (level, levelMatch) => DamageSystem.levelGap({ level, levelMatch }, { level: 75 });
  assert.equal(gap(100, 75), 0);
  assert.equal(gap(70, 75), -5);
  assert.equal(gap(100, null), 25);
  assert.equal(DamageSystem.levelGap({ level: 75 }, { level: 100, levelMatch: 75 }), 0);
});
```

Also: with `levelMatch = 75`, a level 100 Summoner's beast deals the same damage to the boss as the beast of the same Summoner with level 75, and a created Matt has `maxHp` worth 200 normal hits of a level 75 player (±2%).

- [ ] **Step 2: Run** `node --test tests/arena.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** `calculate` uses `levelGap`, where a beast uses the `levelMatch` of its owner. Without `levelMatch` nothing changes. Stand-ins: Matt level 75, 200 hits, `{ method: 'bar', time: 12 }`; Frank level 75, 200 hits, `{ method: 'moments', time: 6, at: [0.75, 0.5, 0.25] }`. Both use rank B rules, so they have a second phase.
- [ ] **Step 4: Run** `node --test tests/arena.test.mjs tests/systems.test.mjs tests/summoner.test.mjs`. Expected: PASS.

### Task 6: The fight, and nothing lost

**Files:**
- Create: `states/ArenaState.js`, `systems/ArenaVisit.js`, `world/ArenaMap.js`
- Modify: `Game.js` (register `Arena`), `states/CombatState.js` (new hook `recordFall()`), `systems/TotemGuard.js`, `systems/TitleEffect.js`, `states/MapState.js` (`enterArena`)
- Test: `tests/arena.test.mjs`

**Interfaces:**
- Consumes: `ArenaRoster.create`, `player.levelMatch` (Task 5), `run.arena` (Task 3)
- Produces: `new ArenaVisit(player, clock, edge)` with `prepare(clock, entry)`, `leave(clock)`, `data` (the result of `SnapshotSystem.capturePlayer` at `edge`)
- Produces: `ArenaState.enter({ player, entry, snapshot })`, `.fight({ intro })`, `.again()`, `.leave()`, `.result: null | { won, time, newStars, bestTime }`, `.time` (seconds on the game clock since the intro ended)
- Produces: `MapState.enterArena(entry)`; `player.totem.off`, `player.title.off` (booleans)

**Rules**
- `prepare`: full HP, 2 dashes, heavy, E and heal ready, ultimate empty, poison gone, open combos closed, `levelMatch = entry.level`, `totem.off` and `title.off` true. `title.off` stops counting and rescues; worn bonuses keep working.
- `leave`: `resetMotion`, `SnapshotSystem.restorePlayer` from `data`, `levelMatch = null`, both flags false.
- `snapshot()` always returns the map snapshot taken before entering, with the player at `edge`. `SnapshotSystem.isValid` needs no new area.
- `CombatState.startDying` calls `this.recordFall()`, which calls `game.recordDeath()`. `ArenaState` does nothing there and shows the result in `onPlayerDefeated`.
- `itemPlace` is `'none'`. `rewardKill` and `showsGuide` are off, `onEnemyDefeated` counts nothing.
- The map is a round floor, radius 640, without walls or obstacles inside.

- [ ] **Step 1: Write the failing tests.** Helper: `arenaFight({ classId, id = 'matt', hp = 0.4 })` puts the player at the pool with 40% HP, 1 dash and 0.5 ultimate charge, enters and skips the intro.

```js
test('every fight starts the same', () => {
  const { player, game } = arenaFight();
  assert.equal(player.hp, player.maxHp);
  assert.equal(player.dashCharges, 2);
  assert.equal(player.ultimate?.charge ?? 0, 0);
  assert.equal(player.pathSkill?.isReady(game.clock) ?? true, true);
});

test('a fall costs nothing', () => {
  const { game, state, player } = arenaFight();
  const { level } = player;
  const items = JSON.stringify(player.inventory);
  player.hp = 0;
  fallOver(state);
  assert.equal(state.result.won, false);
  assert.equal(game.run.player, player);
  state.leave();
  assert.equal(game.currentStateName, 'Map');
  assert.ok(Math.abs(player.hp - player.maxHp * 0.4) < 1);
  assert.deepEqual([player.level, JSON.stringify(player.inventory), player.levelMatch], [level, items, null]);
  assert.ok(game.currentState.moonglass.near);
});
```

Further tests, each with the assertion named:
- `totems and rescues stay untouched`: with a totem and Last One Standing worn, a deadly hit gives `result.won === false` and the totem count is unchanged.
- `nothing can be farmed`: after a win, exp, inventory, crystal progress, bond points, title counts and quest progress equal their values before.
- `closing the game` during the fight, the fall and the result: `game.saveRun()`, then `continueRun(1)` gives state `Map`, HP 40%, player at `edge`.
- `both fall at once`: boss HP 0 and player HP 0 in the same step gives one result with `won === true`, and one entry in the log.
- `Again twice` in one frame: one boss in `enemies`, `time` near 0, no intro.
- `leaving from the pause menu`: no result, nothing in the log, player restored.
- `the clock of the visit`: a map cooldown of 5s before a 60s fight is still 5s after it.

- [ ] **Step 2: Run.** Expected: FAIL, state `Arena` unknown.
- [ ] **Step 3: Implement** after `states/DungeonState.js` (camera, `DungeonBossIntro`, `BossPanel`, fade). Enter or a tap skips the intro.
- [ ] **Step 4: Run** `node --test tests/arena.test.mjs tests/dungeon.test.mjs tests/game.test.mjs tests/totem.test.mjs tests/titles.test.mjs`. Expected: PASS.

### Task 7: Boss list, result and leaving

**Files:**
- Create: `ui/arena/BossList.js`, `ui/arena/BossCard.js`, `ui/arena/ArenaResult.js`
- Modify: `states/MapState.js` (`openBossList`, `updatePaused`, `renderPaused`), `states/ArenaState.js`, `ui/PauseMenu.js`, `data/phoneSizes.js`, `data/arena.js`
- Test: `tests/arena.test.mjs`, `tests/touchScreens.test.mjs`, `tests/phoneSizes.test.mjs`

**Interfaces:**
- Consumes: `MapState.enterArena(entry)`, `ArenaState.again()`, `.leave()`, `.result` (Task 6), `CardPager`
- Produces: `new BossList(game)` with `open()`, `handleInput(input): { fight: Entry } | 'close' | null`, `render(ctx, mouse)`; `new ArenaResult()` with `handleInput(input): 'again' | 'other' | 'leave' | null`; `PauseMenu.leavable: boolean`, new action `'leave'`

**Card:** portrait, name, "Recommended: level 75", the stun hint, 3 stars with conditions, best time and best stun. Buttons: Fight and Close.
**Result:** time, stars earned now and before, Again, Other boss, Leave. Other boss returns to the pool with the list open.
**Pause menu in the arena:** a fifth button, "Leave the water", simple "Leave". The four buttons elsewhere stay where they are.

- [ ] **Step 1: Write the failing tests**
  - Keys: arrows turn the cards, Enter fights, Escape closes; on the result screen Enter means Again.
  - Touch: with only `touch` input, open the list, swipe to Frank, tap Fight, open the pause menu and leave. State goes `Map` → `Arena` → `Map`.
  - With 12 entries every card can be reached, and no card leaves the canvas.
  - With an empty list the text "The water shows nothing yet." shows and Close works.
  - Every button is at least as big as the finger size in `data/phoneSizes.js`, at both phone sizes.
- [ ] **Step 2: Run** the three files. Expected: FAIL.
- [ ] **Step 3: Implement.** Reuse the panel look of Class Select. Sounds: existing `uiOpen`, `uiClose` and card sounds.
- [ ] **Step 4: Run** the three files plus `node --test tests/layout.test.mjs tests/menus.test.mjs`. Expected: PASS.
- [ ] **Step 5: Look** at list, result (won, fallen) and pause menu on a computer and both phone sizes.

### Task 8: The other side of the water, and finishing part 1

**Files:**
- Create: `render/MirrorFloor.js`, `cinematics/ArenaSink.js`
- Modify: `states/ArenaState.js`, `states/MapState.js`, `data/arenaSounds.js`, `data/tutorial.js`, `data/glossary.js`, `tools/qa/plans.mjs`, `docs/GDD.md` (§10, §12, §13, §15, §16)
- Test: `tests/arena.test.mjs`, `tests/touchWords.test.mjs`

**Interfaces:**
- Produces: `MirrorFloor.render(ctx, { player, enemies, clock, floor, calm })`, `calm` from 0 to 1 (1 = bright and still, used in Task 12); `new ArenaSink(world, { down: boolean, onEnd })`, 1.6s

- [ ] **Step 1: Write the failing tests:** Fight plays the sink (the standing stone glows, the boss's shape appears, the player sinks) and then opens `Arena`; after a fall and Leave the player wakes at `edge`; Again never plays it; both work with Reduced Flashes on.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Dark mirror with the player, the boss and a huge moon below; rings under the feet. Sounds for sinking, waking and a quiet bed inside. Tip on the first visit and glossary entries "Moonglass" and "Stun".
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Bots.** Add an arena plan to `tools/qa/plans.mjs` that enters, fights, falls, leaves, uses Again and saves at random moments. Run the hunt with that plan, all six classes. Expected: 0 errors.
- [ ] **Step 6: Speed.** `node tools/qa/speed.mjs`: the frame time in the arena is not higher than in a dungeon boss room.
- [ ] **Step 7: Full check.** `node tools/check.mjs`. Expected: rules OK, all tests OK. Update the GDD.
- [ ] **Step 8: STOP.** Explain part 1 and say how to test it: go to 7800, 1100, watch the first sight, press F (the hand button on a phone), fight Matt and Frank, fall, use Again, leave. Wait for approval. Ask whether to commit.

---

# Part 2: The stun

### Task 9: Stun methods

**Files:**
- Create: `entities/arena/BarStun.js`, `entities/arena/MomentStun.js`, `tests/arenaStun.test.mjs`
- Modify: `entities/dungeon/BreakGauge.js`, `entities/dungeon/DungeonBoss.js` (`struck`), `systems/ArenaRoster.js`, `ui/BossPanel.js`

**Interfaces:**
- Produces: every method has the shape of `BreakGauge`: `value: 0..1`, `full: boolean`, `seen`, `add(kind, time)`, `watch(player, time)`, `reset()`, plus `watchBoss(boss)` and `marks: number[]`
- Produces: `new BreakGauge(gains = BOSS_BREAK.gains)`, `BarStun extends BreakGauge`, `new MomentStun({ at })`; `ArenaRoster.create` sets `boss.gauge`

**Trap:** `add` also sets `gainedAt`, which decides whether a dodge counts. A kind without a gain must return before that, and normal hits must not set it. Otherwise dungeon bosses change, and quick classes lose their dodge gains.

- [ ] **Step 1: Write the failing tests**

```js
test('normal hits fill the arena bar a little and never the dungeon bar', () => {
  const dungeon = new BreakGauge();
  dungeon.add('normal', 1);
  assert.deepEqual([dungeon.value, dungeon.gainedAt], [0, -Infinity]);
  const bar = new BarStun({ gains: { normal: 0.01 } });
  bar.add('normal', 1);
  bar.add('parry', 2);
  assert.ok(Math.abs(bar.value - 0.21) < 1e-9);
});

test('moments fire once each, even when one hit passes two', () => {
  const method = new MomentStun({ at: [0.75, 0.5, 0.25] });
  method.watchBoss({ hp: 80, maxHp: 100 });
  assert.equal(method.full, false);
  method.watchBoss({ hp: 40, maxHp: 100 });
  assert.equal(method.full, true);
  method.reset();
  method.watchBoss({ hp: 40, maxHp: 100 });
  assert.equal(method.full, false);
  method.watchBoss({ hp: 25, maxHp: 100 });
  assert.equal(method.full, true);
});
```

- [ ] **Step 2: Run** `node --test tests/arenaStun.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** `BarStun` adds its own gains to the shared ones. For moments, `value` is the way to the next mark, and `BossPanel` draws the marks on the HP bar.
- [ ] **Step 4: Run** with `tests/dungeon.test.mjs tests/bosses.test.mjs`. Expected: PASS.

### Task 10: A safe stun of any length

**Files:**
- Create: `entities/arena/ArenaStun.js`
- Modify: `entities/dungeon/DungeonBoss.js`, `systems/CombatSystem.js`, `systems/DamageSystem.js`, `entities/Player.js`, `data/arena.js`
- Test: `tests/arenaStun.test.mjs`

**Interfaces:**
- Consumes: methods (Task 9)
- Produces: `new ArenaStun(boss, { time })` with `begin(world)`, `update(dt, clock, world)`, `end(world)`, `note(amount)`, `active`, `left` (seconds), `share` (0..1), `trembling`, `hits`, `damage`; `boss.stun: ArenaStun | null`, null for every other boss
- Produces: `player.beyondHarm: boolean`; `DungeonBoss.collapse(world, seconds = this.stun?.time ?? BOSS_BREAK.collapse)`
- Produces: `ARENA_STUN = { freeze: 0.12, tremble: 2, grace: 1, wait: 1.5, push: 90, vulnerable: 0.3 }`

**Trap:** `player.sheltered` looks right but also switches off skills and the ultimate. Use the new `beyondHarm`: `CombatSystem.resolveHit` returns `ignored` before knockback and stun, and `DamageSystem.deal` returns 0.

**Rules:** `begin` removes all projectiles whose `owner` is not the player or a beast, removes all hazards, also those that have landed, frees a held player, clears poison and sets `beyondHarm`. The boss moves to open ground at least 200 px from the edge and ignores recoil. `end` clears `beyondHarm`, pushes the player back 90 px without damage, and the boss waits 1.5s. The second phase starts only after `end`. Both `leave()` and `again()` clear `beyondHarm`.

- [ ] **Step 1: Write the failing tests**

```js
test('nothing hurts or moves the player during a stun', () => {
  const { game, state, player, boss } = stunned({ id: 'matt' });
  const { hp, x, y } = player;
  for (const attackType of ['normal', 'red', 'gold', 'blue']) {
    const { outcome } = CombatSystem.resolveHit(boss, player, { attackType, clock: game.clock, world: state });
    assert.equal(outcome, 'ignored', attackType);
  }
  assert.equal(DamageSystem.deal(boss, player, { clock: game.clock, world: state }), 0);
  run(game, 11.9);
  assert.deepEqual([player.hp, player.x, player.y], [hp, x, y]);
  assert.equal(boss.collapsed, true);
  run(game, 0.2);
  assert.equal(boss.collapsed, false);
  assert.equal(player.beyondHarm, false);
});
```

Further tests, each with the assertion named:
- `skills work`: E and the ultimate can be used while `beyondHarm` is true.
- `begins at a bad moment`: with an enemy shot in the air, a landed hazard, poison and `player.captor` set, after `begin` there are no enemy projectiles and no hazards, `captor` is null, and HP does not change for 1s.
- `own shots stay`: a Ranged projectile and a beast are still there after `begin`.
- `ultimates stop the clock`: `stun.left` before and after an ultimate scene differs by less than 0.05s.
- `the second phase waits`: HP set to 40% during a stun leaves `boss.phase === 1` until the stun ends, then it becomes 2.
- `it may die in a stun`: gives a win and `beyondHarm` false.
- `after the end`: the boss starts no attack for 1.5s.
- `dungeon bosses`: Matt in a dungeon still collapses for 4s and the player can be hurt then.

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** with `tests/dungeon.test.mjs tests/bosses.test.mjs tests/ultimates.test.mjs tests/poison.test.mjs`. Expected: PASS.

### Task 11: Combos fit

**Files:**
- Modify: `entities/arena/ArenaStun.js`, `entities/Player.js`, `entities/KatanaPlayer.js`, `entities/ReaperPlayer.js`
- Test: `tests/arenaStun.test.mjs`

**Interfaces:**
- Produces: `player.greetStun(clock, world)` (E ready; the Ronin also calls `pathSkill.openUses(clock, world)`, the Reaper `chain.pay(clock)`); `player.midCombo(clock): boolean` (base: a skill is pending or `clock < nextAttackAt`; Ronin: also `pathSkill.chainOpen(clock)`; Reaper: also `chain.open`)

- [ ] **Step 1: Write the failing tests**
  - For all six classes with a full path, E is ready in the frame after `begin`, also when it was cooling down.
  - Ronin: `pathSkill.chainOpen(clock)` is true after `begin`. Reaper: `chain.paybackUntil > clock`.
  - With `midCombo` true at 0s left, the stun lasts until the combo ends, at most 1.0s more. With `midCombo` false it ends on time.
  - `The Long Way`, played by the helper in `tests/helpers/reaper.mjs`, lands every hit inside a stun of 9s plus grace, with the target never out of reach.
  - Holding the attack button without a combo never gives more than 1.0s.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** with `tests/ronin.test.mjs tests/flicker.test.mjs tests/reaper.test.mjs`. Expected: PASS.

### Task 12: Seeing and hearing it, and finishing part 2

**Files:**
- Create: `ui/arena/StunCounter.js`
- Modify: `entities/arena/ArenaStun.js`, `states/ArenaState.js`, `render/MirrorFloor.js`, `ui/BossPanel.js`, `data/arenaSounds.js`, `data/phoneSizes.js`, `docs/GDD.md`
- Test: `tests/arenaStun.test.mjs`, `tests/phoneSizes.test.mjs`

**Interfaces:**
- Consumes: `stun.hits`, `.damage`, `.share`, `.trembling`; `MirrorFloor` `calm`; `run.arena.noteStun`
- Produces: `StunCounter.render(ctx, { hits, damage, best, simple })`

- [ ] **Step 1: Write the failing tests:** three hits of 100 give `hits === 3` and `damage === 300`; hits outside a stun do not count; a better total is saved once at `end`, also when the boss dies in the stun; the time bar shows for Frank, who has no stun bar; `trembling` is true exactly when `left <= 2`; the counter covers neither the player, the boss panel nor a touch button at both phone sizes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Break: 0.12s freeze and a loud glass crack. During the stun the rings stop and the floor turns bright (`calm` to 1 in 0.4s). Last 2s: trembling and a rising tone. End: a soft wave with the push.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Measure** with bots, all six classes, Matt and Frank, 20 fights each. Goals: first stun within 25s, fight 90 to 120s, no win before the second stun, slowest class at most 1.5 times the fastest. Tune `hits` and `gains` in `data/arenaBosses/`. Report the table to the user, also where a goal is missed.
- [ ] **Step 6: Bug hunt** with the arena plan. Expected: 0 errors.
- [ ] **Step 7: Full check.** `node tools/check.mjs`. Look at screenshots of break, stun, last 2s and end. Update the GDD.
- [ ] **Step 8: STOP.** Say how to test: stun both bosses with several classes and play the longest combos. Ask how the stun feels. Wait for approval. Ask whether to commit.

---

# Part 3: Stars and records

### Task 13: Star conditions

**Files:**
- Create: `systems/ArenaStars.js`, `tests/arenaStars.test.mjs`
- Modify: `states/ArenaState.js`, `data/arenaBosses/matt.js`, `data/arenaBosses/frank.js`

**Interfaces:**
- Consumes: `run.arena.noteWin` (Task 3), `ArenaState.time` (Task 6), `stun.damage`, `stun.hits` (Tasks 10, 12)
- Produces: a star in an entry: `{ kind, need, text: { standard, simple } }`; `kind` is `'win'`, `'time'` (win within `need` s), `'defends'` (parry or evade `need` times), `'unhit'` (win without being hit by the move `need`) or `'stunHits'` (`need` hits in one stun)
- Produces: `new ArenaStars(entry, player)` with `update(state)`, `noteHit(moveId)`, `status(): ('open' | 'met' | 'failed')[]`, `result(won): boolean[3]`

- [ ] **Step 1: Write the failing tests**

```js
test('a fall gives no star', () => {
  const stars = new ArenaStars(withStars([{ kind: 'win' }, { kind: 'time', need: 100 }, { kind: 'defends', need: 1 }]), player({ defends: 5 }));
  stars.update({ time: 10 });
  assert.deepEqual(stars.result(false), [false, false, false]);
});

test('a time star fails exactly after its limit', () => {
  const stars = new ArenaStars(withStars([{ kind: 'win' }, { kind: 'time', need: 100 }, { kind: 'defends', need: 3 }]), player());
  stars.update({ time: 100 });
  assert.equal(stars.status()[1], 'open');
  stars.update({ time: 100.1 });
  assert.equal(stars.status()[1], 'failed');
});
```

Also: parries made before the fight do not count; `unhit` fails at the hit and not when the hit is dodged, blocked or ignored; time in ultimates and in the pause menu does not count; Again starts with fresh conditions; winning saves the stars before the result screen shows.

- [ ] **Step 2: Run** `node --test tests/arenaStars.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Test stars: Matt: win; within 120s; 8 parries or evades. Frank: win; never hit by his signature attack; 20 hits in one stun.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 14: Showing stars, and finishing

**Files:**
- Modify: `ui/arena/BossCard.js`, `ui/arena/ArenaResult.js`, `ui/PauseMenu.js`, `states/ArenaState.js`, `render/MoonglassRenderer.js`, `data/arenaSounds.js`, `docs/GDD.md`, `docs/specs/boss-arena.md`
- Test: `tests/arenaStars.test.mjs`, `tests/phoneSizes.test.mjs`

**Interfaces:**
- Consumes: `ArenaStars.status()`, `ArenaLog.record(id)`, `noteWin` result
- Produces: `ArenaState.onThreeStars(entry)`, called once per boss when all three are first owned; it sets `rewarded` and shows a notice. Rewards join with each boss

- [ ] **Step 1: Write the failing tests:** a condition that fails during a fight shows one small notice, once; the pause menu lists the three with their state; new stars light up one by one on the result screen and old ones are already lit; the standing stone shows the same stars after leaving; `onThreeStars` runs once, also after another three-star win and after saving and loading; every star text fits its card at both phone sizes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** One glass note per star, each higher than the last.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Full check.** `node tools/check.mjs`, the bug hunt (0 errors), and `node tools/qa/offline.mjs`. Look at screenshots. Update the GDD and mark parts 1 to 3 as built in the spec.
- [ ] **Step 6: STOP.** Say how to test: earn stars, reload the page, look at the stones. Wait for approval. Ask whether to commit. Next comes the plan for Master Pash.

# Kiyo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Kiyo, the hidden python boss of Lake Stillwater, from the first shadow in the water to the ending and the title.

**Architecture:** `KiyoSystem`, owned by `MapState` on Apex only, runs the lake: glimpses, first sight, waking, territory and rest. The head, `Kiyo`, extends `DungeonBoss`; the body is a trail of circles behind it, hit through one stand-in enemy, `KiyoBody`. Both cutscenes are `StoryScene`s; the ending draws a full-screen shader like Agony Divine, with a canvas version as backup.

**Tech Stack:** Vanilla JavaScript ES modules, Canvas 2D, WebGL 2 through `cinematics/worldEnd/solid/gl/`, Node's test runner.

**Spec:** [kiyo.md](kiyo.md). Read both.

## Global Constraints

- CLAUDE.md applies: one class per file, no comments, canvas shapes only, no image files, every number in `data/`.
- All damage goes through `DamageSystem`; saving through `SaveSystem`; gameplay timers use the game clock, looks use real time.
- Every text has a standard and a simple version and, if it names a key, touch words.
- Everything works by touch and reads at phone size (GDD §16).
- No drum-like sounds except the heartbeat. Sounds are built in the same task as what they belong to.
- Kiyo: level 85, shore reach 150 px, waking after 2s, rest 3 minutes (180s), poison 3 doses, exp 1.1 Legends.
- **Parts:** stop after each part, explain it briefly, say how to test it (also on a phone), and wait for approval.
- **Commits:** none until the user asks. There is one natural commit per part.
- **Checks while working:** run the test files a task touches, side by side: `node --test --test-concurrency=4 tests/a.test.mjs tests/b.test.mjs`. At the end of every task run `node tools/check.mjs` once, in the background (over 2 minutes; it already runs tests in parallel). Expected: `Tests: N OK`, no problems. Baseline: 1040.
- **Tests written here as a name with `{}` or a comment:** the name and comment are the assertion. Write it out in full before the code, with the spec's values; an empty test counts as missing.
- Every task that adds a game file lists it in GDD §13 in the same task, or the check fails.
- `docs/GDD.md` had an uncommitted change before this work (one line about tools/reaper removed). Keep it.

## Review Focus

1. The player dies, travels, or enters a gate while held by Coil: they must never stay stuck. Test in Task 9.
2. Kiyo reaches 0 HP during the player's ultimate or slow motion: the ending waits for that scene and plays once. Test in Task 12.
3. The player opens the book or pauses with 1.9s in the water: time stands still. Test in Task 3.
4. A save made in the lake while Kiyo sleeps, or with damaged Kiyo data, loads and doesn't start a fight at once. Test in Tasks 1 and 3.
5. Other enemies follow the player to the lake: they never block the first sight forever, and Kiyo never hits them. Tests in Tasks 2 and 6.

## Files

| File | Responsibility |
|---|---|
| `data/kiyo/lake.js` | `KIYO_LAKE`: waking, territory, glimpses, first sight |
| `data/kiyo/body.js` | `KIYO_BODY`: length, thickness, colors, hit rule |
| `data/kiyo/fight.js` | `KIYO`: title, brain, moves, combos, phase 2, hold; `POISON` |
| `data/kiyo/sounds.js`, `recordings.js` | `KIYO_SOUNDS`, `KIYO_LOOPS`, `KIYO_VOICES`, `KIYO_RECORDINGS` |
| `data/kiyo/deep.js` | `DEEP`: times, camera, look and quality levels of the ending |
| `world/KiyoLog.js` | What a run remembers |
| `systems/KiyoSystem.js` | The lake's rules, owner of head and body |
| `entities/Poison.js` | Doses on the player |
| `entities/kiyo/Kiyo.js` | The head and its attacks |
| `entities/kiyo/KiyoTrail.js` | The path the body follows |
| `entities/kiyo/KiyoBody.js` | Takes hits for the body |
| `entities/kiyo/CoilHold.js` | Holding, squeezing, dragging, letting go |
| `render/kiyo/KiyoArt.js` | Head, coils, tail above water |
| `render/kiyo/KiyoShadow.js` | Everything below the surface |
| `render/kiyo/KiyoSigns.js` | First signs of the attacks |
| `effects/PoisonBubbles.js` | Bubbles on the poisoned player |
| `cinematics/kiyo/FirstSight.js` | First cutscene |
| `cinematics/kiyo/DeepScene.js`, `DeepSet.js`, `DeepPicture.js`, `DeepFlat.js`, `shaders/deep.js` | The ending: timeline, 3D loading, 3D, 2D |
| `tests/helpers/kiyo.mjs` | `lakeVisit`, `stepIn`, `wake` |
| `tests/kiyoLake.test.mjs`, `kiyoBody.test.mjs`, `kiyoFight.test.mjs`, `kiyoEnding.test.mjs`, `poison.test.mjs` | Tests |
| `tools/sounds/cut.mjs` | Turns downloaded recordings into mono WAV clips |

---

# Part 1: Something in the lake

### Task 1: What a run remembers

**Files:** Create `world/KiyoLog.js`, `data/kiyo/lake.js`, `tests/helpers/kiyo.mjs`, `tests/kiyoLake.test.mjs`. Modify `world/Run.js`, `systems/SaveSystem.js` (wherever `story` is written), `data/areas.js` (`lair: 'kiyo'` on the lake with seed 41), `systems/WaterSystem.js` (`createLakes` keeps `lair`).

**Interfaces — produces:**
- `run.kiyo: KiyoLog` with `seen: boolean`, `beaten: boolean`, `rest: number` (seconds left), `serialize()`
- `KIYO_LAKE.wake = { hush: 0, circle: 1, attack: 2 }`, `KIYO_LAKE.rest = 180`, `KIYO_LAKE.shore = 150`, `KIYO_LAKE.away = 1.5`
- the lake: `state.water.ponds.find(({ lair }) => lair === 'kiyo')`
- test helper `lakeVisit({ classId = 'melee', path = [], level = 85, seen = true }) -> { game, state, player, lake }`: Apex map, no other enemies, camps opened, player 300 px outside the west shore

- [ ] **Step 1: Write the failing tests**

```js
test('older and damaged saves start without Kiyo news', () => {
  for (const data of [undefined, null, {}, { seen: 'yes', beaten: 1, rest: 'soon' }, { rest: -4 }, { rest: Infinity }]) {
    assert.deepEqual(new KiyoLog(data).serialize(), { seen: false, beaten: false, rest: 0 });
  }
  assert.equal(new KiyoLog({ rest: 9999 }).rest, 180);
});
test('a save keeps what the run knows about Kiyo', () => {
  const log = { seen: true, beaten: true, rest: 42 };
  assert.deepEqual(new KiyoLog(new KiyoLog(log).serialize()).serialize(), log);
});
test('only Lake Stillwater is a lair', () => {
  const { state } = lakeVisit();
  assert.deepEqual(state.water.ponds.filter(({ lair }) => lair).map(({ x, y }) => [x, y]), [[2600, 3080]]);
});
```

- [ ] **Step 2:** Run `node --test tests/kiyoLake.test.mjs`. Expected: FAIL, `KiyoLog` not found.
- [ ] **Step 3:** Implement. Follow `StoryLog` for reading data safely; also save and load a run through `SaveSystem` in the second test.
- [ ] **Step 4:** Run `kiyoLake`, `saves`, `water` and `landscape` tests. Expected: PASS.

### Task 2: Shadows and glimpses

**Files:** Create `systems/KiyoSystem.js`, `entities/kiyo/KiyoTrail.js`, `data/kiyo/body.js`, `render/kiyo/KiyoShadow.js`, `render/kiyo/KiyoArt.js`, `data/kiyo/sounds.js`, `data/kiyo/recordings.js`. Modify `states/MapState.js` (create in `loadArea` when a lair exists, `enter`, `updateArea`, `updateRealtime`, `renderArea`), `systems/WildlifeSystem.js` (`updateFish`), `data/sounds.js`, `data/recordings.js`, `data/clips.js`.

**Interfaces — produces:**
- `state.lair: KiyoSystem | null` with `lake`, `log`, `reset(world)`, `update(dt, world)` on the game clock, `updateRealtime(realDt, world)`, `render(ctx, view, time)`, `stillUntil` (real time until which fish stay down), `inView(view) -> boolean` (a point at least 120 px inside the water is on screen)
- `KIYO_BODY = { length: 1100, spots: 22, radius: [14, 46, 10], ... }`: radius at neck, middle, tail tip
- `new KiyoTrail(point, angle)`, `follow(point)`, `spots -> [{ x, y, radius, angle }]` head to tail, `lay(points)`
- `KIYO_LAKE.glimpses = { every: [6, 14], kinds: ['coil', 'tail', 'shadow', 'bubbles'], quietFish: 5 }`

- [ ] **Step 1: Write the failing tests**

```js
test('glimpses start after the first sight, only near the lake, and hush the fish', () => {
  const { game, state } = lakeVisit({ seen: false });
  watch(game, 30);
  assert.equal(state.lair.glimpsesShown, 0);
  state.lair.log.seen = true;
  watch(game, 30);
  assert.ok(state.lair.glimpsesShown >= 2 && state.lair.glimpsesShown <= 5);
});
test('a glimpse never shows the whole body', () => {
  for (const kind of KIYO_LAKE.glimpses.kinds) assert.ok(KiyoSystem.shownShare(kind) <= 0.35, kind);
});
test('the body follows the head without tearing', () => {
  const trail = new KiyoTrail({ x: 0, y: 0 }, 0);
  for (let i = 0; i < 400; i++) trail.follow({ x: Math.cos(i / 30) * 250, y: Math.sin(i / 30) * 250 });
  const gap = KIYO_BODY.length / (KIYO_BODY.spots - 1);
  trail.spots.slice(1).forEach((spot, index) => assert.ok(Math.hypot(spot.x - trail.spots[index].x, spot.y - trail.spots[index].y) <= gap + 1));
});
test('Casual and Challenger have no lair', () => { /* change to difficulties 1 and 2: state.lair === null */ });
```

`watch(game, seconds)` in the helper advances real time through the state's `updateRealtime(1 / 60)`. The last test's body: enter the map at each difficulty and assert `state.lair === null`.

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The trail stores the head's points by distance travelled and samples them at even gaps. Shadows are drawn clipped to the lake's outline (`lake.trace`), before `water.render`'s marks. At lower `Smoothness.look`, bubbles and sheen go first.
- [ ] **Step 4: Recordings.** Create `tools/sounds/cut.mjs <page-file> <from> <length> <out.wav>`: no ffmpeg on this computer, so decode in headless Chrome through `tools/qa/browser.mjs` and write 16-bit mono WAV. Download into a fresh folder in the scratchpad, never into the project. Clips go in `assets/audio/kiyo/` with a `CREDITS.md`: DCSFX (CC0), Sclolex (CC0), Garuda1982 (CC BY 4.0, with license link and "cut, slowed and filtered"). If Freesound needs an account for the full files, stop and ask the user to download the three pages.
- [ ] **Step 5: Sounds.** `kiyoDeep` (bed near the lake once seen), `kiyoRoll`, `kiyoSlide`, `kiyoBubbles` for the glimpses, each a synthesized part plus a clip.
- [ ] **Step 6:** Run `kiyoLake`, `recordings`, `audio`, `areas` and `smoothness` tests. Expected: PASS. Take screenshots of each glimpse kind and look at them.

### Task 3: Waking

**Files:** Modify `systems/KiyoSystem.js`, `data/kiyo/sounds.js`; test in `tests/kiyoLake.test.mjs`.

**Interfaces — produces:** `lair.soaked: number` (seconds in the lake), `lair.stage: 'calm' | 'hush' | 'circle' | 'awake'`, `lair.hush: number` 0–1 for the water sounds, `lair.wake(world)`, `lair.calm(world)`, `lair.nearestShore(point) -> { x, y }` (dry, clear of obstacles). Until Task 6, `wake` only sets the stage, behind `KIYO_LAKE.fights = false`, so part 1 can be played alone: at 2s the shadow sinks away.

- [ ] **Step 1: Write the failing tests**

```js
test('two seconds in the lake wake Kiyo and 1.9 do not', () => {
  const visit = lakeVisit();
  stepIn(visit, 1.9);
  assert.equal(visit.state.lair.stage, 'circle');
  run(visit.game, 0.15);
  assert.equal(visit.state.lair.stage, 'awake');
});
test('leaving starts the count again, and rivers do not count', () => {
  const visit = lakeVisit();
  stepIn(visit, 1.5); stepOut(visit, 0.1); stepIn(visit, 1.5);
  assert.notEqual(visit.state.lair.stage, 'awake');
  Object.assign(visit.player, { x: 2300, y: 1820 });
  run(visit.game, 4);
  assert.equal(visit.state.lair.soaked, 0);
});
test('time in the water stands still while the game is paused', () => { /* 1.9s, state.paused = true, run 5s, stage still 'circle' */ });
test('while Kiyo rests nothing wakes, and rest counts play time', () => {
  const visit = lakeVisit();
  visit.state.lair.log.rest = 10;
  stepIn(visit, 5);
  assert.equal(visit.state.lair.stage, 'calm');
  assert.ok(Math.abs(visit.state.lair.log.rest - 5) < 0.05);
});
test('a save made in the lake does not start a fight on loading', () => { /* save at 1.9s, load: soaked === 0, stage 'calm' */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement in `KiyoSystem.update`, which `updateArea` calls, so pauses, scenes and dying already stop it. Use `lake.contains(player)`. Sitting at a fire (`campfire.sitting` or a story fire) resets the count. Rest counts down here too.
- [ ] **Step 4: Sounds.** Water sounds fade with `hush`; `kiyoCircle` at 1s.
- [ ] **Step 5:** Run `kiyoLake`, `water` and `senses` tests. Expected: PASS.

### Task 4: First sight

**Files:** Create `cinematics/kiyo/FirstSight.js`. Modify `states/MapState.js` (`updateStory`), `data/kiyo/lake.js`, `data/kiyo/sounds.js`, `tools/scenes/phone.mjs`; create `tools/scenes/kiyo.mjs`.

**Interfaces — consumes:** `lair.inView`, `KiyoTrail.lay`, `KiyoShadow`, `KiyoArt`. **Produces:** `new FirstSight(world, lair)` extends `StoryScene`, duration 7. Times in `KIYO_LAKE.sight = { duration: 7, coil: 2, shadow: 4, eyes: 6, back: 6.4 }`.

- [ ] **Step 1: Write the failing tests**

```js
test('the first sight plays once per world, also on older Apex saves', () => {
  const visit = lakeVisit({ seen: false });
  standAtShore(visit);
  run(visit.game, 0.1);
  assert.ok(visit.state.storyScene instanceof FirstSight);
  visit.state.storyScene.skip();
  watch(visit.game, 6.8);
  assert.ok(visit.state.storyScene);
  assert.equal(visit.game.run.kiyo.seen, false);
  watch(visit.game, 0.4);
  assert.equal(visit.state.storyScene, null);
  assert.equal(visit.game.run.kiyo.seen, true);
  run(visit.game, 2);
  assert.equal(visit.state.storyScene, null);
});
test('it waits for a fight to end, and calm enemies do not hold it back', () => { /* chasing elite: no scene; set state 'idle': scene */ });
test('nothing in the world moves or hurts while it plays', () => { /* player hp, enemy positions and game clock timers unchanged */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Override `skip()` to do nothing and `renderScreen` to draw the bars without the skip hint. Zoom so the lake's full height fits: `min(1, 720 / (2 × lake.maxRadius + 80))`. `hushed` is true. `finish()` sets `seen` and saves.
- [ ] **Step 4: Sounds**, following "Big-moment sound": the drain, the coil (water pouring off scales, 2s long), the low hum under the shadow, silence, one soft tone as the eyes open.
- [ ] **Step 5:** Run `kiyoLake`, `story`, `touch` and `companion` tests. Expected: PASS. Screenshots at 1s, 3s, 5s and 6.2s, on desktop and `--phone=1560x720x90`.
- [ ] **Step 6: Close part 1.** Update GDD §10, §12, §12.1, §13 and §15. Full check. Hand over with how to test: a new Apex world, an old Apex save, and a phone. **Wait for approval.**

---

# Part 2: The fight begins

### Task 5: Poison

**Files:** Create `entities/Poison.js`, `effects/PoisonBubbles.js`, `tests/poison.test.mjs`, `data/kiyo/fight.js`. Modify `systems/DamageSystem.js`, `systems/StatusSystem.js`, `data/statusEffects.js`, `states/CombatState.js` (`update`, health bar tint), `data/glossary.js`.

**Interfaces — produces:**
- `POISON = { most: 3, lasts: 6, share: 0.007, every: 0.5 }`
- `player.poison: Poison` with `doses`, `left`, `add(clock)`, `update(dt, player, world)`, `clear()`
- `DamageSystem.drain(target, amount, { leaves = 1 }) -> number`: lowers HP directly; no defense, shields, rescues, combat note, hurt reaction or heal cancel

- [ ] **Step 1: Write the failing tests**

```js
test('three doses at most, each new one starting the 6 seconds again', () => {
  const { poison } = poisoned(5);
  assert.equal(poison.doses, 3);
  assert.equal(poison.left, 6);
});
test('three doses drain 12.6% of max HP over 6 seconds', () => { /* from full HP: lost / maxHp within 0.001 of 0.126, then doses === 0 */ });
test('poison leaves 1 HP and never spends a Totem or Untouchable', () => { /* hp 2, 3 doses, 6s: hp === 1, totem count same, title.ready unchanged */ });
test('heal keeps working through poison', () => { /* start heal, 3 doses: healSkill.isActive stays true, hp ends above start */ });
test('dying, changing area and a new game clear it', () => { /* doses === 0 after each */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Status id `poison`, kind `debuff`, count shown on the icon; texts standard and simple. HP already at 1 or less stays unchanged.
- [ ] **Step 4:** Run `poison`, `status`, `totem`, `titles` and `reaper` tests. Expected: PASS. Look at the icon and bar at phone size.

### Task 6: The head, the territory, the rest

**Files:** Create `entities/kiyo/Kiyo.js`, `tests/kiyoFight.test.mjs`. Modify `data/enemies.js` (`kiyo` tier and stat target), `data/config.js` (Apex `enemyStatScale.kiyo = { hp: 1, damage: 0.6 }`), `systems/KiyoSystem.js`, `systems/WaterSystem.js`, `systems/TitleEffect.js` (`isBoss` includes `kiyo`), `systems/SpawnSystem.js` (`respawnPosition`), `states/MapState.js` (`boss`, snapshot, panel, `onEnemyDefeated` untouched).

**Interfaces — produces:**
- tier `kiyo`: name `Kiyo`, radius 40, level 85, `{ playerHitsToKill: 75, enemyHitsToKill: 6, defenseMultiplier: 1 }`
- `new Kiyo(stats, lair)` extends `DungeonBoss`; `kit` returns `KIYO`, `voices` returns `KIYO_VOICES`, `swims = true`, `leastHp = 1`, `diving: boolean` (intangible and invincible), `surgeKind: 'tighten' | 'breath'`
- `lair.head: Kiyo | null`, `lair.reaches(point) -> boolean` (in the lake or within 150 px of it), `lair.clamp(point) -> point`
- `state.boss` on the map: `lair.head` while awake, otherwise `null`. This gives Totems their once-per-boss rule and `PlayView` its boss framing.

- [ ] **Step 1: Write the failing tests**

```js
test('Kiyo is level 85 whatever the player is', () => { /* player level 50 and 100: head.level === 85 */ });
test('more than 150 px from the water for 1.5s puts Kiyo to sleep with full HP and no rest', () => {
  const visit = wake(lakeVisit());
  visit.state.lair.head.hp /= 2;
  placeFromShore(visit, 160); run(visit.game, 1.4);
  assert.ok(visit.state.boss);
  run(visit.game, 0.2);
  assert.equal(visit.state.boss, null);
  assert.equal(visit.game.run.kiyo.rest, 0);
  stepIn(visit, 2.1);
  assert.equal(visit.state.boss.hp, visit.state.boss.maxHp);
});
test('the head never goes more than 150 px onto land', () => { /* 60s with the player circling at 140 px, every frame lake.contains(head, 151) */ });
test('Kiyo never touches anyone else', () => { /* elites and a Legend in the lake, 60s, their hp unchanged by Kiyo; no attack ever lands at FIRE_SPOTS.qyrie */ });
test('nothing respawns within 900 px of the lake during the fight', () => { /* respawnPosition returns null there */ });
test('a save during the fight loads on dry ground with Kiyo asleep', () => { /* snapshot has no kiyo enemy; after load state.boss === null, !lake.contains(player), poison.doses === 0 */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `WaterSystem.speedMultiplier`, `dashMultiplier` and `lungeMultiplier` return 1 for `entity.swims`. Exclude Kiyo from `snapshotWorld`, spawner counts and `separateEnemies` pushes. In a fight, `snapshot()` uses `lair.nearestShore(player)`. Replace `KIYO_LAKE.fights`. Show the existing `BossPanel` with KIYO's name and title "The Thing in the Lake"; the minimap and quest panel stay.
- [ ] **Step 4:** Run `kiyoFight`, `kiyoLake`, `bosses`, `playView`, `saves`, `totem` and `water` tests. Expected: PASS.

### Task 7: The body and its hit rule

**Files:** Create `entities/kiyo/KiyoBody.js`, `tests/kiyoBody.test.mjs`. Modify `systems/CombatSystem.js`, `systems/DamageSystem.js`, `systems/ElementSystem.js`, `systems/WoundSystem.js`, `systems/KiyoSystem.js`, `render/kiyo/KiyoArt.js`, `docs/CLASS_BLUEPRINT.md`.

**Interfaces — produces:**
- `new KiyoBody(head, trail)` extends `Enemy`: `isBody = true`, `intangible = true` (no lock, no pushing), `parts -> circles above water`, `vulnerableBonus = -0.5`, `struckAt`, no brain, never drawn as a shape
- `CombatSystem.circlesOverlap(a, b)`, `circleInLane`, `circleInArc`: when the target has `parts`, true if any part is hit
- `KIYO_BODY.oneHit = 0.2`: seconds that count as the same swing

**Rule:** a body hit waits 0.2s. If the head is hit by the same attack type in that time, before or after, the body hit is dropped. Otherwise it is dealt to the head once, with one damage number at the struck coil.

- [ ] **Step 1: Write the failing tests**

```js
for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana', 'scythe']) {
  test(`${classId}: a hit on the body deals half, once`, () => {
    const alone = damageOf(classId, { head: true, body: false });
    assert.ok(Math.abs(damageOf(classId, { head: false, body: true }) / alone - 0.5) < 0.02);
    assert.ok(Math.abs(damageOf(classId, { head: true, body: true }) / alone - 1) < 0.02);
  });
}
test('every ultimate and class skill counts the body once', () => { /* each FINALS entry over ten coils: damage <= one head hit per landing */ });
test('auto-aim, brackets and beasts pick the head, never a coil', () => { /* lock.target === head with coils nearer */ });
test('body hits fill no break bar, put out no blue mark and carry no element or wound', () => {});
test('sunk coils and a diving head cannot be hit', () => { /* parts empty of sunk coils; diving: damage 0 */ });
```

`damageOf` fires one normal attack with a fixed seed, places head and coils in or out of reach, and returns the head's lost HP. The two empty bodies assert exactly what their names say, on `gauge.value`, `surge` marks, `body.element` and `body.wound`.

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The body has the head's level and defense, so damage is equal before halving. `takeDamage` on the body stores the amount; the flush uses `DamageSystem.deal(attacker, head, { flat, world: null })` and spawns the number itself. `DamageSystem.deal` shows no number for `isBody`. `ElementSystem` and `WoundSystem.open` ignore `isBody`.
- [ ] **Step 4:** Draw the body: scales as rows of arcs from a seeded random, cold sheen along the back, water ring where it enters the surface. Take screenshots swimming, coiled and half sunk.
- [ ] **Step 5:** Run `kiyoBody` beside `ultimates`, `mage`, `ronin`, `reaper`, `summoner`, `targetLock` and `shooterAim` tests. Expected: PASS. Add one line to the class blueprint: new attacks must test hits through `CombatSystem`, so Kiyo's body works.

### Task 8: Red and normal attacks

**Files:** Modify `data/kiyo/fight.js`, `entities/kiyo/Kiyo.js`, `data/kiyo/sounds.js`; create `render/kiyo/KiyoSigns.js`; test in `tests/kiyoFight.test.mjs`.

**Interfaces — produces:** `KIYO.moves` with the shape of `DUNGEON_BOSSES.*.moves`:

| Move | Style | Type | Windup | Reach and size |
|---|---|---|---|---|
| `strike` | lunge | red | 0.95 | reach 520, distance 560, travel 0.26 |
| `falseStrike` | lunge | red | 0.95 + hold 0.4 | same, phase 2 |
| `below` | script `dive`, then `erupt` | red | 0.85 for `erupt` | follows at 330 px/s for 2.2s at most, radius 120 |
| `tailSweep` | cast | red | 1.05 | 180° from the lake's middle, radius to the shore + 60 |
| `flick` | slash | normal | 0.55 | radius 190, 120° |
| `snap` | slash | normal | 0.5 | radius 130, 90° |

`KIYO.brain = { reactionDelay: 0.16, turnRate: 220, aimLead: 0.5 }`; openings 1.4s; combos of 1 to 3 moves.

- [ ] **Step 1: Write the failing tests**

```js
test('about one attack in seven is normal in both phases', () => {
  for (const phase of [1, 2]) {
    const share = normalShare(KIYO.combos.filter(({ phase: from = 1 }) => from <= phase));
    assert.ok(share >= 0.1 && share <= 0.17, `${phase}: ${share}`);
  }
});
test('red hits add one dose, dodged ones none, normal ones none', () => {});
test('False Strike waits for phase 2', () => { /* no phase 1 combo or signature names it */ });
test('From Below follows onto the shore strip and never farther', () => { /* erupt position always lair.reaches */ });
test('every move has its own first sign and two sounds', () => { /* KIYO_VOICES.moves keys === moves; KiyoSigns has a drawer for each; no two moves share a first sound */ });
```

`normalShare` weighs each combo by `weight` and counts moves of type `normal`. The empty test runs each move against a standing and a perfectly dodging player and asserts `poison.doses`.

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, using `Frank.updateDive` as the model for `below`. Poison is added in `landHit` when `attackType` is not `normal`. Lunge ends and eruptions go through `lair.clamp`. After a combo the head rests low, within 120 px of the player's side of the shore.
- [ ] **Step 4: Signs and sounds.** Red cue rings and previews stay the standard ones; the body's pose comes on top. Sounds as in spec §8, with moving water (`kiyoSwim`) as the bed, louder with speed.
- [ ] **Step 5:** Run `kiyoFight`, `recordings`, `bosses`. Expected: PASS. Screenshots of each sign.
- [ ] **Step 6: Close part 2.** GDD §7.2, §9, §10, §12.1, §13, §15 and §16; phone screenshots of the fight; full check. The user listens to the sounds. **Wait for approval.** Until part 4, reaching 1 HP sends Kiyo to sleep without a reward.

---

# Part 3: Coils and venom

### Task 9: Coil, Double Coil, Drag Under

**Files:** Create `entities/kiyo/CoilHold.js`. Modify `data/kiyo/fight.js`, `entities/kiyo/Kiyo.js`, `render/kiyo/KiyoSigns.js`, `data/kiyo/sounds.js`; test in `tests/kiyoFight.test.mjs`.

**Interfaces — produces:**
- moves `coil` (cast, gold, windup 1.1, ring radius 150 closing to 34), `coilSecond` (0.6 after the first, never picked alone), `dragUnder` (cast, gold, windup 1.05, radius 130 around the tail tip)
- `KIYO.hold = { first: 0.4, squeezes: 3, share: 0.2, safe: 0.5 }`: 0.4 + 3 × 0.2 = one gold hit
- `new CoilHold(kiyo, player, { dragTo = null })`, `update(dt, clock, world)`, `release(clock)`, `finished`; sets `player.captor` like Zen's Grasp

- [ ] **Step 1: Write the failing tests**

```js
test('Coil holds for the gold stun, deals one gold hit in all and one dose', () => {});
test('Drag Under ends in the middle of the lake', () => { /* distance from lake center < 60 at release */ });
test('after a hold nothing hurts for 0.5s', () => {});
test('a parry, evade, blink and hook each answer Coil, and Double Coil asks twice, 0.6s apart', () => { /* all six classes */ });
test('being caught by the first ring cancels the second', () => {});
test('death, travel, a gate, a break and sleep all let the player go', () => { /* player.captor === null after each, movement works */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The first part goes through `CombatSystem.resolveHit` with the gold effects minus `knockback`; the squeezes through `DamageSystem.deal`, timed to the heartbeat. In phase 2, `coil` becomes Double Coil half of the time: a parried first ring calls `perform('coilSecond')`.
- [ ] **Step 4:** Signs, sounds (wet rope, heartbeat, a deep gulp for the drag), phone framing that shows the ring. Run `kiyoFight`, `zenSkills`, `minors`. Expected: PASS.

### Task 10: The Lake Tightens, Venom Breath

**Files:** Modify `data/kiyo/fight.js`, `entities/kiyo/Kiyo.js`, `render/kiyo/KiyoSigns.js`, `data/kiyo/sounds.js`; test in `tests/kiyoFight.test.mjs`.

**Interfaces — consumes:** the `surge` move and its shared rules (1.75s, first after 12s, then 15s). **Produces:** `releaseSurge` override that hits only when `lair.reaches(player)`; `surgeKind` is `tighten` in phase 1 and alternates in phase 2.

- [ ] **Step 1: Write the failing tests**

```js
test('a blue attack hits in the lake and on 150 px of shore, and not beyond', () => {});
test('a melee player standing anywhere Kiyo reaches can hit the head during both', () => { /* 24 spots around: gap to head <= player.reach after 0.6s of walking */ });
test('two normal hits or one heavy on the head break it, hits on the body do not', () => {});
test('an unbroken one adds a dose and takes all dashes', () => {});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The head comes to the player's side before the hexagon starts; the body rings the shore for `tighten`, the neck rises for `breath`.
- [ ] **Step 4:** Signs, sounds, green water and mist (reduced on weak devices; the hexagon never). Run `kiyoFight`, `smoothness`. Expected: PASS.

### Task 11: Break and second phase

**Files:** Modify `entities/kiyo/Kiyo.js`, `data/kiyo/fight.js`, `systems/KiyoSystem.js`, `render/kiyo/KiyoArt.js`, `data/kiyo/sounds.js`; test in `tests/kiyoFight.test.mjs`.

- [ ] **Step 1: Write the failing tests**

```js
test('a full break bar drops the head on dry shore for 4s and 30% more damage', () => { /* !lake.contains(head), lake.contains(head, 151), collapsed 4s, vulnerableBonus 0.3 */ });
test('at half HP the water darkens and the three new attacks join', () => {});
test('the dark never covers a warning, the player or the hexagon', () => { /* drawn before enemies and cues; darkness <= 0.45 */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `collapse` to glide the head to `lair.nearestShore(player)` within 0.35s; `startRoar` sets `lair.dark`.
- [ ] **Step 4: Close part 3.** Run all Kiyo tests together. Then random bots: add a `kiyo` plan to `tools/qa/plans.mjs` and to `NAMES` in `hunt.mjs`, all six classes, and run `node tools/qa/hunt.mjs --plans=kiyo --seconds=50`, which spreads seeds over parallel workers. Look for a stuck player, NaN positions, hits from outside Kiyo's reach and Kiyo leaving the lake; fix each with a test. GDD, phone screenshots, full check, the user listens. **Wait for approval.**

---

# Part 4: Never killed

### Task 12: Winning, reward, title

**Files:** Modify `systems/KiyoSystem.js`, `entities/kiyo/Kiyo.js`, `data/titles.js`, `systems/TitleEffect.js`, `systems/WaterSystem.js`, `systems/StatusSystem.js`; create `cinematics/kiyo/DeepScene.js` (black screen only for now), `data/kiyo/deep.js`, `tests/kiyoEnding.test.mjs`.

**Interfaces — produces:**
- `lair.win(world)`, called when `head.hp <= 1` and no scene is running
- title `letGo`: hidden, `bonus: 'water'`, `amount: 1`, name "What the Lake Let Go", hints from spec §7
- `TitleEffect.waterEase() -> 0..1`, read by `speedMultiplier` and `dashMultiplier`
- `new DeepScene(world, lair, { full })`; `DEEP.times.full = { duration: 8, rise: 1.5, look: 3.5, sink: 5.5 }`, `DEEP.times.short = { duration: 3, rise: 0.3, look: 1, sink: 1.8 }`

- [ ] **Step 1: Write the failing tests**

```js
test('at 0 HP Kiyo is alive, the scene plays once and the rest is 3 minutes', () => { /* head.alive, never in onEnemyDefeated, log.rest === 180 */ });
test('a win during the player’s ultimate waits for it to end', () => {});
test('every win pays 1.1 Legends of level 85 on the shore', () => {
  /* dropped exp === spawner.expFor(ENEMY_TIERS.legend, 85) * 1.1 within the smallest material */
});
test('only the first win gives the title, and the first scene is the long one', () => {});
test('the title removes the slowdown in lakes and rivers only while worn', () => { /* speed and dash multiplier 1 worn, 0.7 taken off; no wading icon worn */ });
test('winning clears poison, frees the player and puts them on dry ground', () => {});
test('no Penta Crystal, no Legend count, no dungeon title', () => {});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Order: hold the fight, play the scene, then in `finish()` drop the exp with `drops.scatter(exp, shore, 3, 14)`, award the title and save. Save `beaten` and `rest` when the scene starts, so closing the game during it loses nothing but the drops; on loading with `beaten` freshly set and `owed: true`, drop them then. Add `owed: boolean` to `KiyoLog` and its tests.
- [ ] **Step 4:** Run `kiyoEnding`, `kiyoLake`, `titles`, `water`, `status`. Expected: PASS.

### Task 13: The ending in 3D and 2D

**Files:** Create `cinematics/kiyo/DeepSet.js`, `DeepPicture.js`, `DeepFlat.js`, `shaders/deep.js`. Modify `DeepScene.js`, `data/kiyo/deep.js`, `data/kiyo/sounds.js`, `states/MapState.js`; create `tools/kiyo/index.html`, `tools/kiyo/main.js`.

**Interfaces — produces:**
- `DeepPicture` with the methods of `AgonyPicture`: `levels`, `sources()`, `compile`, `settle`, `build`, `tune`, `render(time) -> canvas`, `lost`, `free`
- `DeepSet` with the interface of `MorningSet`: `steps(game)`, `ready`, `picture`, `free()`, plus `tend(game)`, which does one step per frame
- `DeepFlat.render(ctx, time, times)`

- [ ] **Step 1: Write the failing tests** in `tests/kiyoEnding.test.mjs`, using `withGl` and `quietly` from `tests/helpers/solid.mjs`:

```js
test('3D loads one step per frame after waking and is freed after the scene', () => {});
test('without 3D, with Cinematics on 2D, or when the graphics card stops midway, the 2D version plays to the end', () => { /* three cases, scene finishes, reward given */ });
test('both versions follow the same times, long and short', () => {});
test('neither can be skipped', () => {});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: 3D.** One raymarched scene: black water with a faint skyline of ripples, the head as a smooth-joined shape with scale normals, wet highlights, breath mist, eyes that catch light first. The camera is at the player's height, so Kiyo towers. The long body keeps sliding by after the head is gone. Before drawing anything, look at real python heads in motion for proportions.
- [ ] **Step 4: 2D.** The same shots from canvas shapes: silhouette, two eyes, sliding coils, ripples.
- [ ] **Step 5: Sound.** One soundtrack per length, timed to `DEEP.times`: drips, the rise, near silence at the look, one slow breath, the long slide, still water.
- [ ] **Step 6:** `tools/kiyo/index.html` plays both cutscenes in 3D and 2D, long and short, and can stop the 3D on purpose. Run `kiyoEnding`, `sceneMode`, `ultimates3d`, `morning`. Expected: PASS. Compare screenshots of both versions at 2s, 4s, 6s and 8s; show them to the user before finishing.

### Task 14: Balance and close

**Files:** Modify `tools/balance/simulate.mjs` (new `duel({ classId, path, boss, seed })` against a boss that fights back; today it only measures targets that stand still), `data/kiyo/fight.js`, `data/enemies.js`, `docs/GDD.md`, `docs/specs/kiyo.md`.

- [ ] **Step 1:** Measure level 85 fights through `duel` with `DuelBot`, `KatanaBot` and `ReaperBot`, all six classes, against `kiyo`, `frank` and `boss` (Zen), seeds spread over the worker pool, about a minute per run. Bots play worse than people, so only the comparison between bosses counts, not the exact times.
- [ ] **Step 2:** Tune only HP, damage and openings until Kiyo beats the bots more often than Frank and less often than Zen, the middle fight lasts longer than Frank's and near 2 minutes, and no class is more than 25% from the middle time.
- [ ] **Step 3:** Test the numbers: `playerHitsToKill`, level, exp and rest as constants in `tests/kiyoFight.test.mjs`.
- [ ] **Step 4:** Rerun the random bots from Task 11 on the finished fight until clean. Check memory across 20 fights with `tools/qa/leaks.mjs`.
- [ ] **Step 5:** Update GDD §7.2, §9, §10, §10.4, §12, §12.1, §13, §15 (what nobody has played or heard yet) and §16; set the spec's status to built. Full check, `texts.mjs` and `speed.mjs` side by side afterwards. Hand over with a test list for computer and phone. **Wait for approval, then ask about committing** (next version branch, feature list only).

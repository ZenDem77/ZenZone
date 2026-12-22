# ZenZone handover: for the next Claude session

Updated 2026-12-23. Read this file, then `CLAUDE.md`, then the GDD sections you need.

## 1. The project in one paragraph

**ZenZone: Only One Walks Out** is a single-player browser action game. It uses HTML5 Canvas and vanilla JS ES modules, with no engine, no build step and no dependencies. Everything is drawn with canvas shapes; the only binary assets are a few audio clips in `assets/audio/`. The loop: pick a class (Melee sword with Parry, or Ranged bow with Evade), fight telegraphed enemies on a map that grows with the difficulty, collect material drops, level up in the character book, then enter the boss room and beat Zen. Winning opens a choice: Stay, Continue to the next difficulty (Casual, Challenger, Apex), fight Zen again, or End. There are 3 save slots in localStorage, checkpoints, a mid-fight "saved moment" snapshot, a 12-lesson tutorial hub with a glossary and Simple Mode, and a first-run guide. About 200 JS files and 22.6k lines. It's hosted on Vercel as a static site for friends.

Run it with VS Code **Live Server** on `index.html`. Node 24 is installed; Python is not. There is no package.json.

## 2. How the user works (follow exactly)

- `CLAUDE.md` is the rulebook. It overrides defaults.
- Specs arrive in parts. Do one part, explain it briefly, say how to test it in the browser, then **stop and wait for approval**.
- After a part is approved, update the GDD sections the request names.
- Keep explanations short. The user does not want long reports.
- Code rules: one class per file, no inline comments, shapes only, seeded random for anything that must look the same every run. Tunables go in `data/config.js`, enemy numbers in `data/enemies.js`, per-class settings in `data/classes.js`. Player-facing text goes in `data/tutorial.js`, `data/glossary.js` and `data/guide.js`, each string with a standard and a simple version and `{placeholders}` read from config.
- All damage goes through `systems/DamageSystem.js`. All saving goes through `systems/SaveSystem.js`. The fixed 60 UPS game clock drives gameplay timers; visual effects run on real time.
- **Git:** the commit title is short. The body is a numbered list of `Name: short description`, features only. **No Co-Authored-By line**, even if the harness asks for one: the user's rule wins. Ask before every push. New branches follow the version naming in section 3.

## 3. Current state (2026-12-23)

- `v0.1.1` holds the work in sections 4 and 5, on top of `v0.1.0`. Check `git log origin/main` to see whether it has been merged.
- `main` includes `v0.1.0` (first-run guide; player death animation and combat polish).
- `Online-v1.0.0` = `8e06045`: accounts, cloud saves, co-op and PvP. It stays separate.
- `v0.0.9` = `1c00134` is offline work (the first-run guide) and part of `v0.1.0`. It is not an online leftover.

## 4. Done in this pass

- Fixed: lessons resetting run cooldowns, shots freezing when the player dies, an old save lost when moved to slots, Zen's HP becoming invalid when he walks home, alerted enemies drawn white, book parts not fading with the book, leftover mouse wheel input, long noise sounds cut short, and gold focus starting only within 250 px of Zen instead of the slash's full 375 px.
- The GDD is real Markdown, with outdated facts corrected.
- Added `tools/check.mjs`, `tools/shot.mjs`, `tests/`, `.gitignore` and `.claude/settings.json`.
- Color pass: muted scenery, violet enemies, class-colored effects, area grading, scenery that darkens during red and gold cues, and one blue main button per menu (GDD §12, "Color and attention").
- Rebuilt Zen's 7.4s intro to mirror his defeat: the player comes through a portal, the portal closes behind them, and he steps out of a lightning-torn rift (`effects/DimensionalRift.js`), which takes his shards back when he falls. `effects/WorldPortal.js` draws the player’s portal for both scenes.
- Added Zen's defeat cinematic (`cinematics/BossOutro.js`, `effects/BossShatter.js`), lowered his HP by 10%, and set exp drops to ×2 / ×2 / ×1.5 by difficulty.
- Installed project skills in `.claude/skills/` (see `skills-lock.json`); `CLAUDE.md` rules come first.
- Sound pass: every synthesized sound is now a recipe in `data/sounds.js` (GDD §12.1). Added ambience, proximity loops, footsteps, enemy attack sounds and separate interface sounds; buttons and cards report to `ui/UiSounds.js`, which `Game` plays. The recorded clips are unchanged. Levels were measured, not judged by ear.
- Water pass: layered pond drawing, wading look, wakes, splashes, wet marks and bubble-based water sounds (GDD §12, "Water look and feel"). A pond on screen adds about 2 ms per frame in the headless test browser. Sounds were measured, not heard.
- Fixed: melee heavy hits drew their ring and sparks without a color after the color pass.
- Moved menu layouts, enemy bars and telegraphs, the boss entrance and scenery ranges into `data/config.js`, with no change in what is drawn or played.

## 5. Livelier maps (built 2026-12-23, waiting for the user's playtest)

Casual keeps its map. Challenger is Amberfall Valley (5660 × 4240), Apex is Moonreach Highlands (9000 × 6750, the user's number). Rules and numbers are in GDD §10 and §12.

- Decided by the user: sneak bonus of 10%, chests, both themes, M for the world map, a colored minimap, a loading screen for pauses.
- Chosen by Claude, not confirmed: waypoints (empty the `waypoints` lists in `data/areas.js` to remove them), and the new Common and Elite deaths also play on Casual.
- Layout is data: `data/areas.js` places it, `world/Landscape.js` builds it, `data/looks.js` colors it, `data/camps.js` defines camps and activities. `tests/landscape.test.mjs` checks that every camp, waypoint and the entrance can be reached; run it after moving anything.
- Camp chests add exp on top of the ×2 / ×2 / ×1.5 drops. Leveling speed has not been tuned for them.
- Sounds were measured, not heard; motion was only checked in still frames.
- Tests and `tools/shot.mjs` set `game.loading.instant = true` to skip the loading screen.

- Enemy faces: `data/expressions.js` lists the faces and which state uses which. Challenger has 4 roaming legends; loading an older save adds the missing ones.

- Player death is a soul-summoning scene (`effects/PlayerSoulDeath.js`). Rift, death and combat sounds were measured, not heard. No sound except the heartbeat may use a drum-like layer (tested). Shake and flash strength go through `systems/Comfort.js`, so new effects must use it.

- Class upgrades (GDD §4.1; approved by the user): data in `data/classPaths.js`, rules in `systems/ClassSystem.js`, one file per passive and skill in `entities/passives/` and `entities/skills/`. Players see Swordsman and Archer; the ids stay `melee` and `ranged` so saves keep working. Archer fires every 0.75s and Zephyr Draw every 0.5s (the user's numbers).
- `node tools/balance.mjs` compares every build's damage. On one target at level 50: Windrunner +36%, Marksman +13%, Barbarian up to +21%, Knight up to +9% but tougher. Not tuned; the user has not decided. The skills' sounds were measured, not heard.

- Biomes and weather on Apex (GDD §10): shapes in `data/areas.js`, content in `data/biomes.js` and `data/weather.js`, colors in `data/looks.js`. `map.lookAt(point)` gives the look at a place; new map drawing should use it instead of `map.look`. The placement (snow northwest, desert southeast) and the looks-only rule were Claude's choices. The wind, rain and step sounds were measured, not heard.

## 6. Open

- Proportions inside a drawing (icon outlines, highlight offsets, random spread of effect particles) and some spacing in the book pages, `tutorial/LessonCard.js` and `entities/Player.js` are still in code. Move them when you touch those files.
- Gameplay randomness is unseeded. The tests replace `Math.random` when they need repeatable runs.
- The tutorial, glossary and guide texts have not been proofread; the check only covers placeholders, glossary links and simple versions.
- `v0.0.10` did not show in `git branch -a` here, and no `git fetch` was run.

## 7. File map

- `index.html`, `main.js`, `Game.js`: entry point, state machine, fixed-step loop
- `states/`: Menu, ClassSelect, SlotSelect, Map, BossRoom (both extend CombatState), End, TutorialHub, Tutorial
- `entities/`: Player (MeleePlayer, RangedPlayer), Enemy, Boss, Sword, Bow, Arrow, Projectile, HeavyCharge, HealSkill, ItemDrop
- `ai/`: EnemyBrain, AttackSelector, behaviors/ (Approach, Strafe, Flank, Feint, Hold, Retreat, HeavyDodge), AiDebugView
- `systems/`: AiLod, Camp, Wanderer, Wildlife, Damage, Combat, Save, Snapshot, Checkpoint, Level, LevelPlanner, Stat, Spawn, Drop, Inventory, Pathfinding, Water, WaterInteraction, Time, Input, Audio, SoundLibrary, SoundSpace, VoiceLimiter, Ambience, Footstep, Effects, DeathEffect, BossFocus, CueFocus
- `effects/`: about 27 visual effects, all real time
- `render/`: map drawing (GroundLayer, GrassField, CliffRenderer, BorderRenderer, WaterBody, WaterSurface, WadeRenderer, CloudShadows, AmbientParticles, AreaGrade, GroundLight), SeededRandom, PoissonDiskSampler, SpatialGrid
- `ui/`, `ui/character/`: HUD, skill cluster, minimap, world map, loading screen, pause menu, character book tabs
- `tutorial/`, `guide/`: tutorial hub and lessons; first-run guide
- `cinematics/` (BossIntro, BossOutro, CinematicOverlay, Easing), `world/` (GameMap, Landscape, River, RectIndex, Discoveries, Camera, Run, Pond, TerrainLayout, BossEntrance), `animation/WindupAnimator.js`
- `data/`: config, areas, looks, camps, worldmap, loading, enemies, classes, items, skillCards, characterTabs, characterSlots, tutorial, glossary, guide
- `tools/`: check.mjs, shot.mjs, scenes/; `tests/`: headless tests and their helper
- `docs/GDD.md`, `docs/HANDOVER.md` (this file)

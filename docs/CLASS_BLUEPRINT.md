# ZenZone Class Blueprint

Everything a new class needs, taken from the Swordsman, the Archer, the Summoner, the Mage, the Ronin and the Reaper. The user brings the ideas; this file covers the rest. When the user says "new class", ask the questions in §1, then build all of §3 to §8 without being asked for each part.

**Special classes** (one path, one focus, high skill, a secret and a guide of their own, like the Ronin) also follow `docs/SPECIAL_CLASS_BLUEPRINT.md`. If the user asks for a "special class", use the questions there instead of §1.

`CLAUDE.md` rules always apply. Current numbers are in the data files and `docs/GDD.md`; if they differ from this file, the game is right and this file must be updated.

## 1. What to ask the user

Ask only this. For anything left open, make a proposal and mark it as proposed.

1. **Fantasy:** what is this class about, and how should it feel to play?
2. **Weapon and range:** what does it fight with, and from how far?
3. **Space skill:** how does it answer a gold attack (block, slip away, something else), and what does success give?
4. **Heavy attack:** what does holding and releasing left mouse do?
5. **Paths:** what are the two directions it can grow in? One straight path is fine too, if the user wants that.
6. **For each path:** ideas for the passive, the E skill, the final class and its ultimate (what happens, and what is the one huge hit?).
7. **Look:** colors, mood, and things to include or avoid.
8. **Skill level:** should it be about equal for everyone, or weak in unskilled hands and strong in skilled ones? If so, how far apart?
9. **Secrets:** should anything about it stay hidden until it is played?

Propose names, numbers, minor upgrades, sounds, icons and camera work yourself.

## 2. What a class is

| Step | Level | Cost | What it gives |
| --- | --- | --- | --- |
| Base class | 1 | none | Normal attack, heavy attack, Space skill, stats, look, weapon |
| First upgrade (pick one of two paths) | 20 | 1 Hexa Crystal | New name and look, a passive |
| Minor upgrades 1 and 2 | 30, 40 | 1 Penta Crystal each | One for the passive, one for the heavy attack |
| Second upgrade | 50 | 1 Hexa Crystal | New name and look, a skill on E |
| Minor upgrades 3 and 4 | 60, 70 | 1 Penta Crystal each | Both for the E skill |
| Final class | 75 | 3 Octa Crystals | New name and look, an ultimate on Q |

One new class is therefore: 1 base class, 2 paths, 2 passives, 2 E skills with cast animations, 8 minor upgrades, 2 ultimates (each in 2D and 3D), 7 looks and all their sounds.

**A path may fork at the end:** `finals` in the path entry is a list, so a path can offer two final classes. Each extra one adds 1 ultimate (2D and 3D) and 1 look. Minor upgrades are shared, and changing between the two costs the same as switching paths. The Summoner's Pact path is the example.

**A class may have only one path:** `paths` is a list, so one entry is enough. Class Select shows it on the Upgrades page with a list of strengths below (`focus.strengths`, no `focus` on the path), the Class page places its names beside the line, and the switch button with all its texts disappears. That is 1 passive, 1 E skill, 4 minor upgrades, 1 ultimate and 4 looks. The Ronin is the example.

**Shared by every class, so never redesign them:** dash (2 charges), Heal, the keys, crystals and costs, stat growth, the damage function, 0.42s E cast, ultimate charge and cooldown rules, and the HUD icon layout.

**Rules for the design:**

- Each class needs its own way to play, not a stronger version of another one. The two paths must also differ in how they play, not only in numbers.
- An E skill has a cooldown of about 12 to 20s and one clear job. An E that is part of combos may cost something else instead and skip the 0.42s cast, like the Reaper's Bloodletting (`entities/skills/Bloodletting.js`), only when the user asks for it. It usually serves the path's idea.
- An ultimate deals ×10 a normal hit, all at once on the huge hit, and has one extra effect (shield, stun, weakness, pull and so on). It hits everyone in its area, does nothing without a target, and pauses the game clock.
- Stuns, slows and weakness count half on Zen, and nothing can pull him.
- An upgrade never changes the player's size, reach or hit area unless its text says so.
- **A class that rewards skill** needs its own damage targets from the user, measured with `node tools/balance.mjs levels`. If it hits very large areas, give enemies other than the main target less damage (the Ronin: 45%), or groups break the balance.

## 3. The base class

| What | Where |
| --- | --- |
| Class entry: id, name, color, weapon, range, Space skill, focus texts, stat multipliers, icons, hit and heavy sounds | `data/classes.js` |
| Attack, Space skill, heavy attack and base stats | `classAttacks`, `classSkills`, `classHeavy`, `classStats` in `data/config.js` |
| Player class: `attack`, `updateWeapon`, `onHeavyRelease`, `onDefendSuccess`, `wearWeapon`, weapon drawing, previews, cancel and reset | `entities/<Name>Player.js`, based on `entities/Player.js`, or on `entities/EvadePlayer.js` for a class that evades |
| A caster whose heavy attack lands at the cursor | `entities/CasterPlayer.js`, used by the Summoner and the Mage |
| Weapon with idle, attack, charge and release animation | `entities/<Weapon>.js`. For a whole body that moves with the weapon (poses, feet, hands, cloth), see `entities/katana/` |
| A heavy attack that is not limited by a cooldown | A charge of its own with the methods of `entities/HeavyCharge.js`, such as `entities/katana/MoonCharge.js`, and `cooldown: 0` |
| Weapon as a 3D model, used by all 3D scenes | `cinematics/worldEnd/solid/shapes/<Weapon>Model.js`, chosen in `HeroModel.js` |
| Icons for attack, heavy, dash and Space skill, drawn as lines and shapes | `skillGlyphs` in `data/classes.js` |
| Weapon angle in portraits, the E cut-in and the ultimate close-up | `restAngle` and both `aim` settings in `data/config.js`; `figure` in `data/characterScreen.js` for the size and angle on the character screen (the whole weapon should fit) |
| Name and effect of the Space skill, and what the heavy attack does, in lessons and the guide | `TUTORIAL_DEFEND` and `TUTORIAL_HEAVY` in `data/tutorial.js` |
| What enemies may sidestep and what the aim line shows | `heavyShape` and `shotReach` in the player class |
| Turning to a marked enemy by itself (close-range classes) | `targetLock: TARGET_LOCK` in the class entry (`data/targetLock.js`); call `super.renderHeavyPreview` so the mark is drawn |
| Turning to a marked enemy by itself (ranged classes) | a lock of its own in `data/targetLock.js` with the reach of its normal shot, `shotTime` in the entity (`CasterPlayer` has it), and `aimed: true` plus `aimShape` on every skill and ultimate that is aimed. Texts say "your target", never "the marked enemy" |
| Texts and numbers of the Skills page | `data/skillPages/<class>.js`, listed in `systems/SkillPages.js` (example: `melee.js`) |

The class id is saved in save files, so it can never change later. Old saves must keep loading.

### A class with secrets and a guide of its own

The Ronin, the Reaper and the Assassin are the examples. `ownGuide: true` in the class entry does this:

- The menu's lessons and practice builds leave the class out, and texts take their plain numbers from the Swordsman.
- A text can have plain wording for one class, under the class id beside `standard` and `simple`. A lesson or step with `without: ['<id>']` is left out during that class's run.
- Class Select shows the class openly under Advanced (`group: 'advanced'`), with its real look, how it plays and its strengths. The glossary, tips and the first-run guide say only true, ordinary things. No lock, no "???", no "hard class". `tests/hidden.test.mjs` checks the forbidden words: add the new ones.
- The guide itself is a page on the character screen that appears by itself (`systems/BookPages.js`, `ui/character/ScrollTab.js`), with chapters that open all together at each class step (`rank` 0 to 3 in the chapter). Each class brings a `book.js` (chapters, scenes, colors, sign, number texts, watcher, drifting page) listed in `data/scrollBooks.js`; `data/reaper/book.js` is the shortest example. The code in `scroll/` is shared. Chapters have moving drawings, practice goals and a training yard. A combo can have a page of its own: the Reaper's list (`data/reaper/comboList.js`), or one combo played in full with its buttons lighting up (the Ronin, `data/katana/comboPage.js`). Progress is saved per slot.

### A double that enemies attack, and holding enemies

The Assassin is the example (`entities/dagger/Clone.js`, `entities/dagger/Domain.js`). Both work for every enemy and boss.

- **Where an attack goes** is asked with `quarry(world)` in `entities/Enemy.js`. A class answers with `decoyFor(enemy)`. Who gets hit is always the real player.
- **Holding:** `pin`, `unpin` and `held`. A held enemy does nothing, while its stuns and slows run out as usual. A new boss needs `endure` if it owns shots, hazards or a second body. `tests/daggerDomain.test.mjs` and `tests/daggerClone.test.mjs` run through every boss: add new ones there.

### Helpers that fight beside the player

The Summoner's beasts are the example: `data/beasts.js`, `systems/BeastSystem.js`, `entities/beasts/`, `render/BeastRenderer.js`.

- Enemies ignore helpers, and helpers never block, push or wake an enemy.
- Helpers stop when the player stops fighting, so waiting never wins.
- They use the player's stats through the damage function, with their own attack type (`beast`).
- They are drawn below enemies and warnings, never in red or gold, and their sounds are quiet and limited.
- They must survive saving, and leave on death, on changing area and when the weapon is laid down in the true ending.
- Nothing may land or stay inside a wall, also when the player is pushed while aiming.

### Elements that stay on enemies

The Mage is the example: `data/mage/elements.js`, `systems/ElementSystem.js`, `render/ElementSigns.js`.

- One element per enemy, up to 3 stacks, always shown as countable signs that stay clear of the name, the HP bar and warnings.
- Damage over time and explosions have attack types of their own (`burn`, `burst`). They never break a blue attack, never set off passives and never cause another explosion.
- Holding an enemy still needs a wait before it works again, longer for bosses, and the bonus damage must not depend on the hold.
- Stacks are saved with the enemy (`ElementSystem.save` and `load`), and end on death, on changing area or path, and when the weapon is laid down.

## 4. Paths, passives and E skills

- **Path entry** (`data/classPaths.js`, or a file of its own such as `data/summonPaths.js`): id, name, focus texts, icon, passive, four minor upgrades, `next` with the second upgrade and its skill, and `finals`. A path can also change the heavy attack (`heavy`). A minor upgrade only changes numbers of the passive, heavy attack or skill (`target` and `changes`).
- **Passive:** a class in `entities/passives/` based on `ClassPassive.js`, with a visible sign when it is active. A path can bring more that work beside it: list them under `extras` in the first or second upgrade, as the Ronin (`data/katana/extras.js`) and the Reaper (`data/reaper/extras.js`) do. Every passive needs a `label`: one to three words that say how it works (Rage, Tracking, Last stand), not used by any other passive.
- **Class page:** `systems/ClassGains.js` lists what a step adds and labels it by where it stands in the path entry (`passive`, `extras`, `heavy`, `skill`, `ultimate`); a passive shows its own `label` instead, each with its own tab. A changed heavy attack is listed when it has its own `name` and `text`. A skill that comes at the first upgrade stays in `next` too and is still shown only once. `tests/classGains.test.mjs` checks every class.
- **E skill:** a class in `entities/skills/` based on `ClassSkill.js`. Damage goes through `strike`. Leave nothing behind on death, on leaving, or when time stops.
- **Cast animation:** a class in `cinematics/casts/` based on `CastArt.js`, 0.42s, with the cut-in and its own art.
- **A scene for one use of a skill only:** use `slipScene` instead of `scene`, and the skill starts it with `world.startSlip`. The Assassin's slip through a red or gold attack is the example (`cinematics/dagger/SlipScene.js`, `data/dagger/slip.js`).
- **A skill with its own scene (optional, only when the user asks for one):** a `scene` in the skill's entry stops the game clock and plays a mini ultimate instead of a cast. The Ronin's Flicker is the example (`cinematics/flicker/`, `data/katana/flicker.js`, `data/katana/flickerSolid.js`, entry in `data/katana/paths.js`):
  - At most half as long as an ultimate, and a little below it: one camera move, no impact frames, no breaking ground.
  - A much shorter version when it is used again soon, always in 2D.
  - 2D first, then 3D on the same beats. The 3D starts and ends in the game's own view with the real enemies in their real places, and any failure falls back to 2D.
  - A `rehearsal` that draws every part once out of sight (`cinematics/SceneRehearsals.js`), so the first use does not stutter.
- **Buffs:** anything that lasts needs `status` for the HUD (`data/statusEffects.js`) and `saveBuff` and `restoreBuff`, so it survives saving.
- **Looks:** one entry per step in `data/classLooks.js` (or a file of its own, such as `data/summonLooks.js`): body color, headgear, cape or scarves, weapon colors, swing or shot colors. Final classes add wings, a crown or an aura. A regular class starts as a plain colored circle with its weapon and has no entry for its base; only a special class such as the Ronin is dressed from level 1. Every step must look clearly richer than the one before, and no two classes may share a body color. The 3D model is built from the same entry.

## 5. The final class and its ultimate

An ultimate may break these rules when the user asks for it: Agony Divine deals no damage and strengthens the player instead, with its own `chargeHits`, cooldown and a `scene` class of its own (`data/reaper/final.js`, `cinematics/agony/`). Such an entry is left out of the shared 3D tests (`STRIKES` in `tests/helpers/solid.mjs`) and needs tests of its own.

The entry is in `data/classFinals.js` (or a file of its own, such as `data/katana/final.js`) and the rules in `entities/ultimates/`, based on `Ultimate.js` (area in `aim` and `covers`, extra effect in `affect` or `empower`). Tune `chargeHits` with the balance tool, so the first ultimate takes about 23s of steady fighting against one target.

Every ultimate has two versions with the same rules and damage:

| | 2D (backup) | 3D (default) |
| --- | --- | --- |
| Length | 3.45s | Longer because of the slow motion, **never more than 2× the 2D**; all last 5.03s except Moonless Night (8s, a scene of its own, below) |
| Files | `cinematics/ultimates/<Name>Art.js` | Script in `data/ultimates/<name>.js`, scene in `cinematics/ultimates/solid/plays/<Name>Play.js`, sky and air in `shaders/sky.js` and `shaders/air.js` under the script's `kind`. Wolves and the bear are ready as 3D models in `solid/beasts/`. A finisher that needs a body of its own, such as a meteor or a wave, is a mesh with its own shader in `solid/forms/`, moved by `form(time)` in the play |

The 2D art can bring its own sounds (`cues` in its settings), backdrop (`renderBackdrop`), pose for the close-up (`poseFigure`) and hide the player during the strikes (`hidesPlayer`), like `MoonlessArt.js`.

### The 3D scene, at Morning grade

Research first, and list the sources in the reply. Use `StormPlay.js` with `data/ultimates/storm.js` as the example. Scene time:

| Time | Beat | Must have |
| --- | --- | --- |
| 0–0.25s | Freeze | Opens on the exact picture of the fight, then the camera dives in |
| 0.25–1.1s | Close-up | The hero's own model, power gathering in the weapon, the ultimate's name |
| 1.1–2.05s | 13 impact frames | The approved ink style and order (GDD §12). Only cameras, poses and the class's mark change |
| 2.05–2.72s | Strikes | The class's own attack, breaking the ground |
| 2.72–2.912s | **Slow motion** | Down to about 5% speed, about 1.7s of real time (details below) |
| 2.912s | **The huge hit** | Time snaps back to full speed during the hit. All damage, the boom and the camera shake land here |
| 2.912–3.45s | Destruction and return | Craters, cracks, flying slabs and rocks in the shape of the finisher, then back to the exact view of the fight |

- **Slow motion** (`slow` in the script, `Tempo.js`): each class shows its own detail that is only visible when time nearly stops, such as lightning crawling down or a blade touching the ground. The weapon touches first, there is a short near-silence, then time snaps back. It needs its own camera move, hanging stones, a color mood and four kinds of sound: the slowdown, the class's own tone, the heartbeat, and the touch.
- **After the scene:** a scar of the same shape stays on the real ground for 2.2s (`scar` and `ruin`).
- **Must stay true:** at most 3 full flashes in any second, also with Reduced Flashes. The hero and the targets stay visible: nothing may block the camera. Damage numbers never cover each other and stay under 1.75× their usual size. Nothing new shows up in the impact frames. If the 3D fails at any moment, the 2D carries on from there. Ultimates cannot be skipped.
- **Flashes** are measured on the finished picture, not only counted from the script: a large dark hero in the first three ink frames adds one more flash, so keep the camera about 5 away there.
- **Speed:** test all five quality levels in `data/ultimates/solid.js`.

### An ultimate with a scene of its own (only when the user asks for one)

Moonless Night is the example. The other ultimates share their beats, impact frames and look, and stay as they are.

- **Story first:** one sentence that the picture tells without words, then the beats, each with one thing to look at. Agree on the length with the user, because it may pass twice the 2D.
- **Script:** `beats`, a shorter `ink` list, `shots` and `rehearsal` in `data/ultimates/<name>.js` replace the shared ones. `flat` maps every moment to the matching one of the 2D version, so the 2D can take over at any time. Cut times avoid multiples of 1/60, so camera, light and body change on the same frame.
- **Picture:** `picture` in the `solid` entry of the final names a class based on `UltimateSolid.js`, with quality levels of its own (`MoonSolid.js`, `data/ultimates/moonlessLook.js`). It must not slow down the other ultimates.
- **Solid enemies:** `moonless/FoeBodies.js` builds a body from the outline of any enemy's picture. Only what the hit defeats may come apart.
- **Contrast:** nothing shakes, flashes or blurs in the quiet beats, so the hit feels bigger.
- **One score** instead of separate sounds: see §6.
- **Tests:** `tests/moonless3d.test.mjs` and `tests/moonlessSound.test.mjs`.
- **Two scenes that belong together:** the Assassin's are the example. `cinematics/dagger/PairScene.js` holds what both share (length, cues, camera, landing exactly once even when cut short), and each scene only adds its beats. The numbers of both live in one file, `data/dagger/scenes.js`. The camera is `cinematics/SceneCamera.js`, which every 2D ultimate uses.

## 6. Sounds

Every action gets its own sound in the same part of the work: attack, hit, heavy, Space skill, passive, E skill, cast, every ultimate beat and the huge hit.

- Recipes and recordings go in files of their own, such as `data/summonSounds.js` and `data/summonRecordings.js` for play and `data/beastSceneSounds.js` and `data/beastSceneRecordings.js` for the 3D scenes, joined in `data/sounds.js` and `data/recordings.js`.
- Follow "Big-moment sound" in GDD §12.1: deep bass, a real recording and a tone, with silence just before the hit.
- A long scene can have one score instead of separate sounds (`score` in the `solid` entry; example `data/ultimates/moonlessScore.js` with its voices in `moonlessVoices.js`). It is mixed in the background while the game loads, lowers the game's other sounds, and the scene follows its clock. The script's `cues` stay as the backup until it is ready. What only sometimes happens, such as a falling enemy, is not part of the score: it gets a sound on the `stage` bus.
- Give each class its own material (steel, wood, glass, wind and so on). A hit can sound different on armor, stone, wood and ice (`sounds.on` in the class entry, `material` in `data/enemies.js`). No drum-like sounds except the heartbeat.
- Only free recordings, each listed in the `CREDITS.md` next to the clips.
- A sound that plays more than 4 times at once needs its own `voices` value, or some are dropped.

## 7. Texts

- Every text has a standard and a simple version, with `{placeholders}` for numbers. A damage multiplier is written `{multiplier%}`, which shows ×2.4 as 240%; on skill cards use `WholeNumber.percent`.
- **The Skills page says what everything does** (docs/specs/skills-page.md). Every class gets a file in `data/skillPages/` with one part per hit, charge level, skill, passive and ultimate: a text, notes for special cases, and every number (damage, range, area, stun, invincibility, cooldown, costs). At most six parts per tile.
  - Numbers come from the settings the page is given. A number that a small upgrade changes names it: `{ from: 'skill.lasts' }`.
  - Name another move as a violet link, `[[Black Bolt|heavy/bolt]]` (tile, then part). A link to a locked move turns into plain text by itself.
  - `node tools/shot.mjs tools/qa/descriptions.mjs` (also with `--phone=1560x720x90`) reports every text that does not fit, and `tests/skillsPage.test.mjs` every ability without a page. Look at it with `tools/scenes/skills.mjs`.
- **Never compare classes with each other**, for example "more HP than the Archer" or "the ranged one". More classes will come, so each text describes only its own class.
- Class Select needs a `group` (`beginner` or `advanced`), a `swingSound` (its normal attack sound, played when the class is chosen) and `focus` texts for the class and both paths: a short role, and one or two sentences on how it plays. Speeds are shown as words; check that the new class's numbers get fitting ones (`data/speedWords.js`).
- Also update the glossary, lesson 9 (`data/tutorial.js`), and any text that names a single class, such as parry, evade, heavy attack and pierce in `data/glossary.js`.

## 8. Code that knows each class by name

The game is ready for more classes. A sixth one still has to be added here:

- **Class Select** has room for five classes in a group (`ui/menu/ClassList.js`). A new class needs its `group`, a pose for its small picture (`CLASS_VIEW.list.portrait.poses` in `data/menuScreens.js`), and a smaller size in `MENU_FIGURE.long` if its weapon leaves the screen. Look at it in every upgrade on a computer and a phone (`tools/scenes/phone.mjs`, scenes `03-`).
- **Settings by class id:** `restAngle` and both `aim` settings in `data/config.js`, `figure` in `data/characterScreen.js`, Skills page texts (`data/skillPages/`), lesson texts, looks (`data/classLooks.js`), and the hero's looks in `data/worldEnd/heroModel.js`. The Mage's and the Ronin's attack, heavy attack and stats are in their own folders (`data/mage/`, `data/katana/`) instead of `data/config.js`; do the same for new classes.
- **Weapon by class:** `HeroModel.js`, `render/LaidWeapon.js`, and `hero.reach` in `UltimateSolid.js`.
- **Enemy strength** no longer depends on the list of classes: `statGrowth.reference` in `data/config.js` stays as it is.
- **Tools:** the buttons in `tools/classUltimates/`, `tools/morning/` and `tools/ultimates/`, and the distances and the bots in `tools/balance/`.
- **Tests** mostly loop over `CLASSES`. Some keep a list of ids (`audio`, `companion`, `game`, `rift`, `zen`, `zenSkills`, `zenUltimate`): add the new one there first, because they find real bugs.
- **Class Select order** is the order of `CLASSES`; saves use the id. A new class goes to the end of its group. `finished: false` keeps it out of a released game until it is done.

Search for `melee`, `ranged`, `summon`, `mage`, `katana`, `.sword`, `.bow`, `.staff` and `.book` before starting, in case this list is out of date.

## 9. Phone version

A class is not done until it plays well on a phone. Follow "Rules for new features" in GDD §16:

- Every skill, heavy attack and ultimate works with one tap or hold that aims by itself, and with a drag that aims by hand. Never need hovering, the wheel or a second mouse button.
- Input during play comes from `input.play`, and any extra button goes into `touchButtons()`.
- Texts, lessons and hidden guides have touch words beside the key names. `node tools/check.mjs` finds any that still name a key.
- Anything tappable in a menu registers with `TouchTargets`, and decoration that is costly to draw follows `Smoothness.look`.
- `tests/touch.test.mjs` loops over `CLASSES` for attack, heavy attack and drag; add a test for anything the class does differently.

- New attacks test their hits through `CombatSystem`, and pick a main target with `CombatSystem.leaders`, so Kiyo's body (GDD §9.5) counts once and never replaces the head. `tests/kiyoBody.test.mjs` loops over every class and final class.

## 10. Order of work

Do one part, explain it briefly, say how to test it, and wait for approval before the next.

1. **Design:** the answers from §1 as a short spec in `docs/specs/`, with names and first numbers. No code yet.
2. **Base class:** §8, then attack, heavy attack, Space skill, look, sounds, Class Select, lessons and Zen fight. Judge the moves in the move lab (`tools/moves/index.html`, moves in `tools/moves/moves.js`) beside a current class before they go into the game. Every later step can be played by hand on the try-out page (`tools/try/index.html`), which lists every Special Class by itself.
3. **Paths:** first upgrades, passives, looks and minor upgrades 1 and 2.
4. **E skills:** second upgrades, cast animations and minor upgrades 3 and 4.
5. **Final classes:** looks, ultimate rules and the 2D ultimates.
6. **3D ultimates:** one at a time, at Morning grade.
7. **Balance and bug hunt:** thousands of random bot runs on the map, in dungeons, against Zen and in lessons.

## 11. Before a part is done

- `node tools/check.mjs` passes. New tests cover the numbers of each passive, skill and ultimate, saving and loading, and every step of the class.
- `node tools/balance.mjs`: single-target damage stays within the range of the current classes. At the final class with all minor upgrades that is about 2.1 to 2.9 normal hits per second. A class that rewards skill is measured with `levels` instead, against the targets agreed with the user.
- Screenshots of every look, skill and key moment have been looked at, with other enemies, rocks and the HUD around, and no text is covered. A class that ends its defense beside the attacker places its text with `clearSpot` in `effects/DamageNumberSystem.js`, so it never meets the damage number.
- The 3D ultimates run without browser errors, and their speed, flashes and loudness have been measured.
- GDD updated: §4 (class tables), §5 and §6 if keys or combat change, §7.1 (stats), §12 (visuals), §12.1 (sounds), §13 (new files) and §15 (what the user still has to judge).
- The reply says what could not be checked, such as how sounds feel.

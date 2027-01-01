# ZenZone QA report

- **Newest round:** 4, right below, then round 3. What follows them describes rounds 1 and 2
- **Tested in round 2:** `v1.0.10`: Kiyo's shore attacks and retreat, the slim HP bar, Kiyo in the 3D ultimates, and the fixes listed here. The first round was on `v1.0.5`
- **Date:** 2026-12-29 (first round 2026-12-28)
- **Machine:** Windows 11, Ryzen 5 5600, 34 GB RAM, Node 24, Chrome 159, Edge 159
- **How to continue:** see "Run it again" at the end; add new issues with the next free ID

## Round 4: 2026-12-31, `v1.1.0` before its release

This round added seven kinds of bots that do things the game is not made for. Three smaller issues were found, and all three are fixed.

| Check | Executed | Passed | Failed |
|---|---|---|---|
| Automated tests | 2,150 | 2,150 | 0 |
| Random bot runs after the last game fix, twenty kinds | 1,919 | 1,919 | 0 |
| Real keys, mouse and touch in Chrome, Edge and emulated phones * | 85 | 85 | 0 |
| Release build, offline play, download page, blocked storage * | 13 | 13 | 0 |
| Full storage and two tabs * | 8 | 8 | 0 |
| Updates to a new version * | 5 | 5 | 0 |
| Reachable ground on all three maps * | 3 | 3 | 0 |
| Overlapping or cut text, 294 screens at three sizes * | 882 | 882 | 0 |
| Class and skill descriptions that fit their box | 30,360 | 30,360 | 0 |

\* Run before the label fix in QA-19, which only changes a few words on the Skills page.

Memory: about 0.03 MB more per cycle over 162 fights, slowing down over time; listeners stay about the same. Speed: 166 to 180 frames per second at normal speed; slowed 4 times, 51 with 150 enemies and 57 or more elsewhere. No real phone was used.

### QA-17: At the evening fire, someone already heard speaks again
- **Category:** story. **Severity:** Medium. **Status:** fixed and verified
- **Steps:** in The Night Before, stand between two people, one of them already heard, and talk.
- **Expected:** the one not heard yet speaks.
- **Actual:** the nearest one spoke, also when already heard.
- **File:** `cinematics/memories/NightPlay.js`
- **Test:** `tests/story.test.mjs`; fails without the fix.

### QA-18: The fallen player disappears while Zen carries them out
- **Category:** graphics. **Severity:** Low. **Status:** fixed and verified
- **Steps:** lose to Zen while the graphics card resets, as it can after sleep or a driver restart.
- **Actual:** the picture of the player was lost and never painted again.
- **File:** `effects/PlayerSoulDeath.js`
- **Test:** `tests/pictures.test.mjs`; fails without the fix.

### QA-19: Some labels on the Skills page shrink too much
- **Category:** interface. **Severity:** Low. **Status:** fixed and verified
- **Actual:** long values pushed their labels down to a size that is hard to read on a phone.
- **Files:** `data/skillPages/`
- **Fix:** shorter words.
- **Check:** `tools/qa/descriptions.mjs` now reports a label as soon as it shrinks by more than 2%.

### Open notes
- **Leaving during a campfire memory:** it counts as seen as soon as the player sits down, so closing the game during it skips the rest. It can be replayed on the Memories page.
- **Sound without a source:** `end-of-the-world.m4a` in Zen's ultimate still has no source in its credits.

## Round 3: 2026-12-29, `v1.0.11` with the new character screen and Journal (not committed yet)

One critical issue was found, and it is in the released game too. All four issues of this round are fixed.

| Check | Executed | Passed | Failed |
|---|---|---|---|
| Automated tests | 1,252 | 1,252 | 0 |
| Random bot runs after the last game fix, eleven kinds | 916 | 916 | 0 |
| Real keys, mouse and touch in Chrome, Edge and emulated phones | 85 | 85 | 0 |
| Release build, offline play, download page, blocked storage | 13 | 13 | 0 |
| Full storage and two tabs | 8 | 8 | 0 |
| Updates to a new version | 5 | 5 | 0 |
| Reachable ground on all three maps | 3 | 3 | 0 |
| Overlapping or cut text (computer and two phone sizes) | 684 | 684 | 0 |
| Phone size of texts and buttons (1280x720 and 1560x720) | 90 | 90 | 0 |

Memory: about 0.03 MB more per cycle over 126 fights and 96 rounds of menus, slowing down over time; listeners stay the same. Speed: like the earlier rounds.

### QA-13: The released game opens to an empty page after the first visit
- **Category:** release. **Severity:** Critical. **Status:** fixed and verified; not released yet
- **System:** the offline copy
- **Steps:** open the released game, wait until the offline copy is saved, and open it again, with or without internet.
- **Expected:** the main menu.
- **Actual:** an empty dark page in 11 of 12 tries, on `v1.0.11` and on `main`. The first visit always works, and so does a local server, which is why play testing never showed it.
- **Cause:** the offline copy answered about 1,100 file requests with open streams from its storage. With that many at once, Chrome cancels some of them, and one missing file stops the game.
- **File:** `tools/release/worker.js`
- **Fix:** each file is read in full before it is handed over. 0 of 22 tries failed.
- **Players who see the empty page now:** they recover without doing anything special. Once the fix is released, the next visit fetches it and the visit after that runs it. Checked with a version that never opens.
- **Tests:** one in `tests/release.test.mjs`, which fails without the fix, and `tools/qa/offline.mjs` now opens the game 10 more times in a row. The old check opened it once and passed by luck.

### QA-14: A screen stays open when the save is loaded again behind it
- **Category:** interface. **Severity:** Low. **Status:** fixed and verified
- **Steps:** leave the character screen open, open the same save in another tab, then press Play here in the first one.
- **Expected:** the map, with nothing open.
- **Actual:** the screen stayed while the world moved behind it, and the other screen could open on top.
- **File:** `states/CombatState.js`
- **Evidence:** the new `screens` bots, 34 of 50 runs before the fix
- **Test:** `tests/characterScreen.test.mjs`; fails without the fix.

### QA-15: Nothing says where found items are
- **Category:** clarity. **Severity:** Medium. **Status:** fixed
- **Actual:** the first usable item went into the bag without a word about the Journal, and players used to C would look in the wrong place.
- **Fix:** a tip the first time a usable item is in the bag, also in older saves.
- **Test:** `tests/characterScreen.test.mjs`

### QA-16: The three buttons at the top right have no names
- **Category:** clarity. **Severity:** Low. **Status:** fixed
- **Fix:** pointing at one with a mouse shows its name and key. On a phone the tips name them.

### Open note
- **Leftover exp at the level cap:** it is paid back in materials of the current world, so an amount smaller than the smallest one is lost (up to 40 exp in the runs). Too small to notice; a design choice.

## Result of rounds 1 and 2

No critical or high issue was found. Of 12 issues, 10 are fixed, QA-07 can no longer be seen and QA-08 is an open note.

| | Count |
|---|---|
| Executed (final round) | 2,307 |
| Passed | 2,307 |
| Failed | 0 |
| Blocked, not executed | 6 |

| Severity | Found | Fixed | Open |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 2 | 2 | 0 |
| Low | 9 | 8 | 0 (QA-07 no longer seen) |
| Informational | 1 | 0 | 1 |

Blocked tests are not counted as passed.

## What ran in the final round

| Check | Executed | Passed | Failed |
|---|---|---|---|
| Project rules (1,107 files) | 1 | 1 | 0 |
| Automated tests | 1,210 | 1,210 | 0 |
| Random bot runs after the last fix, ten kinds | 217 | 217 | 0 |
| Real keys, mouse and touch in Chrome, Edge and emulated phones | 81 | 81 | 0 |
| Release build, offline play, download page, blocked storage | 12 | 12 | 0 |
| Full storage and two tabs | 8 | 8 | 0 |
| Updates to a new version | 5 | 5 | 0 |
| Reachable ground on all three maps (before the phone fixes) | 3 | 3 | 0 |
| Overlapping or cut text (228 screens on a computer and two phone sizes) | 684 | 684 | 0 |
| Phone size of texts and buttons (43 screens at 1280x720 and 1560x720) | 86 | 86 | 0 |

In the first round of this version the offline check failed once, while the storage check ran beside it. It waited a fixed 3 seconds. It now waits for the picture, and offline play worked in four runs at once under heavy load.

**All bot runs:** 463 on this version, all passed, and 2,514 in the first round. Two found real bugs (QA-01 and QA-04). 21 more failed because of mistakes in the test bot, described under "False alarms".

## Issues

### QA-01: A damaged save with a reserved word as a name crashes the game
- **Category:** save integrity. **Severity:** Low. **Status:** fixed and verified
- **System:** gates, quests, enemy activities, items
- **Steps:** in the saved data, change a gate's `rank` or `theme`, a quest, an activity or an item ID to a word every JavaScript object knows, such as `constructor` or `__proto__`. Continue the save.
- **Expected:** the broken entry is dropped, like any other unknown name.
- **Actual:** the game crashed on loading or on every map update.
- **Cause:** names were looked up directly in the data, so built-in names counted as known.
- **Files:** `world/GateBoard.js`, `world/QuestLog.js`, `systems/CampSystem.js`, `data/items.js`
- **Evidence:** `node tools/qa/hunt.mjs --only=315 --plans=saves` failed before the fix
- **Fix:** only the data's own names count.
- **Test:** `tests/robust.test.mjs`; fails without the fix. Normal play cannot cause this.

### QA-02: The "New title" card covers the notice above it
- **Category:** interface. **Severity:** Medium. **Status:** fixed and verified
- **System:** notices on the map and in dungeons
- **Steps:** on a phone, earn a title while a notice such as "A dungeon gate has opened" is showing. On a computer it also happened with the long save-update notice.
- **Expected:** both can be read.
- **Actual:** the card starts at 178 px, but the notice ends at 194 px, or at 227 px with two lines.
- **Cause:** the card did not wait for notices.
- **Files:** `states/CombatState.js`, `states/MapState.js`, `states/DungeonState.js`
- **Fix:** the card waits until the notice is gone. On a computer it does not wait for place names, which never touch it.
- **Test:** two tests in `tests/phoneSizes.test.mjs`; both fail without the fix.

### QA-03: The browser logs an error when a touch is cancelled
- **Category:** touch input. **Severity:** Low. **Status:** fixed and verified
- **System:** touch controls
- **Steps:** hold the stick on a phone while the system interrupts the touch, for example with a gesture.
- **Expected:** no error.
- **Actual:** "Ignored attempt to cancel a touchcancel event" in the console. Play was not affected.
- **Cause:** the game tried to stop an event that cannot be stopped.
- **File:** `systems/TouchControls.js`
- **Evidence:** console output of `tools/qa/live.mjs`, three times in the first run, none in the last
- **Fix:** it only stops events that allow it.
- **Test:** `tests/touch.test.mjs`; fails without the fix.

### QA-04: Zen or dungeon enemies can load outside the room from a damaged save
- **Category:** save integrity, collision. **Severity:** Low. **Status:** fixed and verified
- **System:** resuming a fight
- **Steps:** save in Zen's room, change the boss `y` in the saved data to `1000000000000`, and continue. The same works for enemies in a dungeon room.
- **Expected:** they stand inside the room.
- **Actual:** they stood unreachably far away, so the fight could not be won.
- **Cause:** any number was accepted as a position. The open map already corrected this.
- **Files:** `states/BossRoomState.js`, `states/DungeonState.js`
- **Evidence:** bot run `saves 5098` reported "boss outside the map" before the fix
- **Fix:** both are moved back inside after loading.
- **Tests:** one each in `tests/robust.test.mjs` and `tests/dungeon.test.mjs`; both fail without the fix. Normal play cannot cause this.

### QA-05: A second tab overwrites newer progress
- **Category:** save integrity. **Severity:** Medium. **Status:** fixed and verified
- **System:** saving
- **Steps:** open the game in two tabs and continue the same save in both. Play to level 40 in one. Let the other, still at level 7, save by itself.
- **Expected:** newer progress is never lost silently.
- **Actual:** the save holds level 7.
- **Cause:** each tab writes its own state and never checks whether the save changed.
- **Files:** `systems/SaveSystem.js`, `Game.js`, `ui/OtherTab.js`
- **Evidence:** `node tools/qa/storage.mjs` keeps the newer level after the fix
- **Fix:** the tab that opened the save last owns it. The older one stops, shows "This save is open in another tab" and can no longer write to it. Play here loads the newest save and stops the other tab.
- **Tests:** four in `tests/saves.test.mjs`, one by finger in `tests/touchScreens.test.mjs`, and the check above in Chrome.

### QA-06: 19 items are smaller than the phone size rules
- **Category:** phone interface. **Severity:** Low. **Status:** fixed and verified
- **System:** ten screens. The rule is 60 px for buttons and 19.4 px for texts.
- **Steps:** run the phone size check listed at the end.
- **Expected:** nothing below the limits.
- **Actual:**

| Screen | Too small |
|---|---|
| Settings | 2 buttons, 48x48 |
| Class Select | "Titan Warden", 16.6 px |
| Class page | 8 path points, 32x32 and 32x14 |
| Titles | 1 row, 825x47 |
| Companion | 1 row, 543x21 |
| Reaper skills, notes and combos | "Bandage Notes" tile, 18 px (one on each screen) |
| Blessings | "New", 18.2 px |
| Glossary | 2 links, 39x28 and 41x28 |

- **Cause:** these parts were not enlarged with the other phone sizes.
- **File:** `data/phoneSizes.js` and each screen's own drawing code
- **Evidence:** output of the phone size check
- **Fix:** bigger mute buttons, class name, blessing note and two-line tile names. The class points and the bond bar take a tap in the area a finger needs. The glossary links and the title row already did: a finger beside them picks them, and the title row was only cut by the page edge. The check now tests that instead of the drawn size alone.
- **Test:** the size check finds nothing at both phone sizes; three tests in `tests/phoneSizes.test.mjs` fail without the fix.

### QA-07: The first pause after loading freezes briefly
- **Category:** performance. **Severity:** Low. **Status:** not seen anymore
- **System:** pause menu
- **Steps:** load a save and press Escape.
- **Expected:** no visible hitch.
- **Actual:** one frame of 128 ms after normal loading, and up to about 0.2 s when the loading screen is skipped. Every later pause took 6 ms. Two presses inside the freeze count as one.
- **Probable cause:** the pause menu is drawn for the first time. Not traced further.
- **File:** `ui/` pause menu, opened from `states/CombatState.js`
- **Evidence:** frame times, and a log of 22 key presses giving 21 pause changes the first time and 22 of 22 in every later round
- **Suggested fix:** draw the pause menu once during loading.
- **2026-12-29:** with the processor slowed to a quarter, the first pause took 38 ms and the next 13 ms. The only first opening still felt was the world map, with one frame of about 0.2 s.

### QA-08: Very large crowds are slow on weak devices
- **Category:** performance. **Severity:** Informational. **Status:** open
- **Steps:** put 150 enemies on the screen with the processor slowed to a quarter. Normal play does not reach this.
- **Expected:** 60 frames per second.
- **Actual:** 31 frames per second, with 1% of frames at 306 ms or more. With 60 enemies it is 87.
- **Probable cause:** drawing and updating every enemy each frame.
- **Evidence:** `node tools/qa/speed.mjs 1,4`
- **Suggested fix:** none until a real phone shows a problem.

### QA-09: The phone notice and title could overlap in dungeons
- **Category:** interface. **Severity:** Low. **Status:** fixed and verified together with QA-02
- **Steps:** on a phone, earn a title while a dungeon room banner is showing.
- **Expected:** both can be read.
- **Actual:** same cause as QA-02, with the dungeon's own banner.
- **File:** `states/DungeonState.js`
- **Evidence:** found by reading the code while fixing QA-02, then confirmed by the test; not photographed
- **Test:** `tests/phoneSizes.test.mjs`; fails without the fix.

### QA-10: The first tip covers the player on a 16:9 phone
- **Category:** phone interface. **Severity:** Low. **Status:** fixed and verified
- **Steps:** start a new game on a phone or tablet with a 16:9 screen.
- **Expected:** the tip stands beside the player it points at.
- **Actual:** the card was too wide for either side and lay on top of the player. The stun tip did the same.
- **File:** `data/phoneSizes.js`
- **Fix:** the card is 500 px wide on phones. None of the 64 tips covers its target at either phone size.
- **Test:** `tests/phoneSizes.test.mjs`; fails without the fix.

### QA-11: The story line on the victory screen is hard to read
- **Category:** interface. **Severity:** Low. **Status:** fixed and verified
- **Actual:** pale gold text on parchment.
- **Files:** `states/EndState.js`, `data/config.js`
- **Fix:** the darker gold of the class cards, for this line and the hint.
- **Test:** `tests/phoneSizes.test.mjs` checks the contrast.

### QA-12: Paper creases run through the text of the Bandage Notes
- **Category:** interface. **Severity:** Low. **Status:** fixed and verified
- **Actual:** a dark crease crossed the first lines of the Combos page like a strike-through.
- **Files:** `scroll/ScrollPaper.js`, `data/reaper/scroll.js`
- **Fix:** softer creases. Checked in screenshots.

## Findings by area

- **Collision and maps:** no closed pockets on any map. All 45, 93 and 229 checked places can be reached, and none of 12,000 random drops stayed inside rock. Only QA-04 touched positions.
- **Speed (Chrome, 180 Hz):** 148 to 180 frames per second at normal speed, with up to 150 enemies. Slowed to a quarter: calm 164, 20 enemies 157, 60 enemies 87, Zen 180.
- **Speed on an emulated phone:** the Kiyo fight runs at 143 frames per second slowed to a quarter and 141 slowed to a sixth. The installed app opens without internet in about 0.4 s, and 1.6 s slowed to a sixth.
- **Memory:** no leak found. Repeating the same fight 78 to 174 times changed memory by -0.035 to +0.027 MB per fight, and listeners stayed the same.
- **Interface:** no overlapping or cut text in either wording, on a computer or phone size, other than QA-02 and QA-09.
- **Saving:** reloads, damaged data, blocked storage and full storage are handled. With full storage the last good save is kept, and saving works again once there is room.
- **Compatibility:** Chrome and Edge passed, at sizes from 640x360 to 3440x1440. Phones and a tablet were emulated only.

## False alarms

- **Ronin outside Zen's room:** the bot had moved the player during the Flicker scene. 240 normal uses at walls and corners all ended inside.
- **20 failures in the `extremes` runs:** the bot did not handle the end screen.
- **Lost Escape presses:** explained by the first-pause freeze in QA-07. The live test now pauses once before pressing quickly.

## Not executed (blocked)

| Test | Why | How to do it by hand |
|---|---|---|
| Firefox | not installed | Start a new game, fight, pause, reload, continue. Use one 3D ultimate. Look for errors in the console (F12). |
| Real Android phone | no device | Install from the link and play 15 minutes with thumbs only. Lock the screen mid-fight and come back. Check that small buttons are easy to hit. |
| iPhone and Safari | no device | Add to Home Screen, then the same as Android. Check that sound starts after the first tap. |
| Speed on a real phone's graphics chip | emulation cannot measure it | Use every kind of 3D ultimate and watch for stutter and heat. |
| Fullscreen | refused by a browser without a window | Settings: turn it on and off, and leave it with Escape during a fight. The game must pause. |
| How sounds feel | needs ears | Fight with several enemies, use an ultimate, and listen for harsh, missing or too loud sounds. |

## Remaining risks

- Real phones are the largest gap: touch comfort, speed and Safari are all untested.
- Bots check rules such as "nothing is stuck or outside". They cannot judge difficulty, clarity or fun.

## Overall assessment

The game is stable on Chrome and Edge. Play on one Android phone and one iPhone before a wide release.

## Run it again

| Command | What it does |
|---|---|
| `node tools/check.mjs` | rules and all tests |
| `node tools/qa/suite.mjs` | all tests in parallel, faster (159 s) |
| `node tools/qa/hunt.mjs --seconds=50 --seed=1` | random bots; use a new seed each time |
| `node tools/qa/hunt.mjs --plans=memories,quests,echoes,items,upgrades,trip,glitches --coverage=1` | bots that misuse story scenes, quests, items, upgrades, the world trip and the browser; `--coverage=1` lists the scenes they reached |
| `node tools/qa/hunt.mjs --class=dagger --seed=1` | the same with one class in every run |
| `node tools/qa/hunt.mjs --plans=domain --place=zen` | the Assassin with Nowhere to Run, chain and doubles; place: map, crowd, zen, dungeon, arena or lake |
| `node tools/qa/hunt.mjs --plans=yori --coverage=1` | Yori with every class: his blades, HP marks, ultimate and the camera |
| `node tools/qa/replay.mjs <plan> <seed>` | replays one bot run |
| `node tools/qa/live.mjs <folder>` | real input in Chrome, Edge and emulated phones |
| `node tools/qa/storage.mjs` | full storage, two tabs, fullscreen |
| `node tools/qa/offline.mjs` | release build, offline play, download page |
| `node tools/qa/terrain.mjs` | reachable ground on every map |
| `node tools/shot.mjs tools/qa/texts.mjs <folder>` | overlapping and cut text; add `--phone=1560x720x90` for phones |
| `node tools/qa/leaks.mjs 50 fight:0` | memory |
| `node tools/shot.mjs tools/qa/descriptions.mjs <folder>` | every class and skill description fits its box |
| `node tools/qa/speed.mjs 1,4` | speed, normal and slowed |
| `node tools/qa/frames.mjs` | time per frame in every kind of scene; add `--software` for a computer without a graphics chip |
| `node tools/qa/drawCost.mjs` | time of each drawn part |
| `node tools/qa/rates.mjs` | every frame rate choice in the real game, normal and slowed |
| `LIST=9 node tools/shot.mjs tools/scenes/phone.mjs <folder> --phone=1280x720x0` | phone sizes |

Bot seeds only replay the same way while the bot and the game stay unchanged.

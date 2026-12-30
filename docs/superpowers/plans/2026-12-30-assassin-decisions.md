# Assassin: decisions made while building

The spec (`docs/specs/assassin.md`) and the plan left these open. Each line says what was decided, why, and what it costs if it was wrong. All of them can still be changed.

## General

- work in the user's own folder on branch v1.0.13, no worktree — the user tests there after every part — cost if wrong: files must be moved to another branch
- no commits by tasks — the user decides about commits (plan, CLAUDE.md) — cost if wrong: none
- stop after Task 8 (end of Part 1) — the user approves every part — cost if wrong: none
- user asked on 2026-12-30 for a text display when a combo is finished, like the other special classes; spec §7 and plan Tasks 7 and 15 changed — cost if wrong: small
- the user on 2026-12-30: "finish all remaining parts in one go, tell me how to test after" — this replaces "stop after Task 8" and "wait for approval after each part"; Tasks 4 to 20 are built without a stop, the test guide comes at the end; still no commit and no push unless asked — cost if wrong: none

## Task 1

- "behind" is the back of the enemy, away from where it faces (target.angle), not simply the far side — a stunned or attacking enemy is then really hit from behind — cost if wrong: one line in Footwork.behind
- water only stops a step when neither the player nor the target stands in it, otherwise nobody could follow an enemy (or Kiyo) into water — cost if wrong: one line in Footwork.wades
- with no enemy near, a click steps 46 px forward and cuts the air — spec is silent — cost if wrong: one number
- camera: a new Player.viewPoint; in rooms that already lean toward a boss only the 14 px limit applies, not the middle — cost if wrong: small
- strikeTarget, slash and later helpers also take clock and world — needed by CombatSystem — cost if wrong: none

## Task 2

- the 0.2s hold of Black Bolt is a real pause for everybody (like the Reaper's eye), so it costs no fight time; the picture of it comes in part 3 — cost if wrong: Black Bolt gets 0.2s slower
- a heavy without a target in reach flies ahead (120, 70 per crossing, 240 px) and still spends the links — spec: letting go spends — cost if wrong: small
- one more file, entities/dagger/BoltRush.js, for the crossings of the heavy — keeps DaggerPlayer small — cost if wrong: none

## Task 3

- the guard's window of 0.35s is the game's own CONFIG.defend.stanceDuration, so DAGGER_GUARD has no second copy — cost if wrong: none
- the throw starts the 2s again, so the second click is not lost at the last moment — spec: "the next two clicks change for 2s" — cost if wrong: one line
- a plain parry or dodge never replaces a waiting perfect one, it only renews its time — otherwise a harmless normal hit would take a x2.5 away — cost if wrong: one line
- the parry itself deals no damage (spec lists none); the other two special classes deal 1 — cost if wrong: one number, balance checked in Task 8
- with nobody within 340 px a follow-up waits and the click is a normal one — cost if wrong: small
- a shadow only hits the target, within 200 px of the place it was left — cost if wrong: one number

## Task 4

- the untouched fights were recorded once with 21 fights of 60s (.superpowers trace.mjs); a recording inside the repo would break with every later change of a boss — the comparison is done by script, the lasting test compares quarry with the player instead — cost if wrong: small
- the recorder kept only 14 enemies, so five types were missing; it now keeps all, 24 fights, same result twice and the same as the last commit (f709d31) — cost if wrong: none
- quarry(world) itself fixes its choice while an attack runs (Enemy.aimedAt, marked at the start and the end of every update); markQuarry has no other callers — cost if wrong: none
- Pash's Storm, a returning fist, Kiyo's dive and the reach of his tail aim at the quarry too, although the plan's table does not list them — spec: bosses fall for it with normal, red and gold attacks — cost if wrong: one line each
- the vanishing stun uses applyStagger, so it also works in the middle of a boss combo; it skips enemies who charge a blue attack (they ignore the clone) and who are under ground — cost if wrong: one line
- after a dash the clone appears where the dash began, after a parry where the player stands; it walks at 330 px/s to its own side of the target — spec is silent — cost if wrong: two numbers
- a forced clone while one is still out renews its 4s instead of adding one — cost if wrong: small
- clones and their rest are saved inside player.saveOwn, not as a buff, because a buff holds only one place — cost if wrong: none

## Task 5

- Shackle has its own `use` instead of the one of ClassSkill — the shared one refuses while the player is in a forced dash, and the Assassin's own steps are such dashes, so E would fail in the middle of a click — cost if wrong: E answers during steps although it should not.
- E slips away from a red or gold attack only if the attacker is within 340 px and could be chained; the locked enemy first, otherwise the one that hits soonest — the spec says "an attack is coming", not whose — cost if wrong: E chains another enemy than the player looked at.
- a chain on an enemy that dives, leaves or cannot be hit is gone, without the cooldown back; Long Chain carries over only a death — spec: "if the enemy is gone, the chain is gone" — cost if wrong: a wasted E against diving enemies.
- after a slip the player is safe for 0.4s and the glide behind the enemy takes 0.1s — the spec gives no number; it is the same length as after a parry — cost if wrong: one number in data/dagger/paths.js.
- the picture for the 0.42s pause (cinematics/casts/ShackleCast.js) and ChainLine were made now instead of in Tasks 9 and 14 — every class skill needs one or the pause cannot start — cost if wrong: none.

## Task 6

- the plan's Enemy.hold/release are called pin/unpin (getter held), because every boss already has a number called hold — cost if wrong: names only.
- Enemy.tick picks endure (held) or update; the two callers use tick, so no enemy class needs its own check — cost if wrong: none.
- the domain sorts everybody after all movement of a tick (new Player.settle, called by CombatState): held inside, pushed to the edge outside, shots removed. Projectile.js did not need a change — cost if wrong: none.
- an enemy that dives outside and comes up inside is held too ("who comes up inside is held at once") — cost if wrong: one line.
- Q during one of their own steps or a flash is remembered for 0.4s instead of refused — cost if wrong: small.
- cuts in the domain strike from behind the enemy, so a shield or Matt's bark never stops them ("they come from every side") — cost if wrong: one line.
- a chain that is out when the domain opens goes on with its time and is not paused; E makes cuts meanwhile — spec: "In the domain, E is the chain cut instead" — cost if wrong: a chain is lost.
- the domain also closes when an enemy that cannot die (Kiyo, Zen in the last fight) reaches his least HP, so their end scenes start at once — cost if wrong: they start up to 6s later.

## Task 7

- extra clicks before a row do not spoil it: the marks always show the longest beginning of a row that was typed last, so L L L L E still ends Thousand Cuts — spec: "a wrong order costs nothing"; with fixed blocks of four nobody could see where a row starts — cost if wrong: rows get a little easier; one method in DomainRow.
- up to three presses wait and a newer one replaces the last, so a row typed quickly is played out and mashing never builds a long queue — spec only says one cut every 0.24s — cost if wrong: one number.
- attack in the domain counts when it is let go (as outside), because holding charges the heavy attack; E pressed meanwhile waits for it, so the order stays the order of the presses — cost if wrong: small.
- Q goes before clicks that wait when the bar is full, and a Q that waits when time runs out still fires — spec: "a press during a cut is remembered", "Last Link just before the end" — cost if wrong: small.
- a finisher has no extra shadow and gives no 7%; the finished combo itself fills the bar or gives a link — the spec lists only the finisher's damage — cost if wrong: one line.
- the tests are in their own file tests/daggerRows.test.mjs, so both files can run side by side — cost if wrong: none.

## Task 8

- numbers changed after two rounds of real bots (first numbers gave 112/133/164% for Umbra and bosses died within one domain): clicks 0.55/0.55/0.55/1 → 0.4/0.4/0.4/0.7, perfect follow-up 2.5 → 3, Heavier Sky 4.4 → 4, clone strike 0.15 → 0.2, domain cut 0.7 → 0.6, Last Link 10/11/13/16 → 9/10/12/14, share for others 0.3 → 0.5. Now 91/114/143% for Umbra — the plan's step 4 allows it, only what everybody does went down and only perfect timing went up — cost if wrong: numbers in data/dagger, spec §12 and tests.
- mastered stays at 116 to 127% on the steps before level 50 (goal 130) — the chain and the domain reward mastery and come later; pushing perfect follow-ups further would make boss fights too short; the Ronin has 120% there too — cost if wrong: one number.
- five enemies end at 65/76/78% instead of the model's 59/79/96% — the class is for single targets by the user's wish; others now take half of clicks and heavies — cost if wrong: one number.
- the mastered bot plays combos until the last moment (five) instead of stopping after three, because stopping early is worse play — cost if wrong: mastered would read a little lower.
- slipping through an attack with E is not part of the duel, only of the boss fights, because the duel's dummy never winds up — cost if wrong: mastered is a little higher than the table says.
- the full suite runs through a runner in the workspace that starts each test file on its own (same files, same tests, same rules as tools/check.mjs) and in the background on a copy — the user asked for faster commands — cost if wrong: none, check.mjs itself runs once more at the end.

## Task 9

- Umbra's wings are drawn now (cinematics/dagger/UmbraWings.js) instead of in Task 16 — the body and the test "no wings outside the ultimates" need them — cost if wrong: one small file moves to another part.
- data/dagger/effects.js starts now with the numbers of a bolt, and FlameTongue, BurningScarf, HandChain and IdleSpark are files of their own — one class per file, and the body needs bolts before Task 11 — cost if wrong: none for the player.
- the glow of a bolt is #8fd2ff, not the #4f9dff of the drawing — spec §10 wants the edge #8fd2ff or lighter, so it never looks like the blue warning — cost if wrong: bolts look a little paler than in the drawing.
- no shadow on the ground under the body, although the drawing had one — no other class has one in the game — cost if wrong: one ellipse to add.
- during clicks and follow-ups the body turns with the target instead of keeping its direction — it moves around the enemy while it strikes — cost if wrong: one setting in the motion data.
- when the Assassin dies, the shadow flame goes out and both daggers hang down — the plan asks for a death pose and the drawing has none — cost if wrong: one pose.
- tools/scenes/calm.mjs measures all three special classes in the same way in the real game, instead of comparing with the old number 309 — the old script measured from a different picture. Result per picture: Assassin 144, 178, 210, 265 (first step to Umbra), Ronin 128, 89, 109, 278, Reaper 508, 457, 406, 625 — cost if wrong: the class is a little livelier than planned; every step stays below the last step of the Ronin and all steps of the Reaper.

## Task 10

- the flame's shading and motion live in the shared hero shaders behind settings that are 0 for everybody else, instead of a program of its own — six pictures draw the hero with one program each — cost if wrong: none seen; with fixed random numbers the Reaper is pixel-identical before and after, the Ronin differs in one pixel by one level.
- extra files flame.js, Turn.js and LinkChain.js, and the tests are in their own file tests/daggerSolid.test.mjs — the chain is needed again by the Shackle and both scenes — cost if wrong: none.
- in 3D the eyes are real shapes instead of paint on the ball, and Umbra has an outline of her own — painted eyes were stretched to long streaks — cost if wrong: one setting.
- in scenes that do not know the bar the hair shows 60% of it — it has to have some length there — cost if wrong: one number.
- pictures were taken with a turntable in the workspace and in the real scenes (Worldfall, the ending, both scenes of Master Pash, Moonless Night, Agony Divine) instead of tools/ultimates — cost if wrong: none.

## Task 11

- the look and sound tests live in their own file tests/daggerEffects.test.mjs — the plan named no file and dagger.test.mjs was already long — cost if wrong: one file to merge.
- four more effect files than planned (DaggerArt, BoltFlash, Wisps, ThrownChain) — one class per file is a project rule — cost if wrong: none for the player.
- close thunder reuses recordings already in the project (moonBolt, thunderCrack), only chains and sparks are new CC0 recordings taken from Freesound's public previews — no account needed and the licence is the same — cost if wrong: the clips would have to be exchanged for the full-quality files.
- colors keep a distance of 60 from the blue warning in effect files and 45 in the look files — the approved hair color #4c8fee is 52 away — cost if wrong: the hair has to get lighter.
- while a blue attack charges, the pale cuts are dimmed too, not only lightning and shadows — one rule for everything the class draws — cost if wrong: cuts are harder to see for that second.
- Black Bolt darkens the picture for a moment instead of a white flash — the spec allows at most 3 full flashes per second and a dark frame counts for less — cost if wrong: it feels a little less bright.
- no lane is drawn for a heavy without a link — the unloaded heavy doesn't travel, so a lane would promise a jump — cost if wrong: one more preview to add.
- the sounds were only measured (loudness against the Ronin's and the Reaper's), nobody judged them by ear — I can't listen — cost if wrong: single sounds need changes after the playtest.

## Task 12

- the text tests are in their own file (daggerTexts.test.mjs), and their failing run was not executed separately before the texts were written — they only compare finished texts — cost if wrong: one of them might check too little.
- Shackle's text no longer tells that the last second hits harder, the minor upgrade Clean Break does — spec §13 keeps it a secret, but an upgrade has to say what it changes — cost if wrong: one sentence.
- Last Link has its own tab at the Umbra step ("Second ultimate") and the ultimate's text names it — otherwise nobody would press Q twice — cost if wrong: one entry less.
- the guide book exists already, empty, because `ownGuide` needs one — filled in Task 18 — cost if wrong: none.
- the stat bars on Class Select compare only classes that are shown — otherwise a hidden class shortens the others' speed bars in a released game — cost if wrong: one line.
- three status icons (Second Shadow, Live Wire, Nowhere to Run) — every other class shows its running effects there — cost if wrong: three entries less.
- the weapon is called "Dagger" in the list, not "Chain Daggers" — the longer name was too small to read on a phone — cost if wrong: one word.
- hits on Kiyo's body count as hits on the target, not on "others" — the body is the same boss; otherwise the class would do a quarter instead of half — cost if wrong: two short conditions.
- until the ultimate has its scenes, five tests over all ultimates skip it (`ultimate.solid && !ultimate.scene` in audio, solid.mjs, ultimates; `.solid` in ultimates3d "loading draws the HUD") — PUT BACK in Tasks 16/17 — cost if wrong: untested scenes.

## Task 13

- "the clone's own warning ring" needs no extra drawing — rings and areas belong to the attacking enemy and already turn toward the clone; a test proves it for normal, red and gold — cost if wrong: one more marker.
- Zen's gold slow motion still starts when the clone is the target but the player also stands in the hit area — then the player really is in danger — cost if wrong: one condition.
- clones stay during the player's own ultimate — the fight stands still meanwhile, and taking them away would cost their time; they go at death, on leaving, in a village and when the weapon is laid down — cost if wrong: one line.

## Task 14

- the chain ends in an open clasp under the enemy instead of a third dagger — the player keeps both daggers in hand while clicking, and a closed ring around the enemy is forbidden — cost if wrong: one drawing.
- the touch test for the second press passed before anything was built (Shackle is not an aimed skill); it stays as a guard — cost if wrong: none.
- when the chain runs out without a Snap its links fall with a dull rattle (not in the spec) — otherwise the lost hit would go unnoticed — cost if wrong: one sound and one short effect.
- Live Wire's sparks appear only while running and not with Reduced Flashes — standing still must stay calm — cost if wrong: one condition.

## Task 15

- the gray outside is drawn over enemies out there too, after the labels — so they clearly do not count, and the dark blue ground is the only colored place — cost if wrong: the order of two draw calls.
- a chain at the edge fades to 30% when an enemy stands near it — nothing may cover a target — cost if wrong: one number.
- inside the domain the combo name stands beside the enemy, not beside the player as in the plan of the other classes (spec §7), and avoids the player too — cost if wrong: one condition.
- the player fades to 34% at each cut and back within 0.2s instead of being gone for the whole domain (spec: "only a shadow") — a player who sees nobody feels lost — cost if wrong: one number.
- the world outside goes quiet through a general stepBack() of the audio system that every class could use — cost if wrong: one method.

## Task 16

- the 2D scenes use sound cues like every other 2D ultimate; the score file lastLinkScore.js of the plan comes with the 3D scene (Task 17), because only 3D scenes play scores — cost if wrong: one file earlier.
- both scenes are drawn inside the fight's own picture (real enemies, real ground, the real domain) instead of on a separate stage — the domain has to look the same before and after — cost if wrong: two scene files.
- Last Link spends the links at the hit, not at the button — a save or a closed page in the middle loses nothing — cost if wrong: one line.
- "the same fight" for the short version means less than 8s without combat; a boss starts anew (spec gives no number) — cost if wrong: one number.
- shadows that would stand on the player step aside, and the glass breaks into uneven pieces instead of even rings — cost if wrong: numbers in data/dagger/scenes.js.
- SceneCamera.js was taken out of UltimateCinematic.js and is shared by all 2D ultimates; they behave as before (all their tests pass) — cost if wrong: one file moved back.

## Task 17

- the scarf of the 3D model is wound in three crossing layers instead of one ring — from the front the single ring looked like a mouth — cost if wrong: only the look of the 3D model
- Last Link in 3D ends at 4.95s, not at the full 5.03s — the glass is gone by then — cost if wrong: one number in data/dagger/solid.js
- the twelve shadows are fixed statues in 3D (hair still flickers) — rebuilding them cost twice the frame time of Moonless Night — cost if wrong: they look stiffer than the player
- only Last Link has a score of its own; Nowhere to Run in 3D uses its normal sounds at the same beats — spec §11 names only Last Link — cost if wrong: a second score file
- the short Nowhere to Run always plays in 2D, also with Cinematics on 3D — spec §9 — cost if wrong: one line in NowhereScene

## Task 18

- chapters open with their class step like in the other two books, and "found by doing the thing once" became the goal of each chapter (count 1) — the two existing guides forbid chapters that need something done first — cost if wrong: chapters would have to open one by one
- the five secrets are extra last pages that appear when the goal is done — spec §13 calls them secrets and says the guide tells them — cost if wrong: remove `secret: true` from the data and they show at once
- the combo page has five combos (Backstab, Reel In, three rows); the bolts have their own chapter — a bolt is one button, not a combo — cost if wrong: one more entry
- totals count the perfect version of the two answers, own minors and the 20% of the domain, never the bonus against wounded enemies — same rule as the Reaper's page — cost if wrong: other numbers on the page
- the training dummy can no longer die (leastHp 1 in data/katana/yard.js), for every class — Last Link killed it and the yard stood empty — cost if wrong: none seen, dummy healed every step before

## Task 19

- loading holds enemies up to 24 px past the edge (reloadSlack) — an enemy takes one step before the domain is open again — cost if wrong: one number in data/dagger/final.js
- a domain whose last living enemy is not part of a save (quest raiders, called dungeon helpers) ends after loading — these enemies never come back after loading in the game — cost if wrong: the ultimate is lost in that rare case
- the hunt got its own plan "domain" and --place=<map|crowd|zen|dungeon|arena|lake> beside --class — the normal bots rarely open the domain — cost if wrong: test tool only

## Task 20

- an enemy that sidesteps a heavy costs the spent links — it is the rule for every class, and the Ronin loses his moon the same way — cost if wrong: one condition in onHeavyRelease
- the name of a finished combo stands above the damage numbers instead of right above the target, and moves beside or below it when there is no room — found in real phone pictures, where the heal button and the numbers covered it — cost if wrong: one number in data/dagger/signs.js
- a small try-out page (`tools/try/index.html`) starts the real game at any step of any special class on a copy of the saves — leveling to 75 by hand only to test would take hours — cost if wrong: one folder in `tools/`

## After the review

- a dash during Spark or Surge ends the player's own crossing, and the cuts already paid for still land on the target — a good reaction must not cost links — cost if wrong: leave() in BoltRush.js
- a dash during Black Bolt comes right after the landing (at most 0.12s), because nothing can hurt until then — cost if wrong: one condition
- chain, throw and Snap reach over rocks and trees, the player himself never moves through them — the target lock of every class works the same way — cost if wrong: one line-of-sight check in Shackle.reaches
- a charge let go during the opening scene goes off when the domain opens, and other presses during the scene do nothing — as with every other ultimate — cost if wrong: small

## Small things left as they are

- a hand-damaged save can place an enemy one pixel outside the map until it moves; older than this class (hunt saves:20017)
- directly at a wall, the first click against a smaller enemy at the same wall can stay put and miss; the next one hits
- a hand-damaged save with a huge attack cooldown locks attacks; true for every class and older than this one

## After the first playtest

- the Shackle mini ultimate plays every time a red or gold attack is slipped, stops the game clock, and gives the same results when it is cut short — cost if wrong: numbers in data/dagger/slip.js
- a double answers Black Bolt with 25%, others in its way take 40% of that, and never inside Nowhere to Run — the ultimates were left untouched — cost if wrong: `echo` in data/dagger/paths.js
- rank A gates open from level 70 and rank S from 80, and a dropped key whose rank is not open yet becomes the next lower one — a level 75 or 90 dungeon is not fair earlier — cost if wrong: `from` in data/dungeons.js
- the story dungeon keeps its own levels — it is not a ranked gate of the map — cost if wrong: one number
- penetration grows by an equal step per level, so it is exactly 30% at level 75 for every class — cost if wrong: one line in StatSystem.js
- two doubles share one close-up and strike together, crossing in an X — two close-ups in a row would stop the game twice for every Black Bolt — cost if wrong: `begin` in DoubleBolt.js
- the player cannot be hurt from their own Black Bolt until 0.25s after the doubles' — the camera is away and warnings can't be seen — cost if wrong: `safe` in data/dagger/paths.js
- decided with the user on 2026-12-30: Last Link ×6, ×8, ×10, ×12, ×15 after 0 to 4 combos, others still ×5, and a Shackle that slips an attack hits for ×2 — so mastery and timing pay more

## Nowhere to Run, part 1 of the better ultimates

- no heavy inside, and a charge held while it opens ends with its links kept — asked for by the user on 2026-12-30
- damage, pace and combos inside are unchanged; only the way they look and move is new — cost if wrong: numbers in data/dagger/domain.js
- the camera rests on the target instead of following each dash — six dashes in 1.5s would shake the whole picture — cost if wrong: `room` in data/dagger/combat.js
- "The Whole Order" now asks for a Black Bolt before going in, with the bar not full again since — it cannot be thrown inside any more — cost if wrong: LinkWatcher.js
- the sign of a combo no longer avoids the player inside, only the enemy — the player changes sides with every attack, and the sign slid across the enemy — cost if wrong: one line in RowSign.js
- 164% when mastered is reported, not changed: the same bot reaches it on the version before this part too
- flashier dashes and heavier thunder inside, asked for by the user after part 1 — still no flash over the whole screen, and only inside Nowhere to Run — cost if wrong: `streak` in data/dagger/place.js, `domainCut` in data/dagger/recordings.js and sounds.js

## Last Link, part 2 of the better ultimates

- 4, 6, 8, 10 or 12 shadows after 0 to 4 combos; fewer combos stop the strikes earlier, so they never reach the fastest ones — cost if wrong: `shadows` in data/dagger/volley.js
- all damage lands with the own cut, except after four combos: 70% with the cut and 30% with the second strike, asked for by the user because two sounds for one hit felt wrong; the second hit does not count again for bosses — titles, blue attacks and boss rules count one ultimate, and a scene cut short gives the same result — cost if wrong: LastLink.js
- the player ends on the far side of the enemy, wherever there is room — the scene shows them crossing, so the fight must agree — cost if wrong: `spot` in LastLink.js
- the split goes for everyone inside, and the domain stays open until the second strike so that both parts get its 20% — cost if wrong: `split` in data/dagger/final.js
- damage numbers are unchanged

- Live Wire, second version (replaces the +100 px/s run): the press still dashes at once and the hold (0.5s since the user's second round, 0.8s before) counts from it, so a tap stays a normal dodge — cost if wrong: `press` in entities/passives/LiveWire.js
- it can only be called outside a fight; enemies cannot see him while it lasts, asked for by the user — bosses, quest attackers and a whistled legend are left out like for the Ronin's Unseen, so no quest gets stuck — cost if wrong: `hides` in entities/passives/LiveWire.js
- the dash cooldown starts when the lightning ends, with both charges used up — cost if wrong: one call in `end`
- Never There covers white attacks only, starts at the second cut, and rests 3s per boss — otherwise plain clicking would beat a boss's white attacks — cost if wrong: `neverThere` in data/dagger/extras.js
- a miss is not a dodge: no double, no Reel In, no dash back — cost if wrong: one call in entities/passives/NeverThere.js
- the guide immunity lasts 2s after the card closes, and dodges and parries still count — cost if wrong: `immunity` in data/config.js
- every effect that saves from death has its own 2s scene on one base (cinematics/RescueScene.js); Untouchable and the Revive button on the game over screen are left out, since neither stops a deadly hit — cost if wrong: one more scene class

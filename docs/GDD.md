# ZenZone: Only One Walks Out

Game Design Document · Draft 5 · December 25, 2026

*Items marked* ***(proposed)*** *are suggestions not yet confirmed. Items under Open Items still need decisions.*

## 1. Overview

A simple single-player web game with class-based action combat and a level system fed by the exp materials enemies drop. The game uses no sprites: every entity is a geometric shape on an HTML5 Canvas. diep.io is a reference for the shape-based look only; the combat is different.

The title comes from the story: Zen is the boss. The player is locked in a room with him (hence “Zone”) and can only leave after defeating him, so only one walks out. The true ending (§9.4) answers it: two walked out.

**Pillars**

- Readable, timing-based combat built on telegraphed enemy attacks
- Distinct classes with different playstyles, easy to extend
- Steady growth through levels bought with collected materials
- A boss fight that closes each run, with an escalating continue loop

## 2. Gameplay Loop

Play game > choose a class > enter the map > fight enemies > level up > get stronger > enter the boss room > fight the boss > end (continue or end game)

- **Win the boss fight:** Zen falls and a portal opens. On Casual and Challenger the player always moves on to the next world for good, through the trip (§12). After Apex, the last world, the Victory screen offers Stay, Fight Zen again, or End.
- **Lose:** dying anywhere goes to the end screen, which offers Revive or Main Menu. Dying rolls the save slot back to the last checkpoint (see 13), so both options lead to the same place: Revive restarts from it straight away, and Main Menu leaves to the menu, where loading the slot starts from it too.
- **Stay (Apex):** returns the player to the map below the boss entrance, keeping everything.
- **Fight Zen again (Apex):** enters the boss room for a rematch, with the full intro. The result works like any boss fight: winning returns to the Victory screen, losing goes to Defeated.
- **After a win:** the run remembers which difficulties Zen has been beaten at (saved as bossesDefeated). While Zen is beaten at the current difficulty, walking into the boss entrance opens the Victory screen on Apex instead of starting a fight; on Casual and Challenger (saves from before the trip) it starts the trip to the next world, and loading a save that has no saved moment (§13) starts the player just outside the boss room instead of the map center. Revive still starts at the map center. Moving up a difficulty starts with Zen unbeaten there, so the entrance leads to a fight again. End saves and returns to the main menu.
- **Moving on (systems/WorldTrip.js, states/CrossingState.js):** there is no choice and no warning screen, so nobody mistakes the first world for the whole game. Level, stats and materials are kept, HP is filled, the difficulty rises by 1 and is saved before the trip starts, so closing the game during it keeps the new world. The player lands in the middle of the new map, filled with enemies near their level: on Challenger and Apex, Commons and Elites follow the player even at a very low level. After landing, messages say that a Hexa Crystal was gained and what a fall costs there; other map messages wait for them.
- **Finding the others first:** Zen’s entrance stays dim and quiet on Casual until Snow is found (§10.6), and on Challenger until Matt’s keepsake is found, which takes one cleared dungeon (§10.1). The game never calls this a requirement: touching the entrance only gives a hint (data/pathHints.js, systems/PathHint.js). The trip asks for the same, so an older save that already beat Zen gets the hint on the map instead. Apex has no such rule.
- **Boss respawn:** after a victory, the boss respawns each time the player enters the boss room again.

## 3. Game States

| State | Purpose |
| --- | --- |
| Menu | Continue (the save played last), New Game, Saves, Tutorial and Settings, with Patch Notes at the top right |
| Patch Notes | What changed in each version (§12). Opened from the menu, closed with the red X or Esc |
| Class Select | The same layout on a computer and a phone, on one screen without scrolling: the classes in a list on the left, the chosen one large in the middle, a panel on the right and one button below it. A switch above the list shows **Beginner** classes (Swordsman, Archer, Summoner, Mage) or **Advanced** ones (Ronin, Reaper, Assassin); it opens on Beginner, and `group` in each class entry decides. There is room for five classes in a group. Choosing a class only shows it; Choose goes on, and the red X goes back. **About** says what the class focuses on, its guard skill, and five starting stats as bars measured against the best of all classes. Attack and movement speed are words from Very slow to Very fast instead of numbers (data/speedWords.js, ui/SpeedWords.js); the character screen still shows the numbers. **Upgrades** shows each path, what it focuses on and its looks with their levels, both final classes where a path forks, and for a class with one path a list of strengths (`focus.strengths`). A tap on a look puts it on the large character. The texts are the `focus` entries of each class and path, each in a standard and a simple version. Up and down or W and S change the class, and so does a swipe; Enter chooses, Esc goes back |
| Slot Select | The Saves screen: six cards, three in a row, all visible at once. A tap selects a card and the buttons below act on it, so no single tap can start, replace or delete a game. It opens on the save played last. A save can be played at once with Enter the world, or looked at with Open Save Book; an empty slot starts a new game there. For a new game the same screen opens on the first empty slot, and a filled one has Replace this save, which asks first and must be held for 1.5s. Deleted saves lists the last 3 deleted or replaced saves, each with Restore |
| Save Book | An extra page that shows one save without entering it, in the style of the character screen: its pages in a list, the character in the middle, the chosen page on the right, and below them Rename, Copy, Delete (a pop-up names the save, and its button must be held for 1.5s) and Enter the world. Nothing scrolls. Without an empty slot, Copy says why it can't copy |
| Ending | Plays the true ending again from the Memories page and returns there; Esc leaves, Enter skips one scene |
| Memory | Plays one memory of the four friends, The Door or The Night Before (§10.3), then returns to the map or the Save Book. Only a replay can be skipped with Enter; Esc pauses |
| Name Journey | Names a new game before it starts; the old save in a replaced slot is only removed here, on confirm |
| Map | Main play area with enemies and obstacles |
| Boss Room | Locked arena with the boss |
| Dungeon | A chain of rooms behind a gate, on Challenger and Apex (§10.1) |
| Arena | A fight inside Moonglass on Apex (§10.7). The run waits unchanged at the edge of the pool until the player leaves |
| Dying | Plays when player HP reaches 0 on the Map or in the Boss Room: hit-stop and flash, the player breaks into light over a summoning circle and the soul rises in a beam while enemies freeze, enemies move again once it ends, and the End Screen opens 1s later. Input, pause, and the character screen and Journal are blocked. In a tutorial lesson HP refills instead. |
| Crossing | The trip to the next world after beating Zen on Casual or Challenger (§12). No input, cannot be skipped, then opens the Map |
| End Screen | Shows defeat on any difficulty and victory on Apex, with playtime and world; after a win offers Stay, Fight Zen again, or Main Menu, after a loss offers Revive or Main Menu |
| Pause (Esc) | Overlay on the Map and Boss Room that freezes the game: shows the save's name, character, class, level, difficulty and playtime, with Resume, Settings (§12), Tutorial, and Save & Exit. It also opens by itself when the window loses focus during play; scenes and lessons keep running |
| Tutorial Hub | The lessons in three groups, the glossary and the Simple Mode switch, on one screen without scrolling (§12). Opened from the menu, or from the pause menu during a run, which it returns to when closed (the run stays suspended, so a fight, Zen's last wait or the ending goes on from the same moment) |
| Tutorial | Runs one lesson in a practice room, then returns to the hub, the run, or new game setup |
| Training Yard | Practice room of the Moon Scroll, the Bandage Notes and The Loose Link (§12.3), for one chapter at a time. Esc returns to the page and to the same moment of the run |

## 4. Classes

| Class | Weapon | Range | Space key |
| --- | --- | --- | --- |
| Swordsman | Sword | Short (120 px past the body) | Parry (deals damage on success) |
| Archer | Bow and arrows | Long (300 px) | Evade (slows time on success) |
| Summoner | Staff with a bell, and beasts | Medium (210 px) | Evade (slows time on success; beasts are not slowed) |
| Mage | Floating spellbook | Medium (260 px) | Blink (readies the heavy attack and fills the attacker with marks) |
| Ronin | Katana | Short (130 px past the body) | Parry (cuts through the attacker and ends behind them) |
| Reaper | Two-handed scythe | Short (150 px past the body) | Hook (swings the attacker to the other side) |
| Assassin | Two daggers on a chain | Short (90 px past the body, rushes 180 px) | Chain Guard (catches the attack and readies a strike from behind) |

In code and in the rest of this document, the Swordsman is also called melee and the Archer ranged. Saves keep the ids melee, ranged, summon, mage, katana, scythe and dagger. Attack speeds: Swordsman one swing every 0.8s, Archer one arrow every 0.75s, Summoner one bolt every 0.9s, Mage one bolt every 0.8s, Ronin one cut every 0.5s, Reaper one swing every 0.42s, Assassin one cut every 0.36s.

Melee attacks with a sword. The hit area is a 120° arc in front of the player reaching 120 px past the body; the damage sweep crosses it over 0.15s, alternating direction each swing, and each enemy takes damage as the sweep passes over it. The sword itself is drawn only and never changes the hit area, hit detection, damage timing, attack speed, or range. Its parts are sized from the player radius r, each with a 3 px dark outline (#3d4650): a hand (radius 0.28r, the player's blue) at 0.95r from the player's center; a gold (#e0b84c) pommel (radius 0.18r) 0.12r behind the hand; a navy (#2c3a55) grip 0.7r long and 0.22r wide with 3 diagonal wrap lines; a gold crossguard 1.15r wide from 0.7r to 0.9r past the hand; and a blade from 0.9r past the hand to exactly the melee range, 0.55r wide at the base, straight for 70% of its length and then tapering to a point, white on its upper half and steel (#c3ced9) on its lower half, with a 2 px fuller line from 12% to 72% of its length. Each swing (T = the melee attack speed, 0.8s at base) has a strike over 15% of T with ease-in-cubic, timed so the sword crosses the arc center at the middle of the damage sweep; a follow-through over 15% of T that overshoots the arc end by 12°; and a settle over 70% of T with a 4° bounce, after which the sword rests on that side until the next swing. During the strike a 4 px white gleam runs from the blade base to the tip, and a tapered white crescent follows the tip and fades over 0.15s. The full hit area shows as a faint wedge (12% fill, 2 px edge at 30%; config showSwingArea, default on). Each enemy hit throws 5 white-yellow sparks from the contact point, lasting 0.2s. At rest the sword bobs 2 px at 1.2 Hz and sways 3° at 0.6 Hz. While a parry is active, the sword eases over 0.08s into a guard held across the front, perpendicular to the aim and 0.9r ahead of the player; a successful parry flashes it white for 0.1s with sparks at its center. Ranged uses a bow: an arc 26 px from the player's center, 4 px thick, that rotates toward the mouse and bends from 100° at rest to 140° at full draw, with a 2 px string between its tips whose nock point moves back 14 px at full draw, the arrow resting on it. Each attack cycle lasts the attack speed T (0.75s at base): draw for 50% of T, release for 10%, and settle for 40% while the string vibrates and the bow relaxes. The arrow leaves at the end of the draw, toward wherever the player is aiming at that moment. A dash or stagger cancels the draw and fires nothing. The arrow has a 28 × 4 px wooden shaft (darker brown #8d6857 on its upper half, lighter #bd8a59 below), a barbed 9 × 11 px steel head, two swept-back 11 × 5 px feathers and a 2 px nock, all in sage gray (#9cbeaa) with white highlights and a 2 px navy outline (#161c2e), drawn the same for normal and heavy arrows, turned to its direction of travel, with a 5-segment trail lasting 0.15s and 6 sparks lasting 0.2s on a hit; its hitbox is a circle of 8 px radius. It flies at 900 px/s for the first 180 px, then slows at a constant 3240 px/s² over the last 120 px to 180 px/s, fades out over its last 0.1s, and disappears at 300 px. Evade's enemy slow does not affect the player's arrows. A reach indicator shows where the arrow will land (see §12). While the heavy attack is on cooldown, holding left mouse keeps attacking at the attack-speed rate; when it becomes ready while the button is still held, charging starts right after the current attack finishes (§6.2). **Adding a class:** each class is a data entry in data/classes.js (stats, attack settings, space-key skill) plus a small class file, so a new class does not change existing systems.

**Heavy attack:** each class has its own heavy attack, with its cooldown, charge time, range and charge pose in its own heavy entry in data/classes.js (values in config classHeavy). Melee: a heavy dash that pierces through enemies and ends in a 180° sword swing (5.0s cooldown, 0.5s charge, 60–240 px). Ranged: a heavy arrow that pierces every enemy along its 400 px reach (5.0s cooldown, 0.5s charge). Summoner: calls a wolf to the cursor (below). Mage: a burst at the cursor that sets off marks (below). Ronin: one wide cut that spends the moon, without a cooldown (below). See §6.2.

**Summoner:** a bell calls beasts, and they do most of the biting while the player aims, moves and evades. Everything it needs is there from level 1.

- **Bell bolt (left mouse):** ×0.6 every 0.9s, 210 px far, no pierce. The enemy it hits becomes the target of every beast.
- **Call (heavy attack):** 0.5s charge, 5s cooldown, up to 300 px away. A wolf pounces on the cursor for ×0.2 to ×1 with the charge, on every enemy within 100 px, then stays and fights for 4 to 12s. Two wolves at most; a new one replaces the oldest.
- **Wolf:** bites for ×0.45 every 1s.

**Rules for all beasts** (data/beasts.js, systems/BeastSystem.js, entities/beasts/):

- Enemies never attack, notice or bump into beasts, and beasts never push or interrupt an enemy.
- They attack the last enemy a bolt hit, then a boss, then the nearest enemy already fighting. They never wake a sleeping enemy on their own.
- If the player has not attacked for 4s, they stop and come back.
- They stay within 500 px of the player. One that is stuck or too far away fades and reappears beside them.
- Bites are their own attack type (beast), use the player's stats and fill the ultimate. A Shieldbearer's shield stops them from the front. Pounces and slams from the heavy attack count as heavy, so clever enemies may sidestep them; the wolf stays either way.
- Six at once at most. Beasts and their time left are part of the saved moment. They leave when the player falls, changes area or lays the weapon down (§9.4).

**Mage:** set up, then set off. The normal attack puts an element on an enemy, and the heavy attack sets it off. The full design is in docs/specs/mage.md. Numbers are in data/mage/, code in entities/mage/, systems/ElementSystem.js and effects/mage/.

- **Page bolt (left mouse):** ×1 every 0.8s, 260 px far, no pierce. Each hit leaves a mark, 3 at most, for 4s. A new one restarts the time.
- **Arcane Burst (heavy attack):** 0.5s charge, 4s cooldown, at the cursor up to 300 px away, 100 px around it. ×0.3 to ×0.8 with the charge, plus ×0.55 for each mark, which it uses up.
- **Blink (Space):** §6.2. The burst is ready at once and the attacker holds 3 marks.
- **The paths change the elements:** each has one element on the normal attack and one on the heavy attack, so no key switches between them.

  | | Fire + Lightning | Water + Ice |
  |---|---|---|
  | Normal attack | ×0.85 and 1 burn, 3 at most, for 3s. Each burn deals ×0.1 per second | ×0.95 and 1 soak, 3 at most, for 4s. Each soak slows movement by 10% |
  | Heavy attack | Up to ×1 within 100 px. Burning enemies explode: ×0.6 per burn to them, ×0.25 per burn to others within 90 px. It then jumps to up to 4 more burning enemies, each within 220 px of the last | Up to ×1 within 110 px. Soaked enemies freeze for 0.5s per soak. The ice stays 0.7s longer |

**Rules for all elements** (data/mage/elements.js, systems/ElementSystem.js):

- One small sign per stack circles the enemy. Fire is orange with dark smoke, never pure red or gold.
- Burning is its own attack type (burn), and so are explosions (burst). Neither breaks a blue attack, shatters ice or sets off another explosion. Explosions of the same moment are one hit per enemy.
- An enemy in ice takes no new soaks. After thawing it cannot be held still again for 4s, but the ice still forms and shatters for full damage.
- Bosses are held half as long, and not again for 10s. The half does not add to Zen's own half. Freezing never stops a blue attack.
- An enemy that avoids the heavy attack keeps its stacks and, when soaked, its slow.
- Stacks, the slow of soaks, the fire wall and the whirlpool are part of the saved moment. They end when the player falls, changes area or path, or lays the weapon down (§9.4).

**Ronin:** a fast katana fighter with low HP. Good timing fills a small moon, and one draw spends it on everything nearby. It rewards skill more than any other class: measured against one enemy, a Blademaster with all minors deals about 91% of a normal class's damage when played badly, 103% when played decently and 149% when mastered; against five it is 94%, 106% and 151%. A mastered Kensei reaches 149% and 144% (`node tools/balance.mjs levels`). The full design is in docs/specs/ronin.md. Numbers are in data/katana/, code in entities/KatanaPlayer.js, entities/katana/ and effects/katana/.

- **The moon (entities/katana/Moon.js)** holds 6 points: a crescent at 2, a half moon at 4, a full moon at 6. It hangs beside the player, not in the HUD. It never fades with time, is part of the saved moment and empties on death.
- **The finished Flicker combo is named (effects/katana/MoonComboSign.js, data/katana/signs.js):** when the last Flicker lands after a Moon Draw gave a use back, *Flicker Combo!* appears beside the Ronin on a pale crescent cut for about a second, with a rising run of bells over a ringing blade. It waits until the Flicker scene is over, and like the Reaper's signs it moves to a side where it covers no enemy, name or HP bar. Running out of Flickers without that Moon Draw names nothing.
- **A full moon is noticed without looking at it (MOON.light in data/katana/moon.js, effects/katana/MoonLight.js):** when it fills, a pale ring sweeps 200 px over the ground in 0.4s, below the enemies, and a faint pool of light stays under the Ronin. While it is full the blade glows, every cut is wider and brighter (the reach is the same) and rings a quiet bell. The light drops to 35% while a red or gold warning shows. There is no text, flash or slow motion.

  | Event | Moon |
  |---|---|
  | The third or the fourth cut hits | +1 each, however many enemies it hits |
  | Flicker hits | +2, once per use |
  | Perfect dodge of a red or gold attack | +2 |
  | Parry, perfect parry | +2, +4 |
  | Hit by red, hit by gold | −2, emptied |
  | Hit by a normal or blue attack | No change |

- **Four cuts (left mouse):** ×0.65, ×0.65, ×0.65 and ×1. The first three reach 130 px in a 140° arc, the fourth 150 px all around. Each steps 18 px forward and stops at an enemy's edge. A pause of 1.2s starts the chain over; a dash does not.
- **Dash cut:** the first attack within 1s after a perfect dodge rushes up to 200 px to the enemy for ×1 and keeps the chain going.
- **Moon Draw (heavy attack):** holding climbs through the phases the player owns, and letting go spends the one reached. The player moves at 0.3× speed meanwhile, and a dash keeps the charge.

  | Moon spent | Charge | Damage | Reach | Recovery |
  |---|---|---|---|---|
  | None | 0.3s | ×0.6, counts as a normal hit | 150 px, 120° | 0.35s |
  | Crescent | 0.3s | ×1.85 | 180 px, 180° | 0.35s |
  | Half | 0.48s | ×2.75 | 250 px, 200° | 0.4s |
  | Full | 0.66s | ×4.5 | 340 px, 240° | 0.5s |

- **Parry and perfect parry (Space):** §6.2.
- **Several enemies:** the marked enemy takes full damage from cuts, Moon Draw and Flicker, and every other one 45%. If the marked one is out of reach, the enemy closest to the aim line takes full damage. The ultimate hits everyone equally.
- **Three more passives (level 20, together with Unbroken; numbers in data/katana/extras.js).** None of them raises a stat. Their labels are Foresight (Zanshin), Stealth (Unseen) and Auto-dodge (Falling Petal):
  - **Zanshin (entities/passives/Zanshin.js):** 0.25s before an enemy starts its attack, a glint in the attack's color crosses its face, a thread of light runs there from the sheath and the guard clicks. Normal attacks glint faintly in white, and **a feint shows no glint**. It reads one enemy at a time: the first to decide, or the one aimed at when two decide within 0.12s. For this, enemies decide earlier (ai/Foresight.js). Bosses do so inside their pauses and keep their pace; between the quick moves of a combo the glint comes as early as the pause allows. The sensed normal enemy starts 0.25s later and keeps moving meanwhile. The warning itself and the timing of a parry stay the same. It works on Zen's normal attacks and combos, not on skills or ultimates.
  - **Unseen (entities/passives/Unseen.js):** enemies other than bosses never notice the player until he strikes. The enemy he hits and everyone within 300 px of it join the fight, and forget him once they have walked home. It works in dungeons too. Quest enemies that attack in waves or attack someone else, and the Legend a whistle calls, still come for him.
  - **Falling Petal (entities/passives/FallingPetal.js):** a normal, red or gold hit that lands while Moon Draw is charging is dodged by itself, up to twice per charge. He slips 58 px aside, takes no damage and keeps the charge. Hits within 0.2s count as the same one. It gives no moon, no Unbroken and no Flicker reset, and does not help against blue attacks or Zen's ultimate.
- **What stays quiet:** Class Select shows the class openly, but the menu's lessons, the glossary, tips and the first-run guide say nothing about the moon, and nothing shows that something is left out (ownGuide in the class entry, tests/hidden.test.mjs). Inside a run, the Moon Scroll teaches the class (§12.3).

**Reaper:** a laughing maniac with a scythe whose fighting is far more exact than he looks. He spills his own blood in the right combos, tears enemies open and drinks it back. Like the Ronin he rewards skill: measured against one enemy, a finished Death deals about 84% of a normal class's damage when played badly, 133% decently and 134% mastered; against five it is 79%, 114% and 111%. The plain class rewards it little (about 101%), because its combos start at level 20. Drink stays at about 40% of his damage or less. Numbers are in data/reaper/.

- **Spilled blood (entities/reaper/SpilledBlood.js, data/reaper/blood.js):** HP he spends stays on the HP bar as a dark part (ui/SpilledBar.js), up to 18% of max HP, with marks at 6%, 12% and at full. Drops circle him and show the same. It never fades with time, is part of the saved moment and empties on death.

  | Event | Blood |
  |---|---|
  | The third swing hits, or a cut with E hits | Spends 3% of max HP. A miss costs nothing |
  | Drink | The blood its level needs (6%, 12% or 18%) comes back as HP |
  | Hit by a normal attack | Nothing |
  | Hit by red or gold | −1 step (6% of max HP) |
  | Hit by blue | −2 steps (12%) |

- **The floor:** his own attacks and bleeding never take him below 30% HP. Down there they are free and take half as much blood from the enemy instead, all the way up to full blood, so he can always heal back up.
- **Combos (entities/reaper/ComboChain.js, numbers in data/reaper/combat.js and chains.js).** What E does depends on the clicks before it. A click comes every 0.42s, an E cut every 0.45s, and 1.2s without an attack starts over. A dash or a hook never does: the combo waits and can go on for 2.5s afterwards.

  | Level | Input | Name | Damage |
  |---|---|---|---|
  | 1 | Three clicks | Swings; the third goes all around | ×0.5, ×0.5, ×1 |
  | 20 | E | Pounce: leaps up to 180 px and replaces the first click. E again is only another Pounce | ×0.3 |
  | 20 | One click, E | Carve: a quick cut, and the next click is the second one | ×0.5 |
  | 20 | Two clicks, E twice | Open Wound: the enemy takes 20% more damage from him for 12s. The next click is the second one | ×0.65 each |
  | 20 | Three clicks, E three times | Butchery | ×0.85, ×0.85, ×0.95 |
  | 20 | Perfect dodge or hook, then E twice within 2.5s | Payback: Open Wound without the clicks | as above |
  | 50 | A finished combo, a full Drink, then E three times within 3s | Encore: Butchery without the clicks | as above |

- **Defending inside a combo (ComboChain.js, tests/reaperCounter.test.mjs):**
  - **A counter is a step (from level 20):** a perfect dodge of a red or gold attack, or a hook, during a combo takes the place of one E. After two clicks one E opens the wound, and after three clicks two E's finish Butchery. The next cut carries the damage and the blood of the one it skipped, so countering never costs damage. The finishing cut always has to be pressed. One step can wait at a time, and it shows as a small bone diamond among the combo marks, with its own sound.
  - **No wasted cuts:** a dash or a hook before a click or a cut lands gives that step back.
  - **Hits take steps (slips in data/reaper/combat.js):** a red hit takes one step, a gold hit two, a waiting counter first. The lost marks break, and the combo waits until 2.5s after the stun. It is only dropped when no step is left. An unfinished Payback or Encore can then be started again. Normal and blue hits take none. During Agony Divine a red hit takes none and a gold hit one, and a cut the stun stopped can be done again.
- **Spamming does not pay:** from level 20, clicks after a third swing that no E combo followed deal 40% less, until a combo is finished or 3s pass without a click. E alone wounds nobody, gives no Hysterics and opens no Encore. Measured on a still dummy, only clicks or only E give at most 45% of the full route's damage, and at most 60% together with Drink. Charging Drink never counts as dropping a combo.
- **Drink (heavy attack, entities/reaper/Drink.js):** always ready. He vanishes, cuts the target from every side and lands behind it. Every hit is real, with its own small shake and its own number, fanned out. He cannot be hurt while gone. If a wounded enemy is hit, he heals 3% more, once per Drink.

  | Blood | Charge | Gone for | Hits | Area |
  |---|---|---|---|---|
  | Under 6% | 0.35s | Not gone | One swing for ×0.6 | 150 px |
  | Sip, 6% | 0.35s | 0.2s | 3, together ×0.8 | 100 px |
  | Gulp, 12% | 0.6s | 0.34s | 6, together ×1.5 | 170 px |
  | Drain, 18% | 0.85s | 0.5s | 9, together ×3.4 | 270 px |

  Letting go early spends only the blood of the level reached.
  - **Charging (effects/reaper/DrinkVisual.js):** a circle on the target starts tiny, creeps outward and snaps to each level's real size with a jolt, a small shake and more blood rushing in. The blade fills with blood, and the surroundings darken and go quiet.
  - **Drain only:** on release the fight stands still for 0.22s while the camera rushes in to his eye (2.7×, less with a lower Screen Shake setting). He vanishes as it snaps back out. Nothing can hit the player meanwhile.
  - **Drain breaks the ground (effects/reaper/DrinkScar.js, ground in data/reaper/slashes.js):** when he lands, the ground tears open like after a 3D ultimate, but smaller: a crater under the target and one crack along each of his nine cuts, the last one the widest, with rubble, dust and red motes. The cracks open outward in 0.12s, glow blood red, cool, and are gone after about 3s. They stay inside the area Drain hits, so they grow with it during Agony Divine. It is only for looks, lies below fighters and warnings, and stops at rocks, water and the edge of the map. Breaking rock is heard with it.
  - **Names:** *Sip*, *Gulp* and *DRAIN!* appear above the target when he lands.
- **Full blood is noticed without looking at him (systems/TargetLock.js):** the brackets around the marked enemy snap tight, turn thick, beat and drip until the blood is used. A pale ring also sweeps 230 px over the ground around him, for when there is no target.
- **Combo signs (effects/reaper/ComboSign.js, data/reaper/signs.js), from level 20:** every combo step that hits adds a small mark beside him, a slash for a click and a drop for E. A finished combo writes its name with a counter for combos in a row (Open Wound, Butchery, Payback, Encore). A dropped one breaks the marks and writes a gray *Dropped*. The signs move to a side where they cover no enemy, name or HP bar. Tired clicks and lone Pounces give no marks.

- **Several enemies:** the target takes full damage, others 40%, and 35% from Drink.
- **Target lock (§6.5):** he turns to the marked enemy by himself, with a step of up to 40 px to stay in reach. For him the brackets also show full blood.
- **Temper (entities/reaper/Temper.js, data/reaper/temper.js):** each finished combo in a row widens his grin and makes him shake, but he laughs out loud only in Agony Divine. After a combo dropped halfway he swears at the player in a line above him, at most one every 12s and never over another speaker. Settings has a **Strong language** switch for this class only, during a run; off uses milder lines.
- **Four more passives (all from level 50, data/reaper/extras.js):**
  - **Worse and Worse (label Combo streak, entities/passives/WorseAndWorse.js):** each finished combo makes the last cut of the next one 10% stronger, up to 10 times, so ×2 at most. Open Wound, Butchery, Payback and Encore all count. A red, gold or blue hit ends the streak, also during Agony Divine, and so does a dropped combo or 9s without finishing one. Normal hits do not. The number stands on his blood bar and behind each combo name, and the last cut shakes harder the longer it lasts. Losing it writes a gray *Lost ×6* or *Dropped ×6*. The streak is part of the saved moment.
  - **Scent (label Tracking):** wounded enemies cannot heal, not even through a Mender. Before Scent, a wound only adds damage. They leave a dark trail and stay marked at the edge of the screen.
  - **Dread (label Fear):** enemies that notice him tremble, stare and step back instead of attacking. Only the ones he hits fight back, until they have walked home. Bosses, Zen, quest enemies that come in waves or attack someone else, and the Legend a whistle calls are not afraid.
  - **Not Done Yet (label Last stand):** with at least half blood, a deadly hit takes all the blood instead and leaves him at 10% HP. Once per boss fight, every 90s elsewhere. It plays its own 2s scene (§8, Saved from death).
- **What stays quiet:** outside a run nothing says that he notices how he is played and talks about it. Inside a run, the Bandage Notes teach the class (§12.3).

**Assassin:** a hunter who stays on one enemy, cuts from every side and strikes from behind. Low HP and defense, the fastest attacks and the fastest feet. Measured against one enemy, an Umbra with all minors deals about 87% of a normal class's damage when played badly, 115% decently and 164% when mastered; against five it is 63%, 82% and 85%. The full design is in docs/specs/assassin.md. Numbers are in data/dagger/, code in entities/DaggerPlayer.js, entities/dagger/ and effects/dagger/. In data and saves the class is `dagger`.

- **Four clicks (entities/dagger/ClickString.js):** one every 0.36s; after 1.2s without a click the string starts over, but a dash never breaks it.

  | Click | What happens | Damage |
  |---|---|---|
  | 1 | Rushes up to 180 px to the marked enemy | ×0.4 |
  | 2 and 3 | Cuts from the side, two cuts each. Holding a direction chooses the side | ×0.4 each |
  | 4 | Gone for 0.12s, then a cut from behind | ×0.7 |

  Clicks reach 90 px. The marked enemy takes full damage, others within a 150° arc half.
- **Burnt shadows (entities/dagger/BurntShadows.js):** clicks 2, 3 and 4 leave a shadow that repeats the cut 0.25s later for 15%. Two at most.
- **The Current (entities/dagger/Current.js, data/dagger/current.js)** fills three chain links beside the player. It never fades, is part of the saved moment and empties on death.

  | Event | Links |
  |---|---|
  | Fourth click hits | 12% of the bar |
  | A shadow hits | 1.5% |
  | A follow-up hits | 20%, a perfect one a whole link |
  | Perfect parry | 13% |
  | Any of these on the shackled enemy, except the parry | ×1.5 |

- **Follow-ups:** after a dash that avoided an attack or after a guard, the next two clicks within 2s become a chain throw (×0.3, 340 px) and a big strike: **Reel In** pulls the player to the enemy after a dash, **Backstab** puts them behind it after a guard. Every avoided attack counts, but only a perfect dodge or a perfect guard makes the second click ×3 instead of ×0.6.
- **Heavy attack (entities/dagger/BoltRush.js, data/dagger/combat.js):** always ready; holding it charges as far as the links allow, and letting go spends them.

  | Links | Charge | Name | Damage |
  |---|---|---|---|
  | None | 0.3s | None: one flick | ×0.5 |
  | 1 | 0.3s | Spark: once through the enemy, 180 px | ×1 |
  | 2 | 0.5s | Surge: three times through it, 260 px | ×2.1 |
  | 3 | 0.7s | Black Bolt: 0.2s of stillness at the eye, then one bolt, 360 px | ×3.4 |

  **Each level is told apart** by a lock of chain and a louder crackle, a small shake, and one or two bolts that climb the daggers. The third is a crack of thunder, the hair flares up and a pale ring of lightning runs outward (effects/dagger/BoltRing.js, `climb`, `flare` and `ring` in data/dagger/effects.js).

  Others in the way take half. Nothing can hurt the player during Black Bolt. Dash, Space, heal and slipping with E work at once during Spark and Surge, and the cuts already paid for still land; a dash during Black Bolt comes right after the landing.
- **A second person (Second Shadow, entities/passives/SecondShadow.js, entities/dagger/Clone.js):** a double fights at the player's side for 4s. Every enemy within 420 px attacks it instead of the player, bosses, Kiyo and Zen too. It has no HP, cuts for ×0.2 every 0.5s, and stuns everyone within 140 px for 1s when it vanishes, each enemy once per 10s. A blue attack in progress is never stopped by it.
  - **Double Black Bolt:** when the player's Black Bolt lands, every double within 360 px draws back for 0.2s, the game stops for 0.2s while the camera rushes in to their eyes, then they dash through the target to the far side in 0.12s and strike together for 25% of the damage each (entities/dagger/DoubleBolt.js). Two of them cross in an X. Their bolts are as bright as the player's, only shorter. Nothing can hurt the player from their own strike until 0.25s after the doubles', and a double whose time is over finishes its strike first. Others in its way take 40% of that. It never does so in Nowhere to Run (`echo` in data/dagger/paths.js).
  - **Its look (entities/dagger/CloneBody.js, DAGGER_CLONE in data/dagger/effects.js):** a dark, see-through shape with small flames and the same cuts as the player, but without eyes, mask, bar or lightning, so nobody mixes the two up. It is drawn below enemies and warnings. Its steps out of the smoke, its cuts and its end sound like the player behind a wall.
  - **Status icons:** one while it fights, one while it rests.
- **Camera:** it leans up to 110 px toward the marked enemy, so the quick changes of place stay calm to look at.
- **While a blue attack charges,** all lightning, shadows and cuts of the class drop to 35% (`dimmed` in entities/DaggerPlayer.js), so the warning is always the brightest thing.
- **What stays quiet:** outside a run nothing says that shadows fill the bar, that waiting makes Snap stronger, or that combos in the domain make Last Link stronger. Inside a run, The Loose Link tells it page by page (§12.3).

### 4.1 Class upgrades

**New classes:** `docs/CLASS_BLUEPRINT.md` lists everything a class needs and what to ask first.

Each class has two paths, except the Ronin, the Reaper and the Assassin, who have one. A path has three major upgrades and four minor ones. The Summoner's second path forks at the end: its final step is one of two classes (data/classPaths.js, data/summonPaths.js, data/mage/paths.js, data/katana/paths.js, data/reaper/paths.js and data/dagger/paths.js, final classes in data/classFinals.js, data/summonFinals.js, data/mage/finals.js and data/katana/final.js; rules in systems/ClassSystem.js; levels, costs and keys in classUpgrades in data/config.js).

- **Cost:** the first upgrade needs level 20 and the second level 50. Each costs 1 Hexa Crystal.
- **Final class:** needs level 75 and 3 Octa Crystals (classUpgrades.final).
- **Octa Crystal:** one from the boss chest of every rank A dungeon (§10.1), so three clears open the final class. It is never lost by falling, never expires on the ground, and is taken along if the player takes the portal before opening the chest.
- **Hexa Crystal:** Zen drops one the first time he is beaten on each difficulty, three in all. Rematches give none. It goes straight into the inventory with the winning blow, rises from the rift during his defeat scene, and is announced after landing in the next world, or on the Victory screen on Apex. Saves made before this feature receive one for every win they recorded.
- **Class page:** the Penta, Hexa and Octa Crystal counts stand at the top, and the button starts on the next step of the player's own path. Below is a tree with the plain class at the top and one path on each side, with two circles at the end of a path that forks. A single path stands in the middle with its names beside it. The circles show each class's look and name, and minor upgrades are points on the line between them. Owned steps are gold, the next minor upgrade pulses, and steps that cannot be chosen yet are faded. Details (level, ability, numbers) show only while hovering, in a box over the other path or in the free space beside a single one. The box shows one ability at a time. When a step adds several, rounded tabs at the bottom of the box name them all and a click or tap opens one; the open one is dark. Every ability a step adds carries its own label (systems/ClassGains.js): Heavy attack, Skill or Ultimate, and for a passive a word or two that say how it works, such as Rage, Tracking or Last stand (`label` in its data; the table below lists them). No two passives share a label. All of a step's passives are listed before the upgrade is owned too, and an ability is shown only at the step that first gives it, so Bloodletting is listed at Laughing Reaper and not again at Crimson Psycho. Hovering a class also previews its full look on the left page, which otherwise shows the current class. Hovering a crystal count at the top opens a box saying what that crystal is for and where to get it (data/crystalText.js).
- **Choosing:** click a class or point on the Class page, then the button. Major upgrades ask for a second click. The second upgrade always follows the first. It is locked in the boss room and in combat, like leveling.
- **Switching:** a player with the second or final class can spend 8 Penta Crystals (classUpgrades.switchCost), about 46 Legends on Apex, or fewer with rank S dungeons, to swap to the other path at the same step. Changing between the two final classes of a fork costs the same. Minor upgrades carry over. A class with one path has nothing to switch to, so the button and every text about it are left out.
- **Kept forever:** falling never removes an upgrade, a minor upgrade or a crystal, even if the level drops below 20 or 50.
- **Names:** the upgraded name replaces the class name on the character screen and on save slots.

| Class | First upgrade (level 20) | Passive | Label |
| --- | --- | --- | --- |
| Swordsman | Knight | Oathguard: always takes 10% less damage; a parry or perfect dodge makes the next swing within 3s deal ×2 | Guard and counter |
| Swordsman | Barbarian | Bloodrage: deals more damage as HP drops, evenly up to +30% at 30% HP or lower | Rage |
| Archer | Marksman | Long Shot: arrows, heavy ones included, deal 18% more to enemies more than 200 px from where they were fired | Long range |
| Archer | Windrunner | Zephyr Draw: one arrow every 0.5s instead of 0.75s | Rapid fire |
| Summoner | Houndmaster | Blood Scent: every defeated enemy, and every 8th bolt that hits, calls a hound for 10s; hounds bite for ×0.15 every 1s, 4 at most | Summoning |
| Summoner | Warden | Guardian: a bear replaces the wolves and never leaves; it swipes every 1.2s within 110 px, ×1.1 to its target and ×0.66 to others in a 100° arc. The heavy attack sends it to slam the cursor for up to ×1.8 within 120 px | Bonded beast |
| Mage | Ember Mage | Wildfire Heart: an enemy that dies while burning passes its burns to the 2 nearest within 140 px. Fire bolts and Lightning come with it (§4) | Spreading fire |
| Mage | Tide Mage | Shatter: the next hit on a frozen enemy breaks the ice for ×2.5, and ×0.8 to others within 110 px. Each missing soak makes both a third weaker. It ends the freeze. Water bolts and Ice come with it (§4) | Ice breaker |
| Ronin | Duelist | Unbroken: each perfect dodge or parry gives +3% damage, up to 5 times. A red hit takes one, a gold hit three, and all fade 15s after the last one. Threads of light on the blade show the count. Three more passives come with it: Zanshin, Unseen and Falling Petal (§4) | Perfect streak |
| Reaper | Laughing Reaper | Hysterics: each finished combo makes him attack 4% faster, up to 3 times, for 12s. A dropped combo ends it. **Bloodletting (E) comes with it**, 30 levels earlier than other skills | Frenzy |
| Assassin | Shadowbound | Second Shadow: a dodge or parry leaves a double for 4s, at most every 10s. Enemies attack it, it repeats Black Bolt more weakly, and it stuns those near it when it vanishes (§4). Two more passives come with it. Lightspeed (Speed): outside a fight, holding dash for 0.25s calls lightning down on himself, and for 3s he runs 1000 px/s faster, enemies cannot see him, moving or not, and he runs through them. When the 3s run out he stays unseen, and walks through enemies, for 2s more. Bosses, quest attackers and a whistled legend still find him. Giving or taking a hit, a stun, a heavy charge or the ultimate ends it early. When it ends, both dashes are used up and come back after the usual 0.8s. Never There (Confusion): from the second cut in a row on, white attacks miss him until 0.5s after his last cut; a boss falls for it at most every 3s, and red, gold and blue attacks still hit | Decoy |

| From | Second upgrade (level 50) | Skill on E | Cooldown |
| --- | --- | --- | --- |
| Knight | Paladin | Aegis: a shield absorbs 20% of max HP for 5s; when it breaks or ends it bursts for ×1.5 within 150 px | 20s |
| Barbarian | Berserker | Earthsplitter: an 80 px wide crack runs 300 px ahead at 1500 px/s, stopping at rocks; ×2.5 damage and a 0.7s stun | 14s |
| Marksman | Deadeye | Starfall: arrows rain on a 140 px circle at the target (up to 400 px away) for 3s; ×3 damage in 6 ticks and a 40% move slow | 16s |
| Windrunner | Tempest | Gale Step: blinks 250 px in the move direction, stopping at rocks, refills both dashes, 0.25s invincible; for 4s, +25% move speed, normal arrows pierce one extra enemy for 60% damage and charging a heavy does not slow the player | 12s |
| Houndmaster | Pack Alpha | Rush: calls 2 hounds, then every beast leaps at the target (up to 400 px away); ×1 plus ×0.3 for each beast, within 130 px | 14s |
| Warden | Beastbound | Trade Places: the player and the bear swap; the bear slams the old spot for ×2.5 within 140 px with a 0.5s stun; 0.25s invincible | 12s |
| Ember Mage | Pyromancer | Wildfire: a wall of fire across the target (up to 350 px away), 320 px long, for 5s. Enemies in it take ×0.15 every 0.5s and catch 1 burn each time. Lightning that touches it makes the whole wall explode once, for ×2 within 100 px of it. It blocks nobody | 14s |
| Tide Mage | Cryomancer | Undertow: a whirlpool of 170 px at the target (up to 400 px away) for 2.5s. It pulls enemies together, deals ×2 in 5 ticks and leaves 3 soaks. Bosses are hit and soaked, not pulled | 16s |
| Duelist | Blademaster | Flicker: blinks up to 260 px toward the marked enemy (the cursor when none is marked) and cuts everyone in a 120 px wide lane, the enemy aimed at for ×1.1 and others for 45% of that; 0.25s invincible. With an enemy at the cursor it ends right behind them, within its range. Slipping through a red or gold hit counts as a perfect dodge: the moment it succeeds a second cut lands on everyone the first one hit, which makes ×2.2 in total (`slip` in data/katana/paths.js), and 2 extra uses open for 3s (`chain`). Hitting a dungeon boss that has collapsed from a full break bar counts the same: 0.1s later (`breakCut`) come the second cut, the extra uses, +2 moon and one Unbroken stack. Other stuns do not count, and Zen has no break bar. Extra uses deal the normal ×1.1, and slipping again with one adds no cut, uses or time. A Moon Draw of any phase that hits after the first extra use and before the second gives that use back and adds 1s, once: 3 extra uses in all. The cooldown starts after the last extra use, or when the time ends; the extra uses are part of the saved moment. The E button shows the uses left and a ring for the time. The damage lands as one hit but shows as five small numbers (×0.1 each on a full hit) and then a big one with the rest (up to 4 enemies; more show one number each). The game clock stands still while it plays (its mini ultimate, §12) | 14s |
| Laughing Reaper | Crimson Psycho | No new skill, because E came at level 20. A full Drink ends in a burst for ×0.9 on everyone in its area, and Encore and the passives Worse and Worse, Scent, Dread and Not Done Yet are added (§4) | None: E costs blood instead |
| Shadowbound | Stormbound | Shackle: a chain hits the marked enemy up to 340 px away for ×0.8 and holds on for 6s. Meanwhile the player rushes it from up to 420 px, shadows strike twice and the links fill 1.5 times as fast. E again is **Snap**: behind the enemy with a strike for ×1.3, or ×2.6 in the last second. Thrown at an enemy about to land a red or gold attack within reach, it slips through: the throw hits for ×2, the attack is stopped, the enemy stunned for 1s, and the double comes at once, even while it rests. Only this slip plays a **mini ultimate** of 1.56s, every time (§12). Time stands still during it, and the results are the same if it is cut short. Another passive comes with it: Long Chain (Carry over: when the chained enemy dies, the chain takes the nearest one within 300 px with its full time, and waits 3s for one) | 14s |

- Trade Places always moves the player at least 200 px, unless a rock is in the way: with the bear too close, they slide on past it.
- **Cast:** E holds the fight still for 0.42s (skillCast in data/config.js), then the skill fires. The Reaper's E has no such pause, because it is part of his combos. Keys pressed meanwhile still count. See §12 for the animation.
- Skill damage is a multiple of a normal hit and goes through the damage function as its own attack type (skill), so Bloodrage raises it. Enemies cannot heavy-dodge a skill.
- Aegis does not stop the stun or knockback of red and gold hits, and a hit it fully absorbs does not cancel Heal.
- Stuns and slows from skills are half as strong on Zen (boss.controlShare 0.5).
- E is refused with the denied sound while on cooldown or during the heavy dash. The cooldown is part of the saved moment.
- `node tools/balance.mjs` plays every build through the real game code and prints its damage next to the plain class, plus how long each ultimate takes to charge. `node tools/balance.mjs levels` lets every build fight back badly, decently and masterfully, which is the only fair way to measure the Ronin.

**Minor upgrades** cost 1 Penta Crystal each and are learned in order with one click on the Class page. They never block a major upgrade and never change the look.

| Path | Level 30 | Level 40 | Level 60 | Level 70 |
| --- | --- | --- | --- | --- |
| Knight | Oathguard swing window 3s → 5s | Heavy cooldown 5s → 4s | Aegis shield 20% → 25% | Aegis burst ×1.5 → ×2 |
| Barbarian | Full rage at 30% → 40% HP | Heavy hits heal 3% max HP, once per heavy | Earthsplitter length 300 → 380 px | Earthsplitter stun 0.7s → 1s |
| Marksman | Long Shot bonus 18% → 22% | Heavy arrow 400 → 500 px | Starfall radius 140 → 170 px | Starfall slow 40% → 55% |
| Windrunner | +5% move speed | Heavy charge 0.5s → 0.35s | Gale Step cooldown 12s → 10s | Gale Step speed 4s → 6s |
| Houndmaster | A hound every 8 → 6 bolts | Full pounce ×1 → ×1.4 | Rush radius 130 → 160 px | Rush calls 2 → 3 hounds |
| Warden | Swipe every 1.2s → 1.05s | Slam radius 120 → 150 px | Trade Places cooldown 12s → 10s | Trade Places stun 0.5s → 0.9s |
| Ember Mage | Fire spreads to 2 → 3 enemies | Lightning jumps 220 → 300 px | Wildfire 320 → 420 px long | Wall explosion ×2 → ×2.6 |
| Tide Mage | Shatter radius 110 → 140 px | Full freeze 1.5s → 2s | Undertow cooldown 16s → 13s | Undertow radius 170 → 210 px |
| Duelist | Unbroken +3% → +4% each | Full Moon Draw ×4.5 → ×5 | Flicker range 260 → 330 px | Flicker ×1.1 → ×1.4 (×2.2 → ×2.8 with a slip) |
| Laughing Reaper | Hysterics 4% → 5% each | Full Drink 9 → 11 hits, ×3.4 → ×3.85 | Wounds last 12s → 16s | Last cut of Butchery ×0.95 → ×1.2 |
| Shadowbound | Second Shadow 1 → 2 doubles | Black Bolt ×3.4 → ×4 | Shackle 6s → 8s | Snap in the last second ×2.6 → ×3.6 |

**Penta Crystal:** only Legends on Challenger and Apex drop one, on the map and in dungeons, with a 10% chance each. The 10th Legend in a row without one on Challenger, and the 8th on Apex, always does (about 6 Legends each on average, so about 25 for all four minor upgrades; UPGRADE_CRYSTAL.drop in data/items.js). Legends on Casual drop none and do not count. Rank S dungeons and some Apex quests give them too, and a Lucky Clover makes the next Legend drop one (§10.5). Extra crystals pay for switching paths. It never vanishes; one left on the ground is collected when the player dies or enters the boss room. Crystals and the count toward the guarantee survive death.

**Looks:** the Swordsman, Archer, Summoner and Mage start as a plain colored circle with a simple weapon; only the Ronin, the Reaper and the Assassin are dressed from level 1. Every major upgrade changes the body color, headgear, cape or scarves, weapon, swing colors and dash ghosts (data/classLooks.js, data/summonLooks.js and data/mage/looks.js, drawn by render/ClassLook.js and render/ShapePainter.js; the Ronin's are in data/katana/looks.js, drawn by entities/katana/KatanaFigure.js, the Assassin's in data/dagger/looks.js, drawn by entities/dagger/DaggerFigure.js). Final classes add wings, crowns or auras. Size, reach and hit areas never change. The Class page previews the chosen class, and save slots show it.

**Ultimates** come with the final class and are used with Q. Each has a 3D scene, with the 2D one as a backup (§12, Ultimate scene). Damage and rules do not depend on which one plays. The target is the marked enemy, or the cursor while Q is held on a class that shoots (§6.5). The 3D one lasts longer because of its slow motion, at most twice as long as the 2D one.

| From | Final class | Ultimate | Area | Extra effect |
| --- | --- | --- | --- | --- |
| Paladin | Dawnbringer | Last Dawn: a sword of light falls | 330 px around the target, up to 350 px away | Shield of 30% max HP for 8s |
| Berserker | Warbringer | World Splitter: a leaping slam that splits the screen | 360 px around the player | 2s stun |
| Deadeye | Astral Hunter | Zero Star: one huge piercing arrow | 1100 × 150 px line | Survivors take 20% more damage for 8s |
| Tempest | Stormlord | Eye of the Storm: crossing wind cuts | 360 px around the target, up to 350 px away | Pulls enemies together; +35% move speed for 8s |
| Pack Alpha | Wild Sovereign | The Great Hunt: a stampede of wolves | 900 × 260 px lane | The pack is full and bites 40% faster for 8s |
| Beastbound | Titan Warden | Falling Mountain: a giant paw comes down | 340 px around the target, 215 to 350 px away | The bear stays giant for 8s: +30% damage, +50% reach |
| Beastbound | Wildheart | One Heart: the bear leaps into the player and both strike | 340 px around the player | The two are one for 8s: bolts become claw waves for ×1.5 every 0.75s that pierce |
| Pyromancer | Cataclyst | Cinderfall: a burning meteor wrapped in lightning | 340 px around the target, 215 to 350 px away | Survivors hold 3 burns for 6s, and lightning does not use them up |
| Cryomancer | Winterborn | Stillwater: a giant wave freezes solid as it crashes, then shatters | 760 × 340 px lane | Survivors are frozen for 1.5s, also right after a thaw |
| Blademaster | Kensei | Moonless Night: one draw in the dark, and every cut opens at once | 420 px around the player | The moon is full afterwards |
| Crimson Psycho | Death | Agony Divine: he turns the scythe on himself | Himself; needs an enemy within 700 px | No damage. For 12s he takes 70% less damage, red and gold stuns are 50% shorter, he deals 20% more, bleeds 2% of max HP per second into spilled blood, and every attack is larger |
| Stormbound | Umbra | Nowhere to Run: everyone nearby is held, then Last Link ends it | 420 px around the player; needs an enemy within 340 px | No damage of its own. For 6s nobody inside can move or attack, and they take 20% more damage |

- While merged, the bear does not fight on its own. The heavy attack slams with its spirit, and Trade Places becomes a 200 px leap in the move direction with the same slam, damage and stun.
- **Agony Divine (entities/ultimates/AgonyDivine.js, data/reaper/final.js)** breaks the rules below on purpose: it deals no damage, charges with 22 normal hits, and its 24s cooldown runs from the moment it is used, so 12s remain after the effect.
  - **Larger attacks:** swings 150 → 210 px, the third 160 → 240 px, Pounce 180 → 260 px, Open Wound 150 → 210 px, Butchery 150 → 230 px, Drink 100 → 140, 170 → 240 and 270 → 370 px. They have their own animations, shakes 1.6 times as strong and a deeper sound. The rhythm stays the same.
  - **Two lengths, one effect:** an 8s scene and a 3s one. In boss fights the long one plays on the 1st use, the 4th, the 7th and so on. Everywhere else it plays once, then rests for 40s, or until 5s have passed without fighting.

- **Nowhere to Run (entities/ultimates/NowhereToRun.js, entities/dagger/Domain.js, data/dagger/final.js)** breaks the rules below on purpose too: it deals no damage, and Q has a second use inside it.
  - **Inside:** everyone within 420 px stands still, bosses, Kiyo and Zen for the whole time. The player cannot walk, dash, guard or charge, and nothing can hurt them. A charge held while it opens ends, and its links are kept. Enemies outside stay out, and their shots stop at the edge. It ends after 6s, when nobody inside is left standing, or with Last Link.
  - **Cuts (entities/dagger/DomainCuts.js):** attack and E both hit the marked enemy from wherever it stands, one press every 0.24s for ×0.6, and a shadow repeats each for 15%. Attack turns the player into lightning that dashes through the enemy to its other side in 0.07s (entities/dagger/BoltStep.js), always inside the domain and never into a wall or water; without room the player stays and still hits. E stays where the player is and chains the enemy. Holding does nothing more than one press. The camera rests on the target and does not follow the dashes.
  - **Three combos (entities/dagger/DomainRow.js, data/dagger/domain.js)**, written A for attack:

    | Order | Name | Adds |
    |---|---|---|
    | A A A E | Thousand Cuts | ×1.6 in eight cuts |
    | A E A E | Gallows | ×1, and 0.6s more time, once per domain |
    | E E A A | Execution | ×1.2, or ×2.4 when the enemy has less than 30% HP |

    A finished one writes its name with a counter beside the enemy, never over it, and it keeps clear of the rising damage numbers, the map and every button, on a phone too (effects/dagger/RowSign.js, ui/HudSpots.js; outside the domain it stands beside the player, as the Reaper's do). The first fills the bar, each further one adds a link. A wrong order costs nothing.
  - **Last Link (entities/ultimates/LastLink.js):** Q again, after the first second and with three full links. The marked enemy takes ×6, ×8, ×10, ×12 or ×15 with none, one, two, three or four combos finished, everyone else inside ×5, and survivors are stunned for 1s. The damage lands with the player's own cut; after four combos the cut deals 70% of it and the second strike right after it the other 30% (`split` in data/dagger/final.js), on everyone inside, and only then the domain closes and the stun starts. Both together count as one ultimate for bosses and titles, and the second number is smaller and stands above the first (`second` in damageNumbers in data/config.js). The cut carries them through the target to the far side; where there is no room they stay on their side. The links are spent when the domain closes, so leaving in the middle loses nothing. Without three full links, Q shows how many are full.
  - **What tells the player:** the attack and skill buttons light up when they continue a row, dash and guard turn gray, and the Q button shows Last Link's sign and pulses when it is ready. In the last 1.5s the ground cracks, the chains pull tight, and a warning sounds.
  - Its 24s cooldown starts when the domain ends, also when Last Link ends it (shorter than the others, because it only starts after the 6s of the domain). It charges with 42 normal hits, and nothing inside the domain charges it.
  - **Two scenes of their own (cinematics/dagger/, data/dagger/scenes.js):** Nowhere to Run takes 1.6s, or 0.8s when it is used again in the same fight (less than 8s without combat; a boss starts anew). Last Link takes 3.45s after four combos and hits at 2.38s; with fewer it skips part of the shadows' strikes, down to 2.8s with none. In 3D they take 2.4s and at most 4.95s (hit at 3.42s, down to about 4.2s with no combo), and the short Nowhere to Run always plays in 2D. A scene that is cut short, or a 3D scene that breaks, still opens the domain or lands the hit, exactly once.

- **Damage:** ×10 a normal hit, as its own attack type (ultimate), except Agony Divine and Nowhere to Run. Everything lands at once on the finisher.
- **Charge:** damage dealt fills it, measured in normal hits (chargeHits per class), so one target takes about 25s of steady fighting. Within 0.3s, hits on further targets count 15%. A parry or perfect dodge adds 8%. The ultimate itself adds nothing.
- **Cooldown:** 30s, 24s for the Assassin; the charge is still the main limit against one enemy. Charge and cooldown are part of the saved moment, and so are Oathguard's window and the shields and speed boosts of class skills and ultimates, with their time left.
- **Needs a target:** with no enemy in its area, Q does nothing, keeps the charge and shows "No enemy in range" above the button.
- **Time stops:** the game clock is paused for the whole scene, then the player cannot be hurt for 0.5s.
- **On Zen:** stun and extra damage taken are half as strong, and he cannot be pulled.

## 5. Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Left mouse | Tap to attack. Hold over 0.2s, when ready, to charge a heavy attack; release to fire it. The Ronin's, the Reaper's and the Assassin's are always ready |
| Right mouse | Dash (2 uses, 0.8s cooldown refreshes both) |
| Space | Parry (Swordsman, Ronin), Evade (Archer, Summoner), Blink (Mage), Hook (Reaper) or Chain Guard (Assassin) |
| E | Class skill, after the level 50 class upgrade, or level 20 for the Reaper (§4.1). The Assassin presses it again to break the chain, and uses it for combos inside Nowhere to Run |
| Q | Ultimate, as a final class with a full charge (§4.1). Q again inside Nowhere to Run is Last Link |
| Esc | Pause menu |
| Z | Heal (every class) |
| C · B | Open the character screen · open the Journal; each key also switches from the other screen, and closes its own |
| F (in a kingdom or village) | Talk to the nearest resident; clicking them also works. On a quest offer, F accepts and Esc declines |
| M (on the map) | Open or close the world map; clicking the minimap also opens it |
| M, −, = (while paused) | Mute, volume down, volume up |

The browser's right-click menu must be disabled during play.

## 6. Combat System

### 6.1 Enemy attack telegraphs

Every enemy attack has a short windup, then a hit. Red and gold attacks are telegraphed with a color (similar to the gold and red lights in ZZZ).

| Attack type | Telegraph | Correct response | Effect on the player |
| --- | --- | --- | --- |
| Normal | None | Dash or avoid | Damage only |
| Red | Red | Dash only (space does not work) | Damage + 0.7s stagger |
| Gold | Gold | Parry, evade or blink with space, in time | Huge damage + 1.4s stagger + 220 px knockback (gold hit impact) |
| Blue (dungeon bosses, Zen on Apex) | Blue | Strike back before it finishes: 2 normal hits (3 on Zen), or 1 heavy, E or Q | Red-level damage to the whole room, through dashes and blocks, and all dash charges are lost |

**Blue attack:** the boss stands still and gathers power for 1.75s inside a closing hexagon with two marks below it, or above it when the HUD or the screen edge would cover them (combat.blue in data/config.js, entities/Surge.js, ui/SurgeRing.js). Each normal hit puts out one mark; a heavy, class skill or ultimate puts out both. Breaking it stuns the boss for 1s and fills a quarter of its break bar. The first comes no earlier than 12s into a fight, then at most one every 15s, and never while another attack is still landing. Its hexagon and its own sounds set it apart without relying on color. Zen's version on Apex is Collapse (§9.3).

**Stagger:** disables all actions (move, attack, dash, and so on) for 0.7s after a red hit and 1.4s after a gold hit (the gold knockback still takes 0.35s), timed on the game clock from the hit frame. Enemy staggers keep their own values (1.0s from a parry, 0.5s from heavy hits, 1.0s / 2.0s from a legend blast). Stun look (stun color: red #ff4d4d or gold #ffc83d): a 48 × 8 px stun bar under the player (the charge bar slot) drains right to left with a 2 px #2b1d2b outline; 4-point stars 7 px across with a 1.5 px dark outline orbit at the player radius + 16 px at 1.2 rev/s with a 3 px bob at 2 Hz (3 stars for red, 5 for gold); in the last 0.2s the stars speed up to 2.4 rev/s and they and the bar blink at 10 Hz. The body is drawn at 60% brightness with a 15% tint of the stun color, a 4 px outline in the stun color pulsing at 4 Hz, and a 4° sway at 2 Hz. Onset: a 0.8 / 1.2 squash for 0.1s, a 3 px jitter at 30 Hz fading over 0.3s, and for red a screen-edge vignette in the stun color at 35% fading over 0.3s (gold keeps its gold impact vignette). Recovery: the stars fly 40 px outward and fade over 0.2s, a white ring pulses from 40 px to 60 px over 0.15s, and the body bounces 1.0x → 1.12x → 1.0x over 0.15s with ease-out-back. Staggered enemies show 3 stars and a 36 × 6 px bar (stunIndicatorOnEnemies, default on), white for parry and heavy staggers and red or gold from a legend blast. Sounds (Web Audio, synthesized): red hit = a thud (sine 110 → 60 Hz over 0.12s, decaying over 0.15s) plus a ring (triangle 880 Hz with a 6 Hz vibrato, decaying over 0.3s), volume 0.5; gold hit = a sub boom (sine 70 → 35 Hz over 0.3s, decaying over 0.4s) plus a clang (triangles at 523 and 784 Hz detuned by 7 cents, decaying over 0.6s) plus a 0.08s noise burst through a 1200 Hz lowpass, volume 0.8; a 1100 Hz sine with a 6 Hz tremolo plays at volume 0.06 for the stun and fades out over 0.15s when it ends (stunLoopEnabled, default on); recovery = a sine sweep 440 → 880 Hz over 0.12s with a 0.12s decay, volume 0.3. The hit sound plays at the hit frame. Optional invincibility after the stagger is set by postStaggerInvincibility (default 0s).

**Gold hit impact:** when a gold hit lands because the player failed to parry, evade, or dodge it, a white-gold flash covers the player for 0.1s and the game clock freezes for 0.25s. During the freeze, a gold shockwave grows from 30 px to 260 px over 0.35s, 10 jagged gold cracks (2 px, 60 to 140 px long) fade over 0.6s, and a dark 70 px crater ring fades over 1.0s. After the freeze, everything runs at 0.25x for 0.4s of real time and the knockback starts: 220 px over 0.35s with cubic ease-out, away from the attacker (along the travel direction for a gold projectile), with 16 gold sparks along that direction. In flight the player stretches to 130% along and 80% across the direction, then returns to normal over 0.15s on landing, kicking up a larger dust puff at the hit point and one every 40 px along the way (an 8-frame cartoon puff drawn with canvas shapes at 0.07s per frame: a round white ball, a shaded cloud, then gray curling wisps and specks that drift back and fade) and leaving a gold scrape line. Hitting an obstacle or the map edge stops the knockback with a 0.1s freeze, an 8 px camera shake for 0.2s, 6 sparks, and extra damage from wallSlamDamage (default 0). The stagger keeps running from the hit frame, so the player stays staggered for the remaining 1.05s after the knockback. The camera shakes 14 px for 0.35s with decay, kicks 20 px toward the knockback direction and returns over 0.3s, and zooms from 1.00 to 1.12 over 0.08s and back over 0.35s. A gold vignette pulses at the screen edges at 50% opacity for 0.5s. The damage shows as a gold damage number (section 12). The HP bar shakes 4 px for 0.3s, flashes white for 0.15s, and shows a white trailing section of the lost HP that holds for 0.4s and drains over 0.5s.

### 6.2 Player defensive skills

| Skill | Detail |
| --- | --- |
| Dash | 2 charges; the first dash starts a 0.8s cooldown that refreshes both uses; 0.25s invincibility; the player passes through enemies while dashing; works against normal, red, and gold attacks; it does not refund a charge |
| Parry (melee) | Succeeds against a gold hit when Space is pressed within the 0.35s before its hit frame, with the payoff at the hit frame; deals damage to the attacker and staggers it for 1.0s; pushes the player back 24 px; refunds 1 dash charge; no cooldown and no whiff recovery |
| Evade (Archer, Summoner) | Succeeds against a gold hit when Space is pressed within the 0.35s before its hit frame, with the payoff at the hit frame; slides the player 120 px aside and slows enemies and projectiles to 0.5x for 1.5s; refunds 1 dash charge; no cooldown and no whiff recovery |
| Blink (Mage) | The same window. Jumps 160 px in the move direction, or away from the attacker when standing still, and stops at rocks. The attacker gets 3 stacks of the current element, the heavy attack is ready at once, 1 dash charge comes back, 0.4s invincible. Time is not slowed |
| Parry (Ronin) | The same window. Cuts the attacker for ×1, passes through them and ends behind them, or beside them if a rock or the map edge is in the way. Refunds 1 dash charge, 0.4s invincible. See the table below |
| Hook (Reaper) | The same window. Hits the attacker for ×0.5, swings them around to his other side and stuns them for 0.6s, or 1s when Space is pressed in the last 0.15s (Perfect hook!). Bosses are not moved; he swings around them. Refunds 1 dash charge, 0.4s invincible, and opens Payback (SCYTHE_HOOK in data/reaper/combat.js) |
| Chain Guard (Assassin) | The same window. Catches the attack between the daggers and stuns the attacker for 0.6s, or 1s when Space is pressed in the last 0.15s (Perfect parry!). Deals no damage itself: the next two clicks become a chain throw and Backstab (§4). Refunds 1 dash charge, 0.4s invincible (DAGGER_GUARD in data/dagger/combat.js) |

**Ronin: parry and perfect parry.** The time of the key press decides which one it is, measured on the attacker's clock like every parry, and only one text ever shows (KATANA_PARRY in data/katana/combat.js):

| | Parry | Perfect parry |
| --- | --- | --- |
| Space pressed before the hit | 0.35s to 0.15s | The last 0.15s |
| Text, above both fighters and clear of the damage number; below them at the top edge of the view | "Parry!" in gold | "Perfect parry!", larger, in silver with a crescent |
| Stun, also on bosses and Zen | 0.6s | 1.0s |
| Moon | +2 | +4 |
| Hit-stop | 0.12s | 0.2s, and the world goes dark for a moment |

A gold projectile is cut in two: the player steps 60 px forward and the one who fired it is stunned.

Parry and evade succeed only against gold hits, and the payoff plays at the hit frame, not at the press. Both are available from the start; nothing needs unlocking.

The evade slow affects enemies and projectiles but not the player or their beasts. A successful parry or evade refunds 1 dash charge (config value parryDashRefund = 1) without touching the 0.8s dash cooldown timer.

**Stance lock (config stanceLockEnabled, default on):** With the flag off, Space is ignored unless a gold hit frame is within the next 0.35s, and there is no lock, recovery, or cooldown. With the flag on, Space starts a 0.35s stance at any time. During the stance the player cannot attack or dash, moves at 0.5x speed, and has a 3 px white outline. A gold hit landing within the stance succeeds and ends the stance at the hit frame; otherwise the stance ends after 0.35s with no recovery or cooldown. Space presses during a stance are ignored, and a stagger cancels it.

**Perfect dodge:** a dash pressed within the 0.25s before a red or gold hit counts as a perfect dodge if the hit does not land, whether the dash invincibility covered the hit or the dash carried the player out of reach. **Only a real threat counts:** the spot where the dash started must lie inside the attack, with 15 px of tolerance at its edge (`feel.dodgeSlack`), so a dash far from an attack gives nothing. Every attack says what it reaches when it misses (`reaches` in CombatSystem.resolveMiss). It shows "Perfect dodge!" in the attack's color, a 0.1s hit-stop, and the dodge effects in section 12. Avoiding a normal attack with dash invincibility shows plain afterimages only.

**Parry pushback:** after the 0.2s hit-stop, the player is pushed 24 px directly away from the attacker over 0.12s with ease-out, starting together with the 0.3s slow-mo. The player is invincible for 0.3s from the hit frame. Movement input is ignored during the push, but attacking and dashing still work, and a dash cancels the push. The push stops at obstacles and the map edge. The player squashes to 92% along the push direction and 106% across it for 0.1s, then returns to normal over 0.1s, and 3 gold sparks skid from the player's front edge, each lasting 0.2s.

**Evade slide:** after the 0.2s hit-stop, the player slides 120 px over 0.18s with ease-out, 70% sideways relative to the line from the attacker to the player and 30% away from the attacker. The side follows the held WASD input; with no input, or if that side is blocked, it takes the side with more free space. If both sides are blocked (less than 30 px free), the player slides straight back. The slide stops at obstacles and the map edge, and movement input is ignored during it; attacking and dashing still work, and a dash cancels it. The player is invincible for 0.4s from the hit frame. A ghost at the start position (50% opacity) and 4 afterimages along the path, 30 px apart, each fade over 0.3s. During the 1.5s enemy slow the world dims to 60% brightness except the player, the player's arrows, and the attacker, fading in over 0.05s and out over the last 0.2s. The enemy attack is not cancelled and keeps playing through the empty space, so a projectile flies on past the player.

**Heavy attack charge:** when the heavy attack is ready, holding left mouse for more than 0.2s (heavyTapThreshold) starts a charge; a shorter press fires the normal attack on release. While it is on cooldown, normal attacks fire on press and repeat while held. If the button is still held when the cooldown ends, the charge starts as soon as the current normal attack finishes, with no 0.2s wait. The charge counts from when charging starts, up to the class charge time (0.5s for every class, a separate value per class). The step is maxMultiplier × 0.1 / charge time (3.0 × 0.1 / 0.5 = 0.6), and the multiplier is heavyBaseMultiplier (0) + step × the number of full 0.1s steps charged, capped at 3.0. Everything that scales with the charge (arrow size, lane opacity, nock pull, bow bend, body pull-back) uses the charge fraction, elapsed charge / charge time. The cooldown (5.0s per class) starts when the heavy attack fires. A stagger cancels the charge without using the cooldown. While charging, movement speed is ×0.6 (stacking with water); moving and dashing stay allowed, and a dash does not cancel the charge (heavyChargeCancelOnDash, default off). Charge bar (real time): a 48 × 8 px bar centered below the player at the player radius + 12 px, always below regardless of aim, with a dark background, a 2 px outline (#2b1d2b), rounded ends, a fill in the class's heavy color (melee #5ee7ff, ranged #7dffb5, summon #ffd9bd) growing smoothly left to right, with no tick marks. At each step the bar pops 1.0x → 1.12x → 1.0x over 0.08s and the fill flashes brighter; the multiplier readout (for example 150%, 12 px bold) sits under the bar and pops with each step. The bar fades in over 0.1s when charging starts and out over 0.15s after release. At full charge the bar flashes white for 0.1s, a white highlight sweeps across it every 0.4s, it shakes 2 px at 40 Hz, and the readout shows 300% MAX. Body (unchanged): it pulls back opposite the aim with ease-out-back (melee 22 px, ranged 10 px), squashes along the aim (melee 0.82, ranged 0.9) and widens across it (melee 1.14, ranged 1.08), with an outline in the same color growing from 3 to 6 px; at full charge a shockwave grows from the player radius to radius + 60 px over 0.25s with 10 outward sparks, and the body keeps a 3 px shake at 40 Hz and a 1.0x–1.06x pulse at 8 Hz until release. Aim preview: melee shows the dash and swing (see Melee heavy dash); ranged extends the reach indicator to 400 px and thickens it. The Attack button in the skill display (§12) shows the heavy cooldown as a ring and fills with the same color as the charge grows.

**Melee heavy dash:** on release, the player dashes to the aim point, clamped to 60–240 px, in 0.12s with ease-out-cubic, stopping where an obstacle would block it, and pierces every enemy in a lane as wide as the player diameter + 16 px. The player passes through enemies during the dash; the body stretches to 1.4x along it, and 5 cyan afterimages are spaced evenly along the path (fading over 0.3s). The real sword then swings: 0.00–0.12s the sword points forward along the dash (winding to the arc start over the last 30% of the dash); 0.12–0.22s strike, sweeping a 180° arc across the front with ease-in-cubic; 0.22–0.32s follow-through, overshooting the arc end by 15° with ease-out; 0.32–0.47s settle with a 4° bounce while the landing squash (0.75 along, 1.2 across, held until 0.32s) recovers over 0.15s with ease-out-back. The swing reaches the normal melee reach from the landing point and deals its damage at the middle of the strike (0.17s), together with a shockwave ring from 30 px to the sword reach + 40 px over 0.3s, a camera zoom 1.00 → 1.05 over 0.06s and back over 0.25s, and a 10 px shake for 0.2s. Each enemy is hit at most once per heavy attack, by the lane or the swing, with the charged multiplier through the damage function. The swing leaves the same brush-stroke slash as a normal swing in cyan tones, and its fade runs over 0.28s. Slash look (normal and heavy): it covers the whole path of the blade, from the blade’s base to its tip. While the blade swings, the trail’s leading edge sits on the blade and covers its full length from the first frame; only the tail tapers. After the strike the head rounds off into the crescent over the first 35% of the fade. A bold crescent of four bands (deep inner band, mid band, light band, and a bright rim along the outer edge) is thickest just past its middle with a rounded head; its tail splits into six tapered feather strands. Darker accent strokes and thin highlight strokes run through the body, thin wisps trail just outside the edge, and small flecks sit near the tail and head. Every strand follows the crescent’s curve and tapers to points at both ends. After the strike, the body thins and fades quickly while the strands thin, drift outward, and shrink from the tail toward the head, and the flecks drift farther before everything vanishes (normal fade 0.24s). Colors: white and pale blues for normal swings, white and cyans for heavy. Each enemy hit gets a shockwave ring (20 → 100 px over 0.25s), 8 sparks lasting 0.3s, a 0.5s stagger, and a 100 px knockback over 0.25s with ease-out-cubic: lane hits are pushed to the side of the lane and slightly forward, swing hits away from the player. The first hit of a heavy attack also freezes the game clock for 0.12s (once per heavy attack). A stagger cancels the sequence. Normal attacks are blocked for 0.47s after release (heavyRecovery, set per class; ranged is 0.25s). Heavy hit damage numbers are 30% larger, in pale cyan (#bff6ff). Preview while charging: the dash lane (player diameter + 16 px wide) with 2 px edges at 45% opacity, chevrons moving along it at 400 px/s at 25% opacity, and a fill ramping from 10% opacity at the player to 30% at the target; a 14 px diamond target marker with four corner brackets closing from 22 px to 16 px as the charge grows; and a 180° fan of the sword reach, centered on the target point and facing the aim, filled cyan at 14% with a 3 px edge at 70%. The whole preview scales from 50% to 100% opacity with the charge; at full charge the fan edge turns white. If an obstacle blocks the dash, the lane, marker and fan move to where the dash would stop.

**Ranged heavy arrow:** while charging, the bow pulls its nock from 14 to 24 px and bends from 140° to 165°, with the nocked arrow growing with the charge, and four mint corner brackets are drawn 6 px outside the radius of every enemy on the 400 px aim line. On release it fires one arrow whose size scales from 1x to 3x with the charge fraction (full charge: 84 × 12 px shaft, 27 × 33 px head, 33 px feathers, and a 24 px hitbox radius). Flight: 3600 px/s for the first 280 px, then a constant deceleration of 52102 px/s² down to 675 px/s over the last 120 px (about 0.13s in total, 400 px reach). Projectile hits are checked along the whole path covered each tick, so a fast arrow cannot skip past an enemy. The arrow pierces every enemy until it reaches its reach, hitting each enemy once with the charged multiplier through the damage function; heavyArrowPierceFalloff (default 0) lowers the damage per enemy already pierced, and heavyArrowMaxPierce (default 99) ends the arrow after that many enemies. If an obstacle blocks it, it stops there with 8 sparks and a ring growing from 10 to 50 px; at its full reach it ends in the same burst instead of fading. Effect strength scales with the charge fraction, from 50% at minimum charge to 100% at full charge. Launch: a 0.05s hit-stop, a white screen flash at 15% opacity for 0.06s, a muzzle ring from 10 to 70 px over 0.2s, 8 white and mint sparks in a 25° cone lasting 0.25s, and 6 speed lines along the path lasting 0.15s. The player recoils 26 px over 0.1s with ease-out; the camera kicks 14 px backward and returns over 0.25s, shakes 6 px for 0.15s, and zooms 1.00 → 1.06 over 0.06s and back over 0.3s. The bow limbs overshoot 18° and settle over 0.3s with 3 damped bounces, while the string vibrates 6 px at 25 Hz, decaying over 0.3s. In flight the arrow launches stretched to 1.5x its length and settles to 1.0x with a damped spring (14 Hz, damping ratio 0.35, settled within 0.25s); each enemy pierced adds a 1.25x scale pop settling over 0.12s with ease-out-back. It leaves an 8-segment trail 12 px thick lasting 0.25s, shifting from mint to white, a ring from 10 to 40 px over 0.2s every 60 px of travel, and a 3 px glowing line along its path that fades from 60% to 0% over 0.3s. Each enemy pierced: a 0.06s hit-stop (capped at 0.18s in total per shot), a shockwave ring from 20 to 100 px over 0.25s, 10 sparks spread around the arrow direction lasting 0.3s, a white flash for 0.08s, a squash to 0.8 along / 1.2 across for 0.12s that springs back with a bounce, a 120 px knockback along the arrow direction over 0.25s, the 0.5s heavy stagger, and a 6 px camera shake for 0.12s (adding up to at most 12 px per shot). Each additional enemy pierced in the same shot makes these effects 10% stronger, up to +50%, and from the second enemy a "PIERCE xN" text (18 px bold mint, popping in from 1.5x) appears below the player (44 px under the body, drifting 12 px down), replacing the previous one. The knockback and stagger do not scale with the charge. Normal attacks are blocked for 0.25s after release (ranged heavyRecovery).

**Summoner's Call:** while charging, a dashed circle at the cursor (at most 300 px away) shows where the beast lands and how far it hits, 100 px for a wolf and 120 px for the bear's slam. On release the bell swings and rings, and a wolf leaps in over 0.26s with a howl. The landing hits everyone in the circle once with the charged multiplier (from ×0.2 up to ×1), with a ring, dust, sparks, a 0.05s hit-stop and a small shake. The longer the charge, the longer the wolf stays. Normal attacks are blocked for 0.25s after release.

**Ronin's Moon Draw:** while charging, the blade goes back into the sheath, the moon grows behind the player and a dotted line shows the reach of the current phase. Each phase is one click of the thumb, twice as loud with a crescent or more as the same click in the scenes (`push.gain` in data/katana/combat.js), and the ground around darkens a little while warnings stay bright. There is no bar and no multiplier. On release everything holds still for 0.05 to 0.12s, then the cut opens with a shake and zoom that grow with the phase. Any phase breaks a blue attack. Numbers are in §4.

**Heal (every class, Z): restores 20% of max HP spread evenly over 5s (heal in data/config.js), with a 60s cooldown on the game clock. While it runs the heal effect loops around the player and a rising three-note chime plays when it starts. Taking any damage cancels the rest of the heal; the cooldown is not refunded. It can be used while moving and attacking, but not while staggered. Its card is on the Skills page of the character screen and it has a glossary entry.**

### 6.3 Enemy attack styles

- **Lunge (white):** the enemy commits to the player's position, rushes there during the last 0.2s of the windup, and arrives exactly at the hit frame. Damage is checked only on arrival, so moving away makes it miss.
- **Red lunge (entities/LungeRush.js, `rush` in each enemy's lunge settings):** always covers its full lane, however close the player stands: 220 px for elites, legends and splitters, 190 px for shieldbearers, 360 px for Zen on Casual and Challenger, 760 px for Matt's charge (also as an echo). Apex Zen has Rift Step instead, and Kiyo's lunge keeps its own rules.
  - The warning shows the whole lane, shortened only by a wall or by water, and it never turns once it shows (§9, Aim).
  - The enemy reaches the player exactly when the ring closes. A player who walks into it earlier holds it against their body until then. After the ring it rushes on at the same speed, and the rest of the lane hurts too, once.
  - A hit stops it right there against the player's body. A dodge or a miss lets it rush past to the end of the lane, where it rests 0.3s longer (`turnaround`). Once dodged, it cannot hit again behind the player.
- **Projectile:** the enemy fires at the player. Elites and legends never fire a red or gold projectile from closer than 280 px; they lunge instead.
- **Slash:** a wide area slash (150°, 150 px radius for legends). A sweep animation plays over the last 0.12s, and the damage lands as it finishes.

Enemies differ in speed, damage, and windup time. The animation always comes before the damage. Enemies and the player have colliders: enemies push each other apart, chasing enemies stop at the player's edge, and the player can never stand on top of an enemy.

**Windup animations:** every enemy attack shows a body animation during its windup, and normal attacks also show a white preview. Both are drawn only: hitboxes, attack origins, windup times, rings, damage, and timers do not change. They follow each attack's own windup progress on the attacker's clock, so they stay in sync with hit-stop, the evade slow, and staggers. For normal attacks the animated time W is the whole windup.

**Anticipation (first 70% of W):** the drawn body pulls back opposite the attack direction with ease-out-back (about 10% overshoot), squashing along the attack axis and widening across it. The pull-back is clamped so the drawn body never passes into obstacles or past the map edge.

**Coil (last 30% of W):** the body wobbles sideways at 25 Hz and its squash bounces for 2 damped cycles at amplitude 0.04. An outline grows from 2 px to 4 px over all of W, white for normal attacks.

**Release:** at the hit frame, the body stretches to 1.25x along the attack axis for 0.04s and returns to 1.0x over 0.12s, for normal, red, and gold attacks alike. The release runs on the attacker's clock, so a hit-stop at the hit frame holds it. If a stagger cancels the windup, the body returns to rest over 0.1s.

**Tier values (W, pull-back, squash along/across, wobble):** Common 0.6s, 16 px, 0.82/1.14, 1.5 px. Elite 0.5s, 20 px, 0.80/1.16, 2 px. Legend 0.5s, 24 px, 0.80/1.16, 2 px. Zen 0.4s, 30 px, 0.78/1.18, 2.5 px.

**Previews (white only):** a projectile grows an orb at the enemy's front from 0 to 14 px radius with the same bounce. A slash (legends and Zen) winds the body back 25 degrees with the same easing and outlines the slash area at 25% opacity, growing to full radius over the anticipation. Lunges have no preview, and no attack shows a line toward its target.

**Red and gold windups:** the body animation runs over the neutral part of the windup only, where the neutral time is the windup minus the ring time (0.5s, the same config value as the cue). Anticipation is the first 70% of the neutral time and coil the last 30%, with the same per-tier pull-back, squash, and wobble as normal attacks. When the ring appears, the coiled pose holds for the whole ring phase: the squash, the 4 px outline, and the wobble at the same amplitude. Red and gold attacks show no ground preview. The body outline uses the attack's color for the whole windup, including the ring hold: red #ff4d4d or gold #ffc83d, growing from 2 px to 4 px and holding at 4 px during the ring (config telegraphOutlineColorEnabled, default on; when off, the outline is white). The config flag windupAnimationOnTelegraphedAttacks (default on) turns the body animation off, leaving red and gold attacks with only their colored cue.

### 6.4 Attack timing and success frames

Every red and gold attack follows one timeline, measured on the game clock rather than on frames drawn, so success is exact:

1. **Windup:** the enemy charges the attack with no color.
2. **Cue:** a ring in the attack's color (red or gold) shrinks onto the enemy over the last 0.5s of the windup and closes exactly at the hit frame, never earlier or later.
3. **Hit frame:** the attack lands. This single moment is what every defensive input is judged against.

| Player input | Success condition |
| --- | --- |
| Parry (melee) or evade (ranged) against gold | Space was pressed within the 0.35s before the hit frame, up to and including the hit frame, measured on the attacker's clock |
| Dash against red or gold | The dash's invincibility (0.25s from the press) covers the hit frame. A dash within the 0.25s before the hit is also a perfect dodge (section 6.2) |
| Space with no gold hit in time | Flag off: the press is ignored. Flag on: the stance ends after 0.35s with no recovery and no cooldown |

- The cue lasts 0.5s (one config value). The parry and evade window (0.35s) is shorter than the cue, so Space must be pressed after the ring appears, within its last 0.35s.
- Listed windups already include the cue: for example, legend gold 1.1s is 0.6s of neutral windup plus the 0.5s cue.
- For projectiles, the hit frame is the moment the projectile reaches the player. The ring closes on the projectile at impact, and the cue starts 0.5s before impact. Gold projectiles fly at 400 px/s, and enemies never fire a red or gold projectile from closer than 280 px (they lunge instead), so the flight lasts at least about 0.5s.
- Game logic runs on a fixed timestep (60 updates per second). Every gameplay timer (windups, recovery, cooldowns, stagger, invincibility, windows) runs on the game clock, so hit-stop and the pause menu freeze them. Inputs are stamped with the game clock and read before the hit resolves, so a press on the hit frame still counts.
- Evade's slow affects only enemies and projectiles. The player's clock is unaffected. The cue and the parry and evade window are measured on the attacker's own clock, so the slow stretches them in real time but never changes which part of the cue the window covers.
- Recovery starts at the hit frame (for projectile attacks, when the enemy fires).
- **Hit-stop:** a successful parry or evade freezes the game clock for 0.2s; a perfect dodge freezes it for 0.1s. Visual effects keep running on real time during the freeze.
- **Hit recoil:** when the player’s normal attack (sword swing or normal arrow) hits an enemy other than Zen, the enemy’s body bounces 6 px away from the hit and settles back over the same 0.1s as its white hit flash (out in the first 30% with ease-out, back with a smooth ease). It is drawn only, so the enemy’s real position, movement, attacks, and timers are never affected. This is the weight a normal attack carries.
- After a parry's hit-stop, everything runs at 0.3x speed for 0.3s of real time. The parried enemy (boss included) is staggered for 1.0s from the end of the hit-stop; the stagger replaces its recovery, so it picks its next attack with no extra wait.
- After an evade's hit-stop, enemies and projectiles run at 0.5x speed for 1.5s. The player is unaffected, and there is no global slow-motion. A new evade success during the slow resets it to 1.5s; it does not stack.

### 6.5 Target lock

Every class turns to a marked enemy by itself, for easier aiming and for phones (systems/TargetLock.js, numbers in data/targetLock.js, switched on by targetLock in a class's entry). Player texts call it "your target", so it is never confused with the Mage's marks.

- **Who is marked:** the enemy the player is fighting, then a boss, then the nearest within reach. Four bone-white brackets show it.
- **How long:** until it dies or gets too far away. Pointing at another enemy for 0.12s switches.
- **With nobody marked:** everything goes toward the cursor.
- **Never aimed:** dashes, Gale Step and Trade Places go the way the player moves, or toward the cursor when standing still.

| Class | Marks within | Lets go at |
| --- | --- | --- |
| Swordsman, Ronin, Reaper, Assassin | 340 px | 420 px |
| Archer | 335 px | 365 px |
| Mage | 288 px | 318 px |
| Summoner | 238 px | 268 px |

**Close-range classes:** attacks, heavy attacks, E skills and ultimates all go to the marked enemy.

**Classes that shoot (entities/SkillAim.js, tests/shooterAim.test.mjs):**

- **Reach:** matches how far the normal shot flies, and grows with it: claw waves of One Heart, and bolts while a boss holds the player.
- **Normal shots:** fly at the marked enemy, aimed up to 50 px ahead when it walks. They never follow it, so it can still dodge.
- **Heavy attacks:** go to the cursor while they charge. Charging never switches the mark.
- **Aimed skills and ultimates (aimed in their data):** Starfall, Rush, Wildfire, Undertow, Zero Star, Eye of the Storm, The Great Hunt, Falling Mountain, Cinderfall and Stillwater. A quick press aims at the marked enemy. Holding the key for 0.2s aims with the cursor and shows the area, and letting go uses the skill. A dash, a stun, a pause or leaving the window drops it without using it.
- **Other skills:** Gale Step, Trade Places and One Heart work the moment the key goes down.
- **Walls:** enemies in sight are marked first. A marked enemy behind a wall for 0.6s loses the mark to one in sight, unless the cursor is on it.
- **Beasts:** keep attacking the last enemy a bolt hit (§4), so they follow the mark from the next bolt on.

## 7. Stats and Damage

### 7.1 Stats

| Stat | Role |
| --- | --- |
| Max HP | Survivability |
| Damage | Attack power |
| Attack speed | Rate of attacks |
| Penetration (%) | Ignores a percentage of the target's defense |
| Movement speed | Mobility |
| Defense | Reduces incoming damage |

Stats come from the class and the level; there are no stat points. Damage, max HP and defense start from shared bases (5, 20 and 10) times the class multiplier (melee 0.95 / 1.2 / 1.2, ranged 1.1 / 0.85 / 0.8, summon 1 / 1 / 0.95, mage 1 / 0.9 / 0.9, katana 1 / 0.85 / 0.85, scythe 1 / 1 / 0.8, dagger 1 / 0.85 / 0.8) and grow ×1.1067 per level (statGrowthRate), so each doubles about every 7 levels and level 75 matches what level 100 had at the old ×1.0787 rate. Penetration grows by the same step every level and reaches its full 30% exactly at level 75, for every class. Growth stops at level 75 (maxGrowthLevel): from 75 to 100 every stat, penetration and the defense constant K stay at their level 75 values, for players and enemies alike. Attack speed and movement speed are fixed per class. Final stat = (base + level growth + flat modifiers) × (1 + percent modifiers), computed in StatSystem.js. Zephyr Draw is a flat modifier on attack speed; each modifier is tagged with its source so items and buffs can add and remove them later. Values live in data/config.js and data/classes.js.

| Stat | Melee level 1 | Melee level 20 | Ranged level 1 | Ranged level 20 | Summoner level 1 | Summoner level 20 | Mage level 1 | Mage level 20 | Ronin level 1 | Ronin level 20 | Reaper level 1 | Reaper level 20 | Assassin level 1 | Assassin level 20 | Growth |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Max HP | 24 | 165 | 17 | 117 | 20 | 137 | 18 | 124 | 17 | 117 | 20 | 137 | 17 | 117 | ×1.1067 per level |
| Damage | 4.8 | 33 | 5.5 | 38 | 5 | 34 | 5 | 34 | 5 | 34 | 5 | 34 | 5 | 34 | ×1.1067 per level |
| Attack speed (seconds per attack) | 0.8 | 0.8 | 0.75 (0.5 with Zephyr Draw) | 0.75 (0.5 with Zephyr Draw) | 0.9 | 0.9 | 0.8 | 0.8 | 0.5 | 0.5 | 0.42 | 0.42 | 0.36 | 0.36 | None |
| Penetration | 0% | 7.6% | 0% | 7.6% | 0% | 7.6% | 0% | 7.6% | 0% | 7.6% | 0% | 7.6% | 0% | 7.6% | +0.4% per level, max 30% |
| Movement speed | 190 | 190 | 210 | 210 | 200 | 200 | 205 | 205 | 215 | 215 | 200 | 200 | 220 | 220 | None |
| Defense | 12 | 82 | 8 | 55 | 10 | 65 | 9 | 62 | 8.5 | 58 | 8 | 55 | 8 | 55 | ×1.1067 per level |

**How stats are shown:** max HP, damage, defense and movement speed are whole numbers, rounded up, with commas (15,000) and no unit (systems/WholeNumber.js). The HP bar, damage numbers and shield amounts follow the same rule. This only changes what is shown: fights use the exact values. A level gain is the difference between the two numbers shown, and is left out when they are the same. Attack speed keeps its seconds and penetration its percent. Exp amounts have commas too.

**How multipliers are shown:** as percents of damage with commas, so ×2.4 is 240% and ×10 is 1,000%, on skill pages, class paths, scrolls, combo totals, the charge readout, the guide and the glossary. Data keeps the plain multiplier; a text writes `{multiplier%}` and TutorialText turns it into the percent. This document writes multipliers with ×.

### 7.2 Damage function

All damage dealt and received goes through **one single function** that reads the attacker's attack stats and the receiver's defensive stats. Class passives multiply damage dealt or taken inside it, a target weakened by Zero Star takes more, and an Aegis or Last Dawn shield absorbs what is left before HP is lost (§4.1).

Logic:

- Effective defense = defense × (1 − penetration)
- Final damage = attack damage × attack-type multiplier × level factor × K / (K + effective defense), where K = 100 × 1.1067^(min(defender level, 75) − 1) (defenseConstant 100), so defense that grows with level blocks the same share of damage at every level.
- Attack-type multipliers (normal ×1, red ×1.5, gold ×3, parry counter ×2) are passed into the same function. On Casual and Challenger, Commons, Elites and Legends deal red ×1, and Legends deal gold ×2 (`damage.early` in config)
- Level factor = 1 + 0.03 × (attacker level − defender level), at most 1.3, so a lower-level attacker deals less damage to a higher-level target. Minimum damage is 1 so hits never fully nullify.
- **Most a level gap can take away:** the player's hits on enemies lose 30% at most on Casual and Challenger, and 70% at most on Apex (maxLevelLoss in difficulty.levels). Enemies' hits on a stronger player can lose up to 70% everywhere (levelFactorMin).

- **Poison (Kiyo only, §9.5):** takes 0.7% of max HP a second for each dose, up to 3 doses for 6s after the last one. It goes past defense, shields, Untouchable and a Totem, never interrupts a heal and always leaves 1 HP. It has its own way in, `DamageSystem.drain`.

Diminishing returns keep high-defense builds from becoming immune and work cleanly with percentage penetration.

## 8. Progression

- Defeating enemies drops exp materials. Materials stay in the inventory until they are spent on levels in one step on the Level page of the character screen.
- Materials: each difficulty has its own three materials, Shard (common), Crystal (rare) and Core (epic), worth 10 / 50 / 250 exp on Casual, 50 / 250 / 1,250 on Challenger and 250 / 1,250 / 6,250 on Apex (data/items.js). A stack holds up to 9,999.
- **Old materials (MATERIAL_WORTH in data/items.js, systems/MaterialWorth.js):** Casual and Challenger materials are worth 2% on Apex (at least 1 exp: 1 / 1 / 5 and 1 / 5 / 25), so farming at the level 50 cap before Zen gives no head start: 5 Legends buy no level, 10 buy one and 50 buy seven. Casual materials keep their full worth on Challenger. Before the trip to Apex, materials that still fit under the level 50 cap are spent on levels, so nobody loses what they had not used yet. The Level page at the Challenger cap, the arrival message, the inventory and the glossary tell the player. Without the extra exp, 50 to 80 takes roughly 6 to 7 dungeons, or fewer with quests (about two levels each up to level 75).
- **Drops: a kill is worth the tier exp × (1 + 0.1 × (enemy level − 1)) × the difficulty's exp multiplier (Casual ×4, Challenger ×8, Apex ×1.5; expMultiplier in difficulty.levels), with common 10, elite 35 and legend 150, so an elite is worth 3.5 commons and a legend about 4 elites. On Challenger, enemies in the soft start (§9.1) give less: half at enemy level 20, rising evenly to the full amount at level 45. Enemies on the Apex map give only a fifth (overworld.expShare), so dungeons and quests are the main source of exp there. The value splits into the difficulty's materials, largest first; any leftover drops one more smallest material with a chance of leftover / its value, so the average matches the exp exactly. Drops pop out of the body over 0.4s, merge with matching drops within 40 px after 2s, are pulled to the player within 250 px (magnetRadius), and vanish after 60s, blinking for the last 5s. At most 100 drops exist at once; the oldest merges into its nearest match. Legends drop at their explosion, and enemies killed by an explosion drop too.**
- Inventory: picked-up materials go to the inventory, shown as a satchel grid on the Inventory page of the Journal. Materials are not converted there; they are only spent from the Level page of the character screen. Choosing an item shows what it is and does; for a usable one the big button says Use, or the reason when it cannot be used (§10.5).

**Starting values**

- Difficulties are named Casual (difficulty 1), Challenger (difficulty 2) and Apex (difficulty 3); players see them as three worlds: the place name is large and "World 2 of 3 · Challenger" is the small label (ui/WorldName.js), on the loading screen, the world map, the save cards, the pause menu, the Save Book, the trip and the end screen. The HUD shows the difficulty name. Level caps: 20 at Casual, 50 at Challenger, 100 at Apex. Apex is the cap for now.
- Leveling (one step): press C or click the character button to open the character screen, which pauses the game. It opens on the Level page when a level is affordable and no lock applies, otherwise on the last page used. The Level page shows a target level (start: the next level) chosen with − / +, Max or the mouse wheel, and LevelPlanner (systems/LevelPlanner.js) picks the materials to spend: largest first without going over, then the smallest single stack that covers the rest. Clicking a material chip adds one, right-clicking or Take back removes one, never below what the target needs. Level Up (or Enter) spends them and reaches the target at once. Exp beyond what the levels cost is kept as level progress toward the next level and shown on the progress bar; at the level cap the leftover is refunded as materials, largest first. If the target cannot be reached, the page shows how much more exp is needed. Cost up to level 76 = half of round(10 × level^1.3) (leveling.early: upTo 75, share 0.5; halved 2027-01-01): 5 at level 1, 230 at level 19 and 1,370 from 75 to 76; about 2,000 exp in total to reach level 20, 17,000 to reach 50 and 44,000 to reach 75. A save whose stored exp is more than its level now needs keeps it: the rest comes back as materials when it loads (SaveSystem.fitProgress). From level 76 a late curve takes over (leveling.lateCurve: startLevel 76, endLevel 100, endCost 9,000, firstStep 50): each level costs more than the one before by a step that itself grows about 12.4% every level (+50, +56, +63 … +654, +735), solved so that reaching level 100 costs exactly 9,000. The late curve itself is not halved, so 76 to 77 costs 2,789, about twice as much as 75 to 76. Levels 75 to 100 cost about 114,200 exp (158,200 in total from level 1). Since stats stop growing at 75, these levels only add level factor, so there is little to gain from grinding past 75. The curve is left for players to discover: no tutorial or glossary text mentions it, and the level progress glossary entry no longer shows the cost formula.
- Leveling is locked at the level cap, in the boss room, for 0.4s after dealing or taking damage (combatGrace), and while any enemy is chasing, winding up, recovering or staggered. The Level Up button shows the reason and the time left.
- A level-up raises max HP and heals by the same amount, so 14 / 24 becomes 17 / 27 when max HP grows by 3. The rest still needs the Heal skill. On the Level page the level number pops, an ink splash ring grows from 40 to 220 px over 0.5s, ink flecks burst, "LEVEL UP!" is stamped in gold ink (scale 1.6 → 1.0 over 0.15s with ease-in, then a 3 px shake over 0.1s), the stat rows count up with green +X gains held for 6s, the character pops 1.0x → 1.15x → 1.0x over 0.3s with a soft green glow, and the level-up sounds play. When the screen closes, if any level was gained while it was open, the heal effect plays around the player in the world for 0.8s. The game saves after every level-up.

- Hexa Crystals are kept in the same inventory (up to 3), are never used for leveling, and are spent on class upgrades (§4.1).
- Penta Crystals (up to 99) drop from Legends and rank S dungeon bosses, are never used for leveling, and are spent on minor upgrades (§4.1).
- Octa Crystals come from rank A dungeon bosses, are never used for leveling, and are spent on the final class (§4.1).
- Totems (up to 3) come from some quests (§10.3) and are never used for leveling. A deadly hit breaks one instead (TOTEM_BREAK in data/items.js, systems/TotemGuard.js): the player keeps 30% HP, nothing hurts them for 2s, and enemies within 220 px are pushed 130 px away (bosses aren’t). It works everywhere: once per boss fight, and once every 3 minutes elsewhere; both are saved. Second Dawn and Last One Standing go first, so no Totem is wasted. The moment plays as a 2.05s scene that stops the game like an ultimate (cinematics/TotemScene.js, numbers in data/totemScene.js): the screen goes dark with one heartbeat, the Totem spins up out of the player until it fills the middle, its eyes light up, it cracks three times and bursts, and its light flows back into the player. Only then are the enemies pushed away and the 2s of safety start. It cannot be skipped, held keys and fingers keep working after it, and if another scene is playing it waits for the end of that one. A status icon shows whether one is ready. A fall still costs the level.
- **Saved from death (cinematics/RescueScene.js, data/rescueScenes.js):** every effect that stops a deadly hit has its own scene of about 2s, and the game stands still for it. It can’t be skipped, held keys and fingers carry on after it, it flashes once (weaker with Reduced Flashes), and the safety starts when it ends. HP and limits are set at once. Only one plays at a time: it waits for any other scene.
  - **Totem:** it spins up, cracks and breaks in two (TotemScene).
  - **Not Done Yet (Reaper, §4):** his spilled blood flies back into him, two eyes and a huge grin open in the dark, and his scythe cuts the grin in half (GrinScene).
  - **Second Dawn (blessing):** night, then the sun rises behind the player and petals fly (DawnScene).
  - **Last One Standing (title):** a battlefield of broken swords at dusk, where a gold banner slams down behind the player and unfurls (BannerScene).
- **Limits:** items with a limit (§10.5, and Totems) show it as 5/5 in the inventory, gold when full, and “Carry up to 5” in their description. Walking up to one that doesn’t fit shows “Full 5/5” above it with a soft knock, once per approach. The last one that fits says “Campfire Kit 5/5”.
- **Dungeon exp:** enemies in a dungeon give 1.2× the exp of the same enemy at the same level outside (DUNGEON_RULES.expBonus). Chests are worth a set number of dungeon Legends and add roughly half as much again, like camp chests.

## 9. Enemies

| Tier | Shape | Attack types | Attack styles | Exp |
| --- | --- | --- | --- | --- |
| Common | Triangle | Normal | Lunge | Lowest |
| Elite | Square | Normal, red | Lunge, projectile | Medium |
| Legend | Pentagon | Normal, red, gold | Lunge, projectile, slash | High |
| Boss | Octagon | Normal, red, gold | Lunge, projectile, slash | n/a |

- Map enemies have a detection range; entering it starts the fight. It is first alerted for 0.6s (alertDuration): it turns to the player, does a short startle squash, and shows a white double exclamation mark above it, then starts chasing. An enemy gives up when the player is 1.5× its detection range away and searches the last place it saw the player for 2.0s, then walks back to its spawn point. While walking back and while standing at its spawn point, it heals 20% of its max HP per second until full (returnHealPerSecond), so damage dealt from outside its reach does not stick; healing stops as soon as it chases again. While it heals, the heal effect loops around it, fading in and out over 0.2s. Heal effect (player heal, level-up, and enemy healing): an 11-frame loop at 0.08s per frame (0.88s) in lime #b8ff00, leaf green #82d259 and a dark teal outline #385655. A ground ring at the feet draws in from left to right, lime light streaks rise from it, and lime plus signs and small rings float upward above; then the streaks lift off and shrink, the particles thin out, and the ring erases from left to right. Each heal starts from the first frame with a fresh random seed, and every loop gets a new layout: 5–8 streaks at jittered spots with random heights and leans, 9–14 particles at random spots rising at different speeds, the ring sweeping left-to-right or right-to-left, and the ring 10% wider or narrower. Each loop starts with a soft sparkle sound: 2–4 quick ascending sine plinks from a random base note with slight detune and uneven spacing, over a faint high shimmer. It plays for the player at volume 0.07, and for enemies on screen at half that. Chasing enemies path around obstacles: when an obstacle blocks the straight line to the player (or to their spawn point when returning), they follow a grid path (40 px cells, recomputed every 0.4–0.55s or when the player moves more than 60 px) and walk straight again once the line is clear. Enemies only start an attack when nothing blocks the line to the player.
- Four legend enemies spawn in the corners of the map. A roaming legend (one on Casual, four on Challenger, five on Apex; roamingLegends in data/areas.js) also spawns at a random open spot, at least 800 px from every other legend and its corner, at level (difficulty level cap − 1): 19 on Casual and 99 on Apex. On Challenger it spawns 4 levels above the player, up to 49 (levelLeads.roaming). After it is defeated it respawns 60s later at a new random spot at least 800 px from the player (roamingLegend in data/enemies.js).
- Common and elite enemies spawn across the map: 25 commons and 12 elites on Casual, 50 and 24 on Challenger, and 125 and 60 on Apex (the area's population multiplier), camp members included, never within 600 px of the player's start or of the boss entrance, and never near the corners. A defeated enemy respawns after 20s at least 800 px from the player; legends respawn in their own corner.
- **Faces:** every enemy has a face that follows what it is doing (data/expressions.js; chosen by ai/EnemyExpression.js, drawn by render/FaceRenderer.js). Calm when idle, wide-eyed when it notices the player, determined when chasing, sly when circling, worried when backing off, puzzled when it has lost the player and relieved on the way home. Winding up: gritted teeth for a normal attack, a red-eyed roar for a red one and a gold-eyed grin for a gold one, growing until the hit. Then a short attack face and tired panting; also hurt when hit, dizzy when staggered, frightened at 25% HP or less, smug after a feint or a dodge, and laughing when the player falls. A feint shows the same face as a real attack until it is cancelled. The face looks where the enemy is facing, a change pops in over 0.14s, and it never affects gameplay. Zen has a set of his own (§9.3).
- **Death: the moment an enemy's HP reaches 0 it leaves combat: it has no hitbox, makes no attacks, takes no more damage, and its exp materials drop immediately (legends drop theirs at the explosion). Death animations never block or slow the player. Zen has his own defeat cinematic instead (see §12).**
- **Common death (wisp, 1.15s):** the body squashes and pops in a burst of light with a quick ring, and 7 violet wisps curl upward and fade, with a soft pop and airy chime.
- **Elite death (shatter, 1.45s):** cracks of light spread while the body shakes for 0.26s, then it flashes and breaks into shards that fly 26–74 px, spin, settle and fade, with a glassy break. At most 30 enemy remains show at once.
- **Practice target death (puddle, 2.0s), used in the tutorial:** 0–0.25s: the body flattens to 35% height and widens to 150% with an ease-out bounce, its corners round until it is a circle, and its color shifts to #cdbdf5. 0.25–0.4s: it settles into an ellipse puddle at 70% opacity with radius 1.4× the enemy radius (common) or 1.6× (elite), and two ripple rings expand from the center to the puddle edge over 0.5s. 0.4–1.4s: the puddle holds and throws droplets (6 for common, 10 for elite, 3–5 px) that fly out 20–40 px and land over 0.35s with a bounce. 1.4–2.0s: the puddle shrinks to nothing and fades out. At most 30 puddles show at once; the oldest goes first.
- **Legend death (fuse, explosion, crater):** the dead legend stays at its spot for a 1.0s fuse on the game clock. 0–0.5s: it shakes from 2 px to 5 px at 30 Hz, flashes red and white at 4 Hz, pulses up to 1.08× scale, and a red circle of the blast radius fades in to 15% opacity. 0.5–1.0s: the shake grows from 5 px to 8 px, the flash speeds up to 12 Hz, the pulse reaches 1.15×, the blast circle rises to 35% opacity with a 3 px red outline, and the standard red cue ring shrinks onto the legend, closing exactly at the explosion. The blast radius is the legend's radius + 25 px.
- **Explosion:** at 1.0s the legend explodes. The player and every enemy inside the blast radius are hit through the single damage function with the dead legend's stats and the red multiplier (×1.5, or ×1 on Casual and Challenger), with the same effects as a red attack, including the stagger (0.7s on the player, 1.0s on enemies), and red damage numbers. A dash can avoid it like any red attack. Enemies killed by the explosion drop their materials (config explosionKillsGiveExp, default on), and a legend killed by an explosion runs its own fuse and explodes in turn. Visuals: a 0.08s white flash, a 0.08s hit-stop, a red ring expanding to the blast radius + 60 px over 0.3s, a 10-frame cartoon burst drawn with canvas shapes at 0.06s per frame (0.6s): a yellow flash, a spiky gold star with white highlights, a splatter of droplet streaks, then a ring of rounded chunks that turns from yellow to brown to dark specks as it spreads and thins out, an 8 px camera shake for 0.2s, and a zoom from 1.00 to 1.04 over 0.06s and back over 0.2s.
- **Crater:** a dark circle (#1c1c24 at 70% opacity) with a thin scorched orange-red glow ring (3 px, 50% opacity) at the death spot, the same radius as the blast. It stays at full opacity for 3.0s (craterHoldTime), then fades over 2.0s (craterFadeTime). It has no gameplay effect.
- Enemy behavior: each enemy has a brain made of separate behaviors (approach, strafe, retreat, flank, hold, feint, heavy dodge) and a per-tier profile in data/enemies.js (preferred ranges, attack choice by distance band, strafe and retreat settings, reaction delay, turn rate, aim lead, feint and dodge chances), so a new enemy type only needs a new profile.
- Far-off enemies: idle enemies more than 1200 px from the player update only every 0.5s and are not drawn (AI_LOD in data/enemies.js). Enemies that are fighting or walking home always update fully.
- Perception and movement: decisions use where the player was one reaction delay ago (common 0.35s, elite 0.25s, legend 0.15s, Zen 0.1s). Turn rate limits how fast facing and moving direction change (common 180°/s, elite 270°/s, legend and Zen 360°/s); an enemy standing still can start moving in any direction. Strafing runs at 0.8× and retreating at 0.9× the tier move speed. Enemies keep about 30 px apart, steer around obstacles and the map edge with 3 feeler rays of 80 px, and walk around ponds unless they are chasing the player.
- Aim: lunge and projectile targets use the player position plus the player velocity × the time until impact × the aim lead (common 0, elite 0.5, legend 0.8, Zen 1.0). White attacks lock their aim at 70% of the windup, so every attack can be sidestepped. **Red and gold attacks lock it the moment their warning shows, 0.5s before the hit, and never turn after that** (`keepsAim` in entities/Enemy.js). This covers lunges and slashes of every enemy, Zen on Casual and Challenger, the dungeon bosses, Pash's One Step, and Kiyo's lunges, Tail Sweep, coils and Drag Under. Apex Zen locks at the start of the windup. Red and gold shots fly straight once fired.
- Common: walks straight at the player with a ±10% speed wobble over a 1.5s period and lunges within 160 px.
- Elite: fires projectiles from 200–300 px and lunges inside 200 px. Before a lunge from 120–200 px it strafes for 0.5–1.0s in a random direction. If it chose a projectile with the player within 120 px, it retreats until 200 px away (at most 0.6s), then fires. Within 120 px it picks lunge or projectile at even odds. Red projectiles still need 280 px; closer than that the elite lunges instead.
- Legend: chooses by distance. Under 200 px: slash 60%, lunge 40%. 200–320 px: lunge 50%, projectile 30%, reposition (a 0.5–1.0s sidestep) 20%. Over 320 px: projectile 70%, approach or flank 30% (half each). A flank circles about 70° to one side of the player on a route around obstacles and ponds, for at most 3.5s. After a slash, 35% of the time it follows with a lunge 0.4s after the slash recovers.
- Windup variation: for legends and Zen, the neutral part of red and gold windups varies by a random ±0.1s per attack (neutralVariation). The 0.5s ring time never changes, and the windup animation follows each attack's actual length.
- Feints (legends and Zen): 15% of attack starts begin a windup and cancel it at 70% of the neutral part (70% of the whole windup for normal attacks), so the cue ring never appears. The body snaps back and its outline fades over 0.1s, then the enemy recovers for 0.2s. 60% of the time the real attack follows 0.25s after the cancel. There are never two feints in a row, and feints do not count toward Zen's weights or guarantees. When Zen plans combos (§9.3), the same attack follows the feint.
- Heavy dodge (elites, legends, and Zen): when the player releases a heavy attack and the enemy is inside its area (the melee dash lane or sword fan, or the ranged heavy arrow's 400 px line), it rolls once with a 30% chance (heavyDodgeChance). On success it reacts instantly, like the player pressing dash: it dashes 180 px sideways out of the lane in 0.15s (shortened by obstacles and ponds, toward whichever side has more room) and is invincible for 0.25s, so a heavy that reaches it during the dash passes through. It flashes white for 0.06s, leaves 2 afterimages that fade over 0.2s, and shows a "Dodged" text. Only enemies that have noticed the player can dodge: asleep, idle, busy in a camp or walking home, they never do. Elites and legends dodge while alerted, approaching, strafing, or recovering, and legends also mid red or gold attack (during the windup or lunge). Zen can dodge at any time, mid-attack included, except while staggered. A dodge mid-attack cancels that attack and the enemy picks a new one. Each enemy then waits 4.0s before it can dodge again. The Ronin's Moon Draw lands the instant it is released, so nobody inside its reach can dodge it. The Reaper's Drink cuts several times while following its target, so a dodge avoids only the cuts of its first 0.25s; the weak swing without blood can be dodged in full.
- **Who an attack is aimed at (quarry in entities/Enemy.js):** every enemy and boss asks quarry(world) where to go and where to aim. It is the player, or the Assassin's clone when one stands within 420 px of the enemy, the nearest one first. An attack that has begun keeps its aim (aimedAt), and an enemy whose target changes forgets how the old one moved, so it never aims far ahead by mistake. Who gets hit is always the real player, if they stand in the attack: a clone has no HP. Raiders of a defense quest, blue attacks, Zen's Apex skills and Worldfall, and Kiyo's lake ring ignore clones.
- **Held enemies (pin, unpin and tick in entities/Enemy.js):** the Assassin's domain can hold an enemy. Its attack is cancelled, it does not move, think or get pushed, and a blue attack counts as broken, but stuns, slows and the arena's safe stun run out as usual. Everything that updates enemies calls tick, which chooses between update and endure. Whoever is under ground or under water is held the moment they come up.
- Debug view: config aiDebug (default false) draws each enemy's current behavior name above it, the preferred range for its planned attack as thin circles, and a marker at the aim point when its aim locks.

### 9.1 Enemy starting stats (proposed, difficulty 1)

| Stat | Common | Elite | Legend | Boss (Zen) |
| --- | --- | --- | --- | --- |
| Level | 1–8 | 6–14 | 12–20 | 18 |
| HP | 3 player hits | 8 player hits | 20 player hits | 81 player hits |
| Damage | 10 hits to kill the player | 8 hits | 6 hits | 6 hits |
| Defense | Same share as a player of its level | Same | Same | Same |
| Move speed (px/s) | 90 | 110 | 130 | 120 |
| Windup: normal | 0.6s | 0.5s | 0.5s | 0.4s |
| Windup: red | — | 0.9s | 0.9s | 0.8s |
| Windup: gold | — | — | 1.1s | 0.9s |
| Attack odds (normal / red / gold) | 100% / 0% / 0% | 50% / 50% / 0% | 20% / 30% / 50% | 50% / 30% / 20% |
| Recovery between attacks | 1.0s | 0.8s | 0.6s | 0.8s |
| Stagger on player (red / gold) | — | 0.7s / — | 0.7s / 1.4s | 0.7s / 1.4s |
| Detection range (px) | 250 | 350 | 450 | Whole room |
| Exp given, before the difficulty multiplier (×4 / ×8 / ×1.5) | 10 (+10% per level) | 35 (+10% per level) | 150 (+10% per level) | — |

Attack multipliers are normal ×1, red ×1.5, and gold ×3. On Casual and Challenger, red hits of Commons, Elites and Legends are ×1 and a Legend's gold hits ×2. A boss can have its own (`multipliers` in its data): Master Pash's red hits deal ×1 and his gold hits ×1.5. Enemy and Zen HP, damage and defense are not fixed numbers: StatSystem derives them at runtime from the hit targets above (ENEMY_STAT_TARGETS in data/enemies.js), measured against a reference player of the enemy's level (statGrowth.reference in data/config.js: ×1.025 damage, ×1.025 HP and ×1 defense, without penetration, so a new class never changes the enemies), so every fight keeps the same pace at every level and difficulty. Enemy damage is ×0.7 on Casual (difficultyEnemyDamageMultiplier). Casual also scales the HP and damage of map enemies (enemyStatScale): Common ×0.5, Elite ×0.5 and Legend ×0.8, on top of the ×0.7 damage. On Challenger, enemy levels follow the player from entry to the cap (levelRanges, levelFloors and levelLeads on the Challenger entry of difficulty.levels): Commons from 4 levels below the player up to the player's level, Elites from 1 below to 3 above, Legends from the player's level to 2 above, never past level 50. Challenger also has a soft start (softStart): enemies are weaker at level 20 and grow evenly to full strength at level 45, by the enemy's own level. At level 20, Commons and Elites have ×0.7 HP and ×0.55 damage, Legends ×0.75 and ×0.5, and dungeon enemies and dungeon bosses ×0.75 and ×0.6. Zen is not part of it. Enemies in older saves keep their level unless it is above these limits; then they come down to the limit. On Apex, Commons and Elites follow the player the same way, Commons from 4 levels below the player up to the player's level but never above 80, Elites from 1 below to 3 above but never above 90 (levelCeilings). Until the player reaches level 65 (the easing setting) both also have ×0.85 HP and damage. Legends stay at 80–100, never below the player's level. On the Apex map they deal ×0.5 damage (overworld.statScale); Legends in dungeons do not change. The player's level is read when each enemy spawns, so enemies already on the map keep their level. The roaming legend stays at 99. Zen's stats come from level 18 on Casual, 45 on Challenger and 90 on Apex. He has ×0.8 HP and damage on Casual (on top of the ×0.7) and ×0.85 HP and damage on Challenger (enemyStatScale.boss). On Apex he has ×0.9 HP and ×0.8 damage and fights as level 105 (§9.3). Dungeon bosses on Apex have ×1.2 HP and ×0.5 damage, and Qyrie’s copies ×0.5 damage (enemyStatScale), so their fights are long but forgiving.

### 9.2 Dungeon enemies

Found only in dungeons, next to commons, elites and legends. Numbers are in data/enemies.js (DUNGEON_TIERS), classes in entities/dungeon/.

| Enemy | Shape | What it does | How to answer | Ranks |
|---|---|---|---|---|
| Shieldbearer | Blue hexagon | Its 150° shield stops normal attacks and arrows from the front | Go behind it, wait for its recovery or a stun, or break the shield for 5s with a heavy; class skills and ultimates go through | C and up |
| Bomber | Pink nonagon | Runs in and blows itself up (red); allies in the blast lose 40% of their max HP | Dash away and let it hurt its allies | C and up |
| Splitter | Teal octagon | Splits into two Spawnlings when it falls | Save an area attack for the split | C and up |
| Mender | Green pentagon | Every 5s heals wounded allies in reach by 12% of their max HP after a 1.2s channel | Beat it first, or stun it during the channel | B and up, one per room |
| Burrower | Brown heptagon | Digs, follows underground where nothing can hit it, and erupts with a gold attack | Watch the mound, then dash, parry or evade | B and up, two per room |
| Caller | Violet triangle | Calls two Spawnlings every 7s, four at most | Stun it during the call | A and up, one per room |

Spawnlings give no exp.

**Dungeon bosses:** each theme has its own boss, two levels above its dungeon and worth 450 base exp. Moves, combos, ranks and brain settings are in data/dungeonBosses.js, stats in data/enemies.js, classes in entities/dungeon/, bodies in render/bosses/.

| Boss | Dungeon | What makes it different | Signature |
|---|---|---|---|
| Matt, The Rootheart | Hollow of Falling Leaves | Bark covers its front until 12 hits break it (a heavy counts as 4); its back takes 25% more damage. A charge into a pillar stuns it for 2s | Roots burst along marked lanes; later a thicket fills the room in rows with safe gaps |
| Qyrie, The Twin Moon | Vault of the Quiet Moon | Fast gold chains to parry | Splits into copies for 7s. Only the real one casts a shadow; 3 hits on it end the split, and hitting a copy makes that copy burst (red) |
| Terence, The Everfrost | Frozen Reliquary | Leaves frozen patches that slow by 40%; dashing crosses them | A 2.7s freeze over the whole room; hide behind one of the ice pillars, marked in green |
| Frank, The Last Sun | Sunken Sun Temple | Dives under the sand and erupts with a gold attack | Two sun beams turn like clock hands for 6.5s and change direction once |

- **Break bar:** a thin bar under the boss HP. Heavies fill it by 12%, parries and evades 20% (five fill it), perfect dodges 11%, broken blue attacks 25%, Matt hitting a pillar 20%. When full, the boss collapses for 4s and takes 30% more damage. Zen has none.
- **Second phase:** at 50% HP the boss roars, changes color and adds new combos to its signature.
- **Ranks:** C has one phase and slower attacks; B is the full fight; A is faster and uses its signature sooner; S is the fastest and joins the signature with other attacks (Qyrie makes two copies).
- **Brain (ai/BossBrain.js):** plans combos of 1 to 4 attacks followed by a 1.25s opening, scaled by rank. It picks by distance, corners and pillars, never repeats a combo twice in a row, and pauses after a heavy hit on the player. Zen uses this brain on Challenger, and a sharper version of it on Apex (§9.3).
- **Habits (ai/BossHabits.js):** it notices dashing too early, staying far away, and healing or charging often. This only changes which combo comes next; every attack keeps its warning.
- **Length:** tuned for 60 to 90s on Challenger, and about a fifth longer on Apex. Since then their HP went up by 20% (52 to 66 player hits) and parries break them faster, which was not measured again. Zen stays the hardest fight.

### 9.3 Boss: Zen

Zen is the octagon boss, tuned **(proposed)** to be difficult but doable at the recommended level: 18 on Casual, 45 on Challenger and 90 on Apex. Casual and Challenger use the same attacks, Apex adds six skills and an ultimate, and his brain is different on each (data/zen.js, data/zenSkills.js, data/zenUltimate.js, entities/Boss.js):

| Difficulty | Brain | How he fights |
|---|---|---|
| Casual | ai/EnemyBrain.js | Picks one attack at a time |
| Challenger | ai/BossBrain.js | Plans combos, reads habits and leaves openings |
| Apex | ai/ApexBrain.js | The same, but he studies how the player dodges, mixes in his six skills and uses his ultimate once per fight |

- **Attack pool:** 3 normal attacks (lunge, 3-shot projectile, slash), 2 red attacks (lunge, slash), and 2 gold attacks (slash, projectile).
- **Selection (Casual):** a random weighted pick, 30% normal, 40% red, 30% gold, never the same attack twice in a row, with a 0.8s pause between attacks. The two guarantees below back this up; with both set to 2, the actual mix comes out near 26% normal, 42% red, 32% gold at close range.
- **Red guarantee (Casual):** if red has not triggered after 2 normal attacks, the next attack is red unless a gold attack triggers.
- **Gold guarantee (Casual):** if gold has not triggered after 2 red attacks, the next attack is gold.
- **Combos (Challenger and Apex):** up to 4 attacks, 0.28s apart (0.24s in the triple slash), then an opening of 1.5s on Challenger and 1.3s on Apex. He chooses by distance, corners and the player's habits (§9.2), never uses the same combo twice in a row, and holds back while the player is stunned. If the player is out of reach, he swaps the next attack for one that reaches farther. In his second half (below 50% HP on Challenger, 60% on Apex) he adds two longer combos on Challenger and five on Apex.
- **Fair warnings:** windups are never shorter than on Casual, and some combos hold an attack 0.3–0.4s longer. He has no break bar, so a parry is what stops him: it ends the whole combo. On Apex, answering a skill the right way stuns him too.
- **Apex stats:** he is level 105 with the stats of level 90, 10% less HP and 36% less damage (20% less than the first version, except for his ultimate); his defense stays the same. The level gap weakens hits on him by 70% at most, the same limit as every other enemy on Apex, and it raises his own damage as usual (§7.2).
- **His own style (Apex, data/zenStyle.js; art in render/zen/):** his plain attacks work differently here. Warnings are never shorter than on Casual, and he can still feint them. **Fixed aim:** every attack aims once, when its warning appears, and never turns after the player (at most 90 px ahead of a moving player). A thin crack in the World Cut warning shows where the tear will open. He swings his whole body through a hit and keeps a fierce face for 0.34s (animation/ZenAnimator.js). Planned next steps are in docs/specs/zen-apex-style.md.

  | Attack | What happens | Answer |
  |---|---|---|
  | World Cut (white, 0.4s) | A slash (0.85 of a hit) that leaves a curved tear 215 px away. It snaps shut after 0.75s for 0.45 of a normal hit | Stay close to him, or step past the tear |
  | World Cut (red, 0.8s) | The same slash in red, leaving a straight tear 560 px long that shuts after 0.85s | Dash the slash, then step aside |
  | Rift Step (white 0.55s, red 0.9s) | He steps into a rift and comes out beside the player with a cut (0.9 of a hit, 200 or 230 px). The way out and the danger area show from the start and never move | Leave the area, or dash |
  | Broken Stars (white, 0.5s) | Five pieces of a world circle him and fly one by one in one of four rhythms, 0.35 of a hit each. Each one glows and shows its line 0.24s before it flies | Keep moving; stunning him shatters the ones left |

- **Dash memory (Apex, ai/DashMemory.js):** he watches which way the player dashes during his attacks. After two dashes to the same side he aims there: Rift Step comes out on that side, gold shots 84 px, and his 3 shots by their spread. Dodging the last attack of a combo to that side again draws one extra Rift Step, the note “That side. Again.” and an opening half as long. One dash to the other side makes him start over.
- **Greed (Apex, ai/GreedWatch.js):** healing for 0.35s, or holding a charged heavy for 0.8s, draws a quick combo, at most every 6s: Rift Chain against a heal, Swap against a heavy, or lunges and slashes while those rest. It never cuts an opening short.
- **Changed combos (Apex, ai/ComboBook.js):** a combo that misses the player twice in a row comes back with different attacks. One hit restarts the count.
- **Fakes (Apex):** he feints 40% of the time instead of 15% against players who often dash too early.
- **Who he is:** quiet, not angry. He lost his laughter in the first gate, and nothing in his face smiles until the true ending.
- **Faces (ai/ZenExpression.js, data/zenFaces.js):** calm half-closed eyes and a flat mouth. Eyes narrow for normal and blue attacks and turn red or gold for colored ones, growing as before; lowered while he recovers, shut tight when stunned, a 0.12s blink when hit, tired at 25% HP, closed while an Old Friends echo appears, in Stillness and during All Four. He does not react to feints or dodges. When the player falls he closes his eyes, then lifts them and carries them toward the portal (cinematics/CarryOut.js, 2.6s the first time, 1.4s after that; Enter skips). Once The Door has been played, he also sets their weapon down beside them. On Apex, grief shows from half HP. After the true ending he is calm, with the faintest smile. Faces never change an attack or its timing.
- **Lines (data/zenLines.js, cinematics/SpokenLine.js):** words appear 0.28s apart, each with one low tone, and paired lines are 0.9s apart. Difficulty lines play after the name card on the first visit only; the intro waits for them and Enter still skips.

  | When | First | Then |
  |---|---|---|
  | Casual, intro | “Go home.” | |
  | Challenger, intro | “You came back.” | “They never could.” |
  | Apex, intro | “I once… counted five.” | “Once.” (every sound stops) |
  | Apex, below 60% HP, once per fight | “…Don’t let her watch.” | |
  | Apex, All Four, one with each friend and the last with his own blow | “One.” “Two.” “Three.” “Four.” | “…Five.” |
  | The last fight, intro, first visit | “You know now.” | “And you still came.” |
  | The last fight, at the end | “Go on.” | “…Why?” |
  | Every rematch after the ending, in turn | “Did she laugh today?” | “Again? …All right.” |

- **Flowers:** four lie on the floor of his room from the first fight on, never explained until Ebba. After the ending there are five.
- **Seeing Snow:** in the intro he freezes for 1s on Casual, and looks away with one brow slipping on Challenger.
- **Skills (Apex, data/zenSkills.js, entities/zen/, drawn in render/zen/):** seven attacks the player can answer. Each has a windup of its own and rests before it comes back, and combos with a skill not seen yet in this fight are four times as likely.

  | Skill | What happens | Answer | Rests |
  |---|---|---|---|
  | Grasp (red, 0.95s) | A giant hand reaches 335 px, holds the player for 1.05s and throws them into a wall. Catch and wall are half a red hit each | Dash the hand, or press Space while the gold ring closes (the last 0.5s): the player breaks free and Zen is stunned for 0.9s. There is one try | 9s |
  | Rift Chain (red, 0.95s) | A chain up to 760 px long (a quarter of a red hit) drags the player to Zen in 0.42s, then a slash follows after 0.6s (the other three quarters) | Dash sideways, or hit Zen during the pull or the slash windup: the chain breaks and he is stunned for 1s | 9s |
  | Return (gold, 1s) | A golden orb flies at the player. Zen sends it back 2 times, 3 in the second half, from 380 up to 680 px/s. Missing it is one gold hit | Space sends it back. When Zen misses, he takes a parry hit ×2.5 and is stunned for 2.4s. Dashing through it ends the rally with no winner | 16s |
  | Swap (normal, 0.6s) | Zen trades places with the player. The spot he left explodes 1s later (125 px, one normal hit) | Move right after landing | 8s |
  | Old Friends (0.75s, second half) | An echo of Matt, Qyrie, Terence or Frank does one attack (charge, moonslash, icicles or dive) with Zen's strength. Nobody comes twice before all four have come, and Zen holds back until the echo has struck | The same as in their own fights. A parry on an echo hurts Zen | 11s |
  | Collapse (blue, 2.2s) | Zen pulls the player in slowly (80 px/s, to 125 px), then a blast fills the room and throws them into a wall. Blast and wall are half a blue hit each, and all dashes are lost | 3 normal hits, or one heavy, E, Q or parry, stun him for 1.6s | First after 14s, then every 24s |

  | Stillness (normal, 0.7s) | Zen closes his eyes and stands completely still for 1.7s, while a white ring around him runs out and “Be still.” shows. Any hit from the player draws an instant counter: a Rift Step beside them after 0.42s (0.9 of a hit, 205 px) | Wait until the ring is empty: he opens up for 2.2s. After a hit, leave the shown area | 11s |

  - Stillness: hits in the first 0.12s, beasts, burns and ultimates do not wake him, and stuns and pushes do not take hold.
  - Collapse starts only within 420 px of the player. Its power falls silent for 0.35s before the blast, and hits still count then, so an Archer has time for three arrows.
  - While held, thrown or just freed, the player cannot be hurt by anything else. Zen being stunned or beaten always lets the player go, and no skill is feinted.
  - A key shows next to the player whenever one helps: Space in the hand, the attack button on the chain.
- **Second half (Apex, data/zenSky.js, cinematics/SkyBreakScene.js, render/zen/OpenSky.js):** starts at 60% HP (kit.phaseAt; Challenger stays at half). Once he is between attacks, a 2.6s scene pauses the fight: he cuts the air, the picture cracks and falls away, and the room is left as a floor of drifting plates under an open sky, for the rest of the fight and after loading a save. It cannot be skipped. The plates are only a picture: the walls stay where they were.
  - The pauses inside his combos are half as long.
  - Rift Step and the gold slash leave a tear too (0.45 of a normal hit). Their warnings show the crack from the start, and an attack that was already coming keeps its first shape.
  - A parry or stun that lands with one of his slashes leaves no tear.
- **All Four (Apex, data/zenAllFour.js, entities/zen/AllFour.js):** once per fight, after the ultimate, below 30% HP. Zen glides to the top of the room and closes his eyes, the room darkens, and four lights circle him. Matt, Qyrie, Terence and Frank come one after another with their Old Friends attack at 0.7 of its damage, each only when the one before has struck, while he counts them. Then the lights join him, he says “…Five.” and comes out of a rift beside the player with one gold blow (1.35s, 285 px).
  - It can be parried, dashed or left like any gold attack. A parry stuns him; otherwise he is open for 3s.
  - Until his own blow nothing stuns or pushes him, but he can be hurt and beaten. If something holds him, he goes on with the friend whose turn it was.
- He never reads key presses, only what the player does on screen, and he forgets it all when the fight starts over or a save is loaded.
- **Ultimate: Worldfall (Apex, data/zenUltimate.js, entities/zen/ZenUltimate.js):** once per fight Zen tears the sky open, pulls two worlds through and crashes them together with the player in between. Devices that can't run this 3D scene get the 2D one, Only One World, where he makes the two worlds out of the boss room itself. The rules are the same for both; §12 describes the scenes.
  - **Meter:** two small worlds under his HP bar close in as he hits the player. 6 hits fill it. A parry or evade takes back 1 hit, a dash through a red or gold attack 0.5, and breaking Collapse 1.5.
  - **When:** below 50% HP once the meter is full, and at 25% HP whatever it shows. He finishes what he is doing first and waits until the player is free and nothing of his is still in the air.
  - **Guaranteed once per fight:** until he has used it, his HP cannot fall below 5%, even while the scene is still being prepared. If the sound is not ready 12s after he wanted to start (when.patience), the scene plays without its soundtrack instead of waiting longer.
  - **Warning:** the room darkens for 2s while he glides to the top of it. Nothing stuns or pushes him, and the player is free to heal, raise a shield or use an ultimate.
  - **Damage:** 6.25× a normal hit, or 2.5× if the player presses Space in the last 0.35s, as the gold ring closes. There is one try. Both numbers went up when his other attacks got weaker, so the ultimate hurts as much as before. A full hit is followed by an opening of 2.4s. The parry counts like any other and leaves Zen stunned for 3s.
  - **Mercy:** if the player has more than half their HP, it leaves at least 1. Below that it can end the fight, but a parry never does.
  - **Afterwards:** both stand in set places, arrows in the air are gone, and the floor stays cracked for the rest of the fight, also after loading a save.
- **Gold slash:** used when the player is within 375 px. A 180-degree slash in front of the boss, facing the player, with a 375 px radius.
- **Gold projectile:** used when the player is farther than 375 px. 144 px wide at 400 px/s, so the flight lasts at least 0.5s.
- A successful parry staggers Zen for 1.0s like any other enemy; the stagger replaces the pause.
- **Size and reach:** Zen's radius is 66 px (the player's is 24). His lunge covers up to 360 px, his normal slash has a 270 px radius at 150°, and his 3-shot projectile spreads 15° between shots.
- **Intro:** every entry to the boss room plays a 7.4s intro cinematic (see §12), since Zen respawns each time. Loading a save made during the boss fight skips the intro instead: the screen fades in from black and the 1.0s grace period applies. The game clock and all gameplay timers are paused and player input is disabled until it ends. Enter skips it.
- **Grace period:** when the battle starts, Zen flashes white for 0.1s, then stands still and does not attack for 1.0s (bossStartGraceTime). The player can still attack him. His HP bar (400 × 12 px, top center, labelled ZEN) fills from 0% to 100% over that second.
- **Gold attack focus:** when Zen starts a gold windup and the player is inside its danger area (within the slash's own reach, 375 px in the 180° arc in front of Zen, for the gold slash, or inside the 360 px wide path for the gold projectile), the game slows to 0.85x over 0.15s of real time with ease-out, affecting everything. The camera zooms over 0.35s (ease-out-cubic) to min(1.5, 1280 / (|dx| + 240), 720 / (|dy| + 240)), at least 1.0, where dx and dy are the distances between Zen and the player. Its center moves halfway toward the point between them and stays inside the room. Total zoom, including other zoom punches, is capped at 1.69. The screen edges darken to 25% over 0.2s, and a sine sweep from 300 to 150 Hz plays through an 800 Hz lowpass at volume 0.3. The parry/evade window (0.35s) and dash invincibility (0.25s) are measured in real time during the slow-mo, so the difficulty does not change. At the hit frame (for the projectile, when it reaches the player), the speed returns to 1.0x instantly and the vignette fades out over 0.2s. The zoom out (0.4s, ease-in-out) starts when that outcome's hit-stop ends: 0.2s after a parry or evade, 0.25s after a gold hit, 0.1s after a dash dodge, or at once if nothing connected. A new gold attack during the zoom out reverses smoothly into the zoom in. If the gold attack is cancelled, the slow-mo ends and the zoom out starts at once. It never applies to red or normal attacks, legends, the boss intro or the grace period. Values: boss.goldFocus in data/config.js.
- Movement (Casual): Zen picks its attack with the weights and guarantees above, then moves toward that attack's range (lunge within 160 px, slash within 200 px, projectile beyond 350 px, backing off when closer) for at most 1.2s before attacking anyway. Reaction delay 0.1s, turn rate 360°/s, aim lead 1.0. Zen also uses windup variation, feints, and the heavy dodge, which it can use even mid-attack (§9).

### 9.4 The true ending

- **When:** on Apex, with Snow named by Ebba and the whole story played, up to The Night Before (§10.3). A sooner win counts fully, plays the normal defeat, and the end screen shows the story flower with its lit petals and the actual next step.
- **The last fight (cinematics/MercyWait.js, MERCY in data/storyScenes.js):** the same fight, but it is not won with a final blow. Zen's HP stops at 1%. He drops his guard, his attacks vanish, the HUD fades and only wind is left. “Go on.”
  - Nothing can hurt the player now, and the game waits as long as they like. After 5s it shows “F: Put it down”.
  - Attacking doesn't work: Snow flies in between and the hero lowers the weapon.
  - F lays the weapon down, then Ebba's fifth flower beside it. “…Why?” Then the ending starts. The win counts from the moment the weapon touches the floor.
  - Closing the game during the wait brings the player back to the same fight.
  - It happens once per save. Someone who saw the old ending can still play it once.
- **Saved first:** the win, the Hexa Crystal, Zen’s keepsake and the unlocked ending are saved before the first scene, so closing the game loses nothing.

| Scene | Length | What happens |
|---|---|---|
| fall | 7s | Zen kneels beside the weapon and the flower. Only wind is left. Snow floats to him |
| laugh | 10.4s | “…Snow.” She laughs, but only four of her five notes. He looks at the player: “…Batak.” One heartbeat, then he laughs, and the song reaches its last note for the first time. His first smile |
| lettingGo | 6s | “Two, then.” “Go.” Snow returns, he stands up, his half of Qyrie's clasp glints, and the crystal and keepsake appear |
| walkOut | 5s | The player and Snow leave through the portal while Zen holds it open from inside |
| morning | 40s | The 3D scene outside the portal, described below |
| title | 20s | On black, fading slowly in and out: Only One Walks Out, But this time…. Then the sunrise returns with two sets of tracks, and Two Walked Out fades in over the sky |

- **Morning (cinematics/morning/, data/morning/):** nobody speaks.
  - 0–5s: it is night, and a thin line of violet light opens into the portal, seen from outside. 5–12s: the player steps into fresh snow and Snow peeks over their shoulder.
  - 12–18s: the player looks back. Zen holds the door, nods once, and the door closes. 18–25s: the dark, lit only by Snow.
  - 25–35s: the sun comes up over the desert, the river, the towns and the snowfield. The guests from The Night Before wait around a campfire, and one of them waves.
  - 35–40s: Snow laughs and the player walks down. Behind them are two sets of tracks. No text ever explains the second one.
  - The player's hands are empty after the true ending. On rematches they carry their weapon.
- **Skipping:** the first time Morning plays in a save, no scene of the ending can be skipped. Once it has been seen to its end, Enter skips one scene at a time. Esc, or leaving the window, pauses it with its sound. The Save Book and the Memories page can always skip.
- **2D version:** it tells the same scene with the same timing. It plays without WebGL 2 or when the 3D draws too slowly, and it carries on from the same moment if the 3D stops midway.
- **Room for new scenes:** data/ending.js lists the scenes, each with its versions, best first. A new scene needs one class with the methods of cinematics/ending/EndingScene.js, registered in EndingDirector.js. Versions that are missing, unsupported, not ready or that throw are skipped, down to the next scene if none work.
- Scenes get the hero, Snow and Zen’s look from EndingStage.js, not from the boss room, so they also play from the Save Book (states/EndingState.js).
- **Afterwards:** every Apex win plays the normal defeat scene with his calm face, then Morning, then Two Walked Out over the sunrise. A save that saw the ending before Morning existed gets it on its next Apex win, without a skip that one time. The save card and Save Book show a snowflake seal, and Ysolde has a new line.

### 9.5 Kiyo

A hidden boss, a giant black python in Lake Stillwater on Apex. The design is in docs/specs/kiyo.md. Only two texts hint at it: the hint of its hidden title and the Meat Bait (§10.5).

- **Never whole:** the head and the tail are never seen joined. Only parts break the surface (the head and some neck, a loop of the ring, a hump, the tail), and each part sinks into the dark at both ends. The rest is a shadow under the water, so nobody can tell how long it is. tests/kiyoBody.test.mjs checks this for every move.
- **First sight:** the first time the lake comes into view, a 9s scene plays: a wake crosses the still water, a black back slides through the surface and keeps coming, a shadow too long for the picture passes below, and two red eyes open under the water and shut again. It plays once per world, also in worlds that were on Apex before, and cannot be skipped. It waits while a story campfire or Ebba on her way home is on screen, and plays the next time the lake is in view without them.
- **Glimpses:** after it, something shows every 6 to 14s while the lake is on screen: a coil, a row of humps, the tail, a long shadow, two eyes or bubbles.
- **It watches:** when the player walks along the shore, a glimpse is often two eyes that keep pace with them. They sink when the player stops to look.
- **The world notices first:** about 2.4s before a glimpse and while it wakes, birds leave, rain and forest sounds drop, and ripples run toward the player.
- **Snow** stops at the shore, stares at the water, shivers and comes no closer, without a word.
- **Other enemies fear the lake.** They never walk in, also not while chasing. They stop at the shore with a frightened face and shiver, 70 px away, or 210 px while Kiyo is awake. Hitting them there makes them run farther off. Bosses are not afraid. Settings: `fear` in data/kiyo/lake.js.
- **The lake** is bigger than the others on Apex, 396 to 615 px from the middle to the shore, wider to the west. It drops off in ledges to a dark middle, and drowned trees, ribs and a shed skin far too long lie at its shore. Settings: `grows` in data/areas.js and data/kiyo/dressing.js.
- **Waking:** 2s in the lake, without a break, wakes it. The water goes quiet at once, a shadow closes a ring around the player after 1s, and red eyes open in it just before the first strike. Rivers do not count. Every waking is a new boss fight, so skills that work once per boss fight are ready again.
- **Territory:** it reaches 150 px past the shore. If the player stays farther away for 1.5s it leaves in plain sight (below) and heals in full. It attacks nobody but the player, and other enemies come back at least 900 px away.
- **Leaving:** it slides back along its own neck, stares for 0.75s, and lowers until its eyes are the last thing above the water. Then its shadow swims to the dark middle and fades. That takes 3.4s, or 4.4s when it lay on land, and its name and HP bar fade with it. If the player comes back before the shadow is gone, it turns around with the HP it had. Settings: `retreat` in data/kiyo/fight.js (entities/kiyo/KiyoRetreat.js).
- **Always level 85**, 200 normal hits of HP, with a break bar and a second phase at 50% HP. Hits land a little softer than Zen's.
- **The body** is hittable where it is above water. It takes half damage, once per swing, and never together with a hit on the head. It fills no break bar, breaks no blue mark and carries no element or wound. Auto target, brackets and beasts always pick the head.
- **Attacks** poison the player when they are red, gold or blue; about 1 in 7 is a normal one.

| Attack | Type | What it does |
|---|---|---|
| Strike | Red | Pulls into an S, then bites forward |
| False Strike (phase 2) | Red | Bites short first; the real one comes late |
| From Below | Red | Dives, follows as a shadow and comes up under the player. If they stand on land, it waits at the shore and bursts out of the water at them |
| Tail Sweep | Red | The tail crosses a wide part of the lake |
| Coil | Gold | Rings the player and closes. A hit holds and squeezes them |
| Double Coil (phase 2) | Gold | A second ring follows the first |
| Drag Under | Gold | The tail closes around the legs and pulls the player to deep water |
| The Lake Tightens | Blue | The body rings the whole lake until it is broken |
| Venom Breath (phase 2) | Blue | Breathes in, then fills the lake with mist |
| Tail Flick, Snap | Normal | Quick, and never poison |

- **At the shore:** nothing ever comes up out of the ground. While the player stands on land, every tail and coil rises in the lake, slides over the shore with a trail of dust, lies on the ground while it attacks, and slides back the same way. Foam and rings on the water show where it comes out. Tail Sweep reaches 60 to 150 px onto land, as far as its sign shows, and Double Coil is one body that opens and snaps shut a second time. Settings: `shore` and `loop` in data/kiyo/body.js (entities/kiyo/KiyoShore.js and KiyoLoop.js); tests/kiyoShore.test.mjs checks every move.
- **When its bar breaks** the head falls on the nearest shore for 4s and takes 30% more damage. After that it slides back into the lake along its own neck before it swims on, so the neck is never left on land. Nothing can hit it while it is back under.
- **Being held:** the near side of the coil is drawn over the player, and the camera creeps closer with every squeeze, up to 1.22×.
- **Drag Under:** the water spins and pulls lily pads in as the sign. A hit takes the player below: the screen turns dark blue and the sound goes dull for a moment.
- **Heavy bites:** a bite that lands freezes the picture for 0.07s and leaves drops running down the edges of the screen. A strike throws up a wall of water behind the head.
- **Phase 2 changes the lake:** the waves get rough, lily pads tear and six drowned trees crack and fall one after the other. They block nothing, turn see-through while a warning is shown, and stand again the next time the player comes to the map.
- **Movement:** a wave runs back along the neck and body and grows with speed, every part follows the one before it, and nothing jumps from one frame to the next. Before a strike the neck folds into an S and holds still; the strike itself is the only fast thing it does. Settings: data/kiyo/body.js.
- **The head:** a flat viper head with narrow, slanted ember eyes and slit pupils under a heavy brow. The eyes stay bright in the dark and in every pose, because they show where it is looking.
- **The ending:** at 0 HP it is not killed. The screen goes dark, then opens on the lake at night, with the moon and the forest on the far shore. Only the top of its head is above the water, and it stares straight at the player. Then it slowly sinks until the eyes go under and the rings on the water close. It never opens its mouth, and there are no other eyes. 8s the first time, 3s after that, in 3D or 2D, never skippable. The player wakes on the nearest shore.
- **In the player's ultimates:** it is one animal there too. The 3D ultimates have their own Kiyo, a skull with a jaw that opens, fangs and a neck that rises out of the lake. It rears up, hisses before the finisher and is thrown back by the hit (cinematics/ultimates/solid/serpent/, data/ultimates/serpent.js). Head and body count as one target, so an ultimate shows and hits it once. tests/kiyoUltimates.test.mjs checks both versions and Flicker.
- **It is still there:** after the first win a fresh shed skin lies by the lake for good. After every win, one slow wake follows the player as they walk away, then stops.
- **Rewards:** 1.1 times the exp of a level 85 Legend, dropped on the shore, on every win. The first win gives the title What the Lake Let Go (§10.4). Each win also gives at most one item (§10.5): Lucky Clover 25%, Meat Bait 20%, Gate Key B 15%, A 10%, S 5%, nothing 25%. No Penta Crystal, and it does not count as a Legend or a dungeon boss.
- **Rest:** 3 minutes of play time on the map after a win (time in a dungeon does not count), saved with the run. The player is untouchable for 1.5s when the ending closes. If the game is closed during the ending, the win is kept and the reward drops on the next visit.
- **Meat Bait** used in the lake or within 150 px of its shore wakes it in about a second, even during the rest (entities/kiyo/KiyoLure.js). It is blocked before the first sight and while Kiyo is awake or leaving.
- **Length:** bots that play decently need about 95s, against 34s for Frank at rank S and 90s for Zen. They lose about 2.3 health bars a minute, against 1.7 and 5.2 (`node tools/balance/kiyo.mjs`).
- **Files:** systems/KiyoSystem.js (the lake), entities/kiyo/ (the parts of the body and how they move), ai/KiyoBrain.js, render/kiyo/ (skin, head, water and the lake), cinematics/kiyo/, data/kiyo/, world/KiyoLog.js (what is saved). The feel (holding, whirlpool, storm, omens, watching) has its own settings in data/kiyo/feel.js, and systems/LakeFear.js, LakeStorm.js and LakeOmens.js run it.

## 10. Map and Boss Room

- **Map:** each difficulty has its own map (data/areas.js). Casual is Whispering Meadow, 4000 × 3000 px with 8 rocks and 5 ponds. Challenger is Amberfall Valley, an autumn river valley of 5660 × 4240 px (twice Casual's area). Apex is Moonreach Highlands, a moonlit highland touched by Zen's violet, 9000 × 6750 px (about five times Casual's area). Casual's rocks are placed by hand; the others are placed from a seed, so they are the same every run (CONFIG.terrain sets their sizes and gaps). The player starts in the center, legend enemies hold the four corners, and the camera follows the player and can show up to 360 px past the map edge, so the border is visible. The boss entrance, a rotating octagon labelled Zen, sits at the top center.
- **Terrain (Challenger and Apex):** rivers, lakes, waterfalls, paths, ruins and groves are listed per area in data/areas.js and built by world/Landscape.js. Challenger has 2 rivers, 2 lakes and 2 waterfalls; Apex has 3 of each. Rivers and lakes are water like ponds, but bridges and stepping stones keep you dry at full speed. Tree trunks, huts, towers, ruins and waterfall cliffs block movement. Casual has none of this.
- **Biomes (Apex):** two regions cover opposite corners of Moonreach Highlands: Frostveil Reach, a snowfield in the northwest, and Sunscar Dunes, a desert in the southeast. The highland lies between them and holds the start and Zen's entrance. Each is a wavy, rounded shape (biomes in data/areas.js, world/Biome.js) whose ground fades into the next over 170 px. A biome changes looks and sounds only: ground, rocks, map border, water, trees (snowy pines and ice crystals; cacti, palms and dead trees), plants, light, footsteps, wind and the colors on the world map. Rocks, trees, rivers, camps and enemies stay in the same places. Entering one shows its name at the top of the screen. Settings: data/biomes.js.
- **Weather (Apex):** rain comes and goes over the highland, with splashes on the ground; snow always falls on the snowfield, between light and heavy; sand blows over the desert, between a breeze and a storm. Each kind changes every 25 to 100s and eases over 6 to 8s, and stops at the biome's edge. It only affects looks and sound, fades by up to 60% while a red or gold attack is shown, pauses with the game and is not saved. Settings: data/weather.js.
- **Camps (Challenger 4, Apex 8):** groups of 5 or 6 commons and elites around a campfire, with huts and props, in four types (data/camps.js): sleepy, feast, training and lookout. Camp members count toward the map's enemy total. When one member notices the player, the alarm spreads outward at 420 px/s and sleepers take 0.75s longer to react; a lookout blows a horn. Killing a member unseen wakes nobody. Defeating every member opens the chest: walk up to it for level-up materials worth half the exp of the camp's members, in at most 14 pieces. The camp refills 240s after the chest is opened, once the player is more than 1300 px away. Members do not respawn one by one.
- **Activities:** on Challenger and Apex, camp members and wandering commons and elites sleep, doze, chat, laugh, dance, spar or stand guard, shown by faces, movement, small picture bubbles and sounds, never text. An activity changes how far the enemy notices the player: 0.4× asleep, 0.6× dozing, 0.7–0.8× when busy, 1.4× on guard.
- **Sneak attack:** the player's first hit on a sleeping or dozing enemy deals 10% more damage (damage.sneakMultiplier) and shows SNEAK ATTACK.
- **Waypoints (Challenger 4, Apex 9, one in each settlement):** walking within 120 px of a waypoint stone wakes it for the rest of the run. From the world map the player can travel to any awake waypoint, unless enemies are fighting them. Emptying a waypoints list in data/areas.js removes them.
- **Wildlife (Challenger and Apex):** flocks of birds peck at the ground, take off when the player or a moving enemy comes close, and return about 26s later when the player is away. Birds also fly over, fish leap from the water, and butterflies (Challenger) or fireflies (Apex) drift about. None of it affects gameplay.
- **Ponds:** five ponds on Casual (the pondCount setting), five on Challenger and ten on Apex are generated from the map seed, so they are the same every run. Each is a smooth, irregular rounded shape (10–12 points, up to 12% jitter) with a radius of 90–160 px. Their shores stay at least 40 px from obstacles, 400 px from the spawn at the map center, 300 px from the boss entrance, 500 px from each other, and outside the four 800 × 800 px legend corner zones. Enemies never spawn in or touching a pond. An entity is in water when its center is inside the water (the sand shore does not count). In water, every entity moves at 0.7× speed (waterSpeedMultiplier), easing between 1.0 and 0.7 over 0.1s at the edge. A dash that starts in water covers 0.7× the distance (waterDashMultiplier), and an enemy lunge that starts in water covers 0.7× its distance; each keeps that distance for the whole move. Water does not affect knockback, the evade slide, the parry pushback, attack speed or projectiles. The boss room and tutorial arena have no ponds.
- **Boss room:** entering it switches to a 1280 × 720 px room with a fixed camera. The portal the player came through seals on entry, leaving a rune circle marked LOCKED, and a new one opens only when Zen is defeated, during the 7.4s defeat cinematic (see §12) that leads to the end screen. The boss detects the player across the whole room and respawns fresh on every entry, except when a save made mid-fight is loaded: then Zen keeps his HP, position, attack guarantees and ultimate meter.
- Losing anywhere triggers the end screen.

### 10.1 Dungeons

- **Gates:** Challenger has one gate at a time (rank C, or also B from player level 28; the from setting), Apex five (B, A or S; A only from player level 70 and then always at least one, S only from level 80; the from setting). They open at random free spots, 1300 px apart, and are marked on the minimap edge and the world map in their rank's color. Standing in a gate for 0.8s enters it. (GATE_RULES in data/dungeons.js, world/GateBoard.js, systems/GateSystem.js)
- **Kept readable:** gates never open behind trees, crystals or huts (GATE_RULES.scenery).
- **Matt first:** every Challenger gate leads to Matt. Until his keepsake is found there is always a gate: if none is open, one opens within about a second.
- **After a clear** the gate closes for good, and only then does its 240s countdown start. It runs on play time, inside or outside a dungeon, and a new gate opens somewhere else when it ends. Each closed gate has its own countdown.
- **Key gates:** a Gate Key (§10.5) opens an extra gate on Apex, one at a time. It takes none of the five places, delays no other gate, does not count as the rank A that is always open, and nothing follows it. It stays until its boss falls and is saved. A turning ring of key teeth marks it in the world and on the map. In every other way it is a normal gate. (systems/KeyGates.js, render/KeyGateRenderer.js)

| Rank | Rooms before the boss | Level | Boss chest |
|---|---|---|---|
| C | 4 | Player's level, 10 to 45 | 2 Legends of exp |
| B | 4 | Player's level +1, 30 to 60 | 2.5 Legends |
| A | 5 | Always 75 | 3 Legends, 1 Octa Crystal |
| S | 6 | Always 90 | 4 Legends, 1 Penta Crystal |

- **Exp:** dungeon enemies and chests give ×1.2 exp on Challenger. Apex keeps 44% of that (dungeonExpShare in difficulty.levels), so ×0.53. A gate more than 5 levels below the player gives 4% less for each further level, down to 50% (DUNGEON_RULES.lowGate). Crystals and items are not reduced.
- A rank C or B gate's level follows the player until the first enemy inside falls, and never passes the level cap.
- **Rooms** are 1440 × 900 px, planned from the gate's seed (world/DungeonPlan.js), so a dungeon is the same every visit. The first room is a fight, the middle one a Legend fight, and the last before the boss a choice between a spring and a Legend fight. The others offer two doors, whose icons show what is behind them.

| Room | Inside |
|---|---|
| Fight | Enemies picked by the rank's budget; one blessing |
| Legend fight | A Legend and a smaller group; one blessing |
| Treasure | A chest worth 1 Legend |
| Spring | Restores 50% HP once |
| Captive | Guards around a cage; freeing the captive gives two blessings |
| Boss | The theme's boss (§9.2) |

- **Blessings:** after a fight the game pauses and the player picks 1 of 3. A tap or 1, 2, 3 only chooses a card; Take, Enter or the same number again takes it (13 in data/blessings.js; systems/BlessingSystem.js): plain stats, stronger heavies or first hits, healing on a kill, lightning on a parry or perfect dodge, one saved life per dungeon, a faster skill or ultimate. Most stack 2 or 3 times. They show as violet icons in the bottom left with a tooltip. They end on leaving or falling. There are no curses.
- **No way out:** a dungeon can only be left by beating its boss or by falling. The teal portal is not there until then: it opens 0.8s after the boss room is cleared, with its own sound (DUNGEON_RULES.exit in data/dungeons.js). The gate and the map say so before the player goes in. Leaving the world or closing the game changes nothing: the save brings the player back to the same room, with the same enemies, HP and blessings, and to the open portal if the boss is already beaten. The story gate follows the same rule.
- **Falling** costs the usual levels; the gate stays, but its rooms start over.
- **Look:** four themes by where the gate stands: Hollow of Falling Leaves (Challenger), Vault of the Quiet Moon (highland), Frozen Reliquary (snow) and Sunken Sun Temple (desert). Terence's room has ice pillars instead of stone ones.
- **Boss entrance:** a 2.3s scene slams in the boss's name in jagged letters with its title below; Enter skips it. During the fight the camera leans toward the boss so its warnings stay on screen.

### 10.2 Kingdom, villages and residents (Apex)

| Place | Where | Size | Residents |
|---|---|---|---|
| Evermoor, a walled kingdom with a castle | Highland, east of the start | 1000 × 800 px | 7 |
| Frosthollow, a village around a fire | Frostveil Reach | 700 × 600 px | 4 |
| Sandrest, a village around a well | Sunscar Dunes | 700 × 600 px | 4 |

- **Safe:** enemies can't enter, forget the player once inside, and walk home. Nothing can hurt the player there, and enemy shots vanish at the border.
- **Peaceful:** attacks, the class skill and the ultimate don't work inside; the player sees "No fighting here". Moving, dashing and healing do.
- **Kept clear:** trees, rocks, ponds, enemy spawns (260 px) and gates (420 px) stay away. In an older save, a gate or enemy in the way is moved, and the player is pushed out of walls.
- **Residents** are circles with hats, tools, skin and clothing colors, and faces. They walk set routes, chat, laugh, doze, work or stand guard, turn to the player within 100 px and step aside when walked into.
- **Talking (F or a click)** pauses the game and opens a parchment card with their portrait, name and role. The first talk has two pages, later ones a short line. Esc closes it. Who the player has met and which places they have visited is saved with the run.
- **On the map:** settlements always show on the minimap and world map, gray until visited. A banner names the place on entry.
- **Files:** layouts, styles and rules in data/settlements.js, residents and their lines in data/residents.js, positions in data/areas.js; world/Settlement.js, systems/SettlementSystem.js, entities/Resident.js, render/TownPainter.js, render/ResidentRenderer.js, ui/TalkCard.js.

### 10.3 Quests and trust (Apex)

Every resident has one quest (data/quests.js, stories in data/questText.js). A gold **!** above someone offers it, a gray **…** means it is under way, and a green **?** means the reward is waiting. Offers are accepted or declined on the talk card, which shows the reward.

| Type | Goal | Twist |
|---|---|---|
| Hunt | Defeat a named Legend; it flees at 50% HP and waits elsewhere with 60% | It returns with two Elites |
| Gather | Collect parts from one enemy type, one per kill | A Legend comes for them just before the last part |
| Rescue | Defeat four guards, then walk up to the cage | The cage is bait: four more enemies surround the player first |
| Dungeon | Beat the boss of a gate of the asked rank or higher, then leave it | A Legend and two Elites wait outside the gate |
| Defend | Stand at the war banner outside a town, then hold it through two waves | A third wave with a Legend comes from the side |

- **Limits:** 3 at once. One is tracked: a panel under the minimap shows its goal and distance, and its mark stays on the minimap's edge. All active quests show on the world map.
- **Exp:** quests pay 10% more than their base, the five main story quests 20% (QUEST_RULES.exp).
- **Twists:** 34% of quests, never announced in advance; they pay 40% more and 1 extra trust.
- **Rewards:** exp materials worth 0.8–1.8 Legends at the player's level, dropped at the resident's feet, plus 1 Penta Crystal on the trust 2 quests that say so. Some quests also give usable items (§10.5; ITEM_DROPS.gifts in data/usableItems.js, systems/QuestGifts.js), named in their reward text.
- **Totems:** four quests give 1 Totem each time: Wick’s and Sunniva’s rescues, Zahra’s rank A dungeon (all three need Friend), and once in the story, step 3. All three stars of Master Pash and of Yori at Moonglass give one more each, once (§10.7). With 3 already held, it waits on the ground.
- **Trust** grows per place by 1–3 per quest: Stranger 0, Friend 2, Trusted 7, Family 15. It opens better quests and raises that place's rewards by 0 / 10 / 20 / 30%.
- **Repeats:** a finished quest returns after 4 minutes, a given-up one after 45s.
- **Defend:** raiders drain the banner by 3.5% per second each while they stand at it without fighting. If it falls, or the player goes more than 1500 px away, the raid resets and can be tried again.
- **Quest enemies** are always exactly at the player's level, whatever their kind. They appear when the player comes near, never respawn, and are not stored in the saved moment. The quest remembers which ones fell, so they come back without them.
- **Dying** keeps quests and trust; a raid under way starts over. Quests, trust, waiting times and counts are saved with the run (world/QuestLog.js); older saves start with an empty log.
- **Quests page** in the Journal, in three parts. **List:** the story quest on top, then up to three others, with goal and reward of the chosen one below. The big button tracks it; Give up asks for a second press. **Story:** the five chapters; each one can be chosen once it has begun. **Trust:** the trust in each place and the people who live there.
- **Files:** one class per type in quests/, run by systems/QuestSystem.js; render/QuestRenderer.js, ui/QuestPanel.js, ui/character/QuestsTab.js.

**The story, "Five Walked In":** five one-time quests in order, then three moments without a quest. They are offered before the resident's usual quest. They have no twists. The Quests page always says where the story goes next.

- **The flower (data/storyQuest.js, render/StoryFlower.js):** the story’s own mark, with five petals, one lit per finished chapter. It replaces the diamond above the giver: bright with a **!** when a chapter is offered, dim while waiting, gold in the middle when the reward is ready. It turns slowly, drops a petal now and then, and lights the ground around the giver. The same flower marks the next step on the minimap and the world map, and the quest panel turns violet for a chapter.
- **Chapter card (ui/ChapterCard.js):** accepting a chapter darkens the edges for 4.6s without stopping the game, shows its number, name and goal, and lights its petal. Title cards wait until it is gone.
- **Story section (ui/character/StorySection.js):** a night page with the flower, the chapter, its goal and one line of the story, and a row of five chapters. Later ones show ???. Before the first chapter it says to earn trust in Evermoor (0 of 2). With 3 quests carried it says to finish one first.
- **Hints:** arriving on Apex says once that someone in Evermoor is asking about five names. Coming within 420 px of Zen’s entrance before the story is done says the flower is missing petals; the player can still go in. Ysolde names the level her gate starts at (75). No text ever says there is a true ending. The steps come from StoryProgress.step.
- **Naming Snow:** talking to Ebba at home after The Last Witness, once Snow is found. The story section shows it as its own step.

| Step | Giver | Quest |
|---|---|---|
| 1. Torn Pages | Ysolde (Evermoor, from Friend) | Collect 4 torn pages from Elites. Each shows a note one of the friends wrote |
| 2. The Last Witness | Hroald (Frosthollow) | Free Grandmother Ebba, then walk her home at her pace. At the old gate she lays four flowers and tells what she saw |
| 3. The Walking Key | Zahra (Sandrest) | Hunt the Keybearer |
| 4. Four Campfires | Ysolde | Sit at four old campfires, in any order. Each plays a short memory |
| 5. The Gate Without a Number | Ysolde | Beat the four echoes; pays 2 Penta Crystals and the title The One Who Remembers |
| The Door | Leaving that gate, or Ysolde's book | A played memory of the night one person got out |
| The Night Before | A fire near Zen's Threshold | The people the player helped sit with them. Ebba gives them the fifth flower |
| Only One Walks Out | Zen | The last fight (§9.4) |

- **The truth:** Matt, Qyrie, Terence, Frank and Zen walked into the first gate. Zen was hurt and they carried him to the door, which let only one person out, and only while someone held it. They chose him. He left them his laugh, Snow, so they wouldn't be alone; they sent her out at the end. He has guarded the gate ever since, so nobody else walks in.
- **“Batak”** appears seven times. No scene explains it until Wick does in The Night Before, the sixth time. Its glossary entry unlocks at Qyrie's campfire. A test keeps the count at seven.
- **Talks (cinematics/DialogueScene.js, texts in data/storyText.js):** story talks use a large portrait and words that appear one by one, with a soft voice sound per person. F shows the whole line, then the next one; Enter skips the talk, except Ebba's at the old gate.
- **Skipping:** Snow waking up, the friends' four wordless memories, Ebba at the old gate, her naming, the four campfires, the echoes' last words, The Door, the violet charm, The Night Before and Zen breaking the room open can't be skipped and show no hint. The played memories can be skipped when replayed from the Memories page or the Save Book. A new story scene (cinematics/StoryScene.js) can't be skipped unless it adds a skip() of its own.
- **Memories (cinematics/memories/, numbers in data/memories.js):** played as Zen, seen from behind his hood. Nobody can lose one.

| Memory | Where | What the player does |
|---|---|---|
| Matt | Highland, near the start | Race to the big tree, then pick up the bag Matt dropped |
| Qyrie | Lake in the southwest | Press Space when the ring closes, while the others sleep |
| Terence | Frostveil Reach | Bring four lights to the fire through a storm |
| Frank | Sunscar Dunes | Stay out of the circles of Frank's fireworks |
| The Door | After the gate | Walk to the door, leave the laugh behind, walk out alone |
| The Night Before | Near Zen's Threshold | Talk to every guest around the fire. The top of the screen counts them and a gold gem floats over those still waiting. After the last talk the hero sits down and everyone sleeps until morning |

- **Night guests:** the main story's residents always come, plus up to 3 others whose quests the player finished (QuestLog.helped).
- **Memories page** in the Journal and the Save Book: the packing list, the campfires, The Door and the ending, each playable again once seen. A tap chooses one and the big button plays it; the list opens in the panel. Unseen ones are blank.
- **Older saves:** a finished old chain continues with the campfires, and The Door then opens through Ysolde's book. A seen ending stays seen. Rewards are never paid twice.

- **The Gate Without a Number** (STORY_GATE in data/dungeons.js) opens 800–1700 px from Ysolde for step 5. It is rank S, does not take a gate slot, and disappears when cleared or when the quest is given up.
- **Rooms:** Elites, echo of Matt, echo of Qyrie, spring, echo of Terence, spring, then Frank as the final boss. Each room has its boss's theme.
- **Echoes** have 60% of the boss's HP, fight by the rank B rules and give 2 blessings each. When one falls, the friend stands there for 5–6s and says a last line (cinematics/EchoScene.js).
- **Things left behind:** blankets and cups lie near each entrance, fewer in every room: 5, 4, 3, 2, 1, 1, 0 (render/CampLeftovers.js).
- **Falling** inside loses the blessings, but the player starts again from the room they reached.

**Hidden quest, "What Noor Dreams":** after 5 talks, Noor in Sandrest offers a hunt that has no mark above them, always returns with two Elites, happens once and gives the title Dreamwalker.

### 10.4 Titles

Titles (data/titles.js) are rewards for deeds. Up to 3 are worn at once (TITLE_LIMIT) and only worn titles work; effects of the same kind add up. They are never lost. New titles go on by themselves while a slot is free. A gold card announces each new one; it waits while a notice is showing that it would cover: the save notice, and on a phone any notice, place name or dungeon banner.

**Everyday titles** are easy to get on any difficulty and weak; the last three need gates or towns:

| Title | How | Effect while worn |
|---|---|---|
| Monster Hunter | Defeat 100 enemies | +2% damage |
| Seasoned Fighter | Reach level 30 | +3% damage against Elites |
| Giant Killer | Defeat 5 Legends | +3% damage against Legends |
| Camp Raider | Clear 4 camps | +2% max HP |
| Quick on Your Feet | Dash through or parry 25 attacks | +2% defense |
| Soft Steps | Land 10 sneak attacks | Sneak attacks deal 10% more |
| Wanderer | Find 4 waypoints | +2% movement speed |
| First Through the Gate | Clear a dungeon | +2% damage inside dungeons |
| Familiar Face | Meet 8 residents | Heal restores 10% more |
| Helping Hand | Finish 3 quests | Quests pay 4% more exp |

**Renowned titles:**

| Title | How | Effect while worn |
|---|---|---|
| Gate Breaker | Clear 10 dungeons | +5% damage inside dungeons |
| Kingdom’s Shield | Win 3 raids on a town | +5% defense |
| Friend of All | Family trust in all 3 places | Quests pay 10% more exp; residents near the player greet with a heart |
| Untouchable | Beat a dungeon boss without losing HP in that room (hits a shield absorbs are fine) | The first hit of a fight deals no damage; ready again after 5s without fighting |
| Last One Standing | Beat a dungeon boss with less than 10% HP left | Once per dungeon, a deadly hit leaves the player at 15% HP with 1.2s of safety |
| The One Who Remembers | Finish the story quest | +8% damage against dungeon bosses and Zen |
| Two Walked Out | Reach Soulbound with Snow (§10.6) | Her pickup and pointing range grow by 20% |
| Night Thief (hidden) | Clear a sleepy camp before anyone in it starts an attack | Sneak attacks deal 30% more |
| Fastest in Evermoor (hidden) | 12 laps around Evermoor’s fountain without stopping for 2.5s | +5% movement speed |
| Still Water (hidden) | Stand still beside Eskil for 24s | Heal restores 40% more |
| Dreamwalker (hidden) | Finish “What Noor Dreams” | Enemies notice the player from 25% closer |
| What the Lake Let Go (hidden) | Win against Kiyo (§9.5) | Water no longer slows the player or shortens dashes, rivers included |

- **Titles page** in the Journal: two tabs, Everyday and Renowned, with every title's emblem, effect, and how to earn it or the progress. Hidden ones show ??? and a hint. A tap chooses a title and the big button wears it or takes it off. With 3 worn, the button says that one has to come off first. The three slots under the character show the worn ones, and a tap on one finds it in the list.
- **Echoes** count as dungeon bosses for Untouchable and Last One Standing.
- **Status icons** above the HP bar show when Untouchable or Last One Standing is ready.
- **Files:** world/TitleBook.js (saved with the run; older saves start empty), systems/TitleEffect.js, ui/character/TitlesTab.js, ui/TitleCard.js, quests/FountainRace.js, quests/StillWater.js, quests/TrialQuest.js.

### 10.5 Usable items

Data, texts and chances are in data/usableItems.js; systems/ItemUseSystem.js decides when they work. A blocked item is never spent. All survive death.

| Item | What it does | From | Carry |
|---|---|---|---|
| Waystone Shard | Sets one waypoint where the player stands. Travel back to it once from the map, then it crumbles | Camp chests 25%, gather and rescue quests | 5 |
| Campfire Kit | Burns 60s. Standing still beside it sits the player down and heals 5% per second, up to 50% (60–65% with Snow). An enemy that notices the player puts it out | Camp chests 40%, Casual Legends 25% | 5 |
| Fate Coin | Changes all three blessing choices (R), once per dungeon visit | Treasure rooms 25%, boss chests 50% | 3 |
| Hunter’s Whistle | A Legend arrives after 2s, already hunting. It never respawns and leaves if it loses the player | Elites 2%, hunt quests | 3 |
| Lucky Clover | The next Legend that can drop a Penta Crystal surely drops exactly one. The count toward the guaranteed one stays as it is. No time limit. Not on Casual | Every dungeon boss chest 50%, Kiyo 25% | 1 |
| Meat Bait | Up to 5 awake commons and elites within 650 px come and eat for 6s | Camp chests 35%, elites 3%, Kiyo 20%, 2 from Eskil’s quest | 5 |
| Gate Key B | Opens an extra rank B gate (§10.1) | Camp chests 15%, Kiyo 15%, Ysolde’s dungeon quest | 2 |
| Gate Key A | Opens an extra rank A gate, from level 70 | Camp chests 10%, Kiyo 10%, Zahra’s dungeon quest, defend quests 70% | 2 |
| Gate Key S | Opens an extra rank S gate, from level 80 | Camp chests 5%, Kiyo 5%, defend quests 30% | 2 |

- **Luck** is saved with the run and survives falling and the trip to the next world. A status icon and a leaf circling the player show it. A Legend that pays nothing does not use it up. (systems/Luck.js)
- **Meat:** the nearest go first. Sleepers, Legends, quest enemies and anyone already fighting ignore it. While eating they notice the player from 0.4 times the usual distance, and the first hit on each is a sneak attack, but hitting one wakes everyone there. An enemy lured more than 400 px from its camp does not raise the camp’s alarm. If nobody comes within 12s the meat is gone. One at a time, and it is not saved. At Lake Stillwater it wakes Kiyo (§9.5). (systems/BaitSystem.js, ai/Meal.js, entities/MeatBait.js)
- **Keys** drop only on Apex; a key whose rank is not open yet becomes the next lower one (S below level 80, A below 70). The first press on Use names the dungeon and its level, the second opens it 120 px in front of the player. The place decides the dungeon. A key does not work in water, or within 420 px of a town, 320 px of a camp, 300 px of a gate or Zen’s entrance, 380 px of a quest’s place or 200 px of Lake Stillwater’s shore.
- A camp chest gives one key or none (70% none).
- One round of all eight Apex camps gives on average 2.8 baits, 1.2 Key B, 0.8 Key A and 0.4 Key S.

**The Fifth Flower** is a keepsake, not a usable item: Ebba gives it in The Night Before, it cannot be lost, and it is laid down in the last fight.

### 10.6 Snow

A small spirit who follows the player: Zen’s lost laughter. She is “???” until Ebba names her on Apex.

- **Finding her:** a cracked charm chimes near the start of the first map (data/companion.js). Zen’s entrance stays quiet on Casual until she is found. Touching it plays her chime, hints at something small chiming on the map, and marks the spot on the minimap and the world map for good. On later difficulties the charm drifts to the player at the entrance instead, so older saves meet her too, with credit for waypoints, quests and Zen wins.
- **She never fights:** no damage, healing or targeting, and her own random numbers, so fights run the same with or without her. She fades to 35% behind the player in combat. The Show companion switch in Settings hides her; her help stays.
- **Behavior (ai/CompanionBrain.js):** explores nearby things, naps after 6s of standing still, hides from Legends, trembles at gates and Zen’s entrance until the story is finished, droops at 30% HP, hops after a good defense, rests at campfires, is sad near dungeon bosses, and stays with the player when they fall.
- **Bond (systems/BondSystem.js):** never drops. New waypoint, camp or corner Legend 1, dungeon or quest 2, keepsake 3, Zen 8 once per difficulty.

| Rank | Points | Drops fly from | Campfire heals to | Points out places within |
|---|---|---|---|---|
| Stranger | 0 | 325 px | 60% | 1500 px |
| Friend | 10 (can wear a keepsake) | 325 px | 60% | 1500 px |
| Partner | 30 | 400 px | 65% | 2000 px |
| Soulbound | 70 and a mended charm | 400 px | 65% | 2000 px |

- **Keepsakes (data/keepsakes.js):** Amber Acorn (Matt), Half-Moon Clasp (Qyrie), Frozen Scarf Pin (Terence), Sunbaked Straw (Frank), each on the first win over that boss, and Folded Paper Smile (Zen) from the true ending. Each of the first four also brings back a 6s wordless memory.
- **Her name:** Ebba lives in Frosthollow after her rescue quest. Talking to her with Snow plays the naming scene. Hroald, Sunniva, Zahra and Ysolde each have one line about her.
- **Violet charm:** after The Gate Without a Number and the naming, her charm glows violet once, and she is no longer afraid.
- **Mending (systems/MendingSystem.js):** after the true ending, the Companion page mends the charm for 1 Hexa Crystal. It stays disabled while a class upgrade still needs that crystal. Soulbound gives her small wings, a longer trail and the title Two Walked Out.

### 10.7 Moonglass, the boss arena (Apex)

A still pool in the far northeast (7800, 1100) that shows the bosses of the past. It is purely for fun: no farming, no rewards for repeating, nothing lost. The full design is in docs/specs/boss-arena.md. The place and its first boss, Master Pash, are finished.

- **The place (world/MoonglassPlace.js, numbers in data/arena.js):** a round pool in a ring of broken moonstone, in a clearing kept free of rocks, trees, camps, gates and spawns. The water is a mirror you walk on without slowing down. It is always night and never raining inside it. One standing stone per boss shows its sign and the stars earned.
- **First sight:** once per world, a 9s scene that cannot be skipped. The mirror shows giants, then the player, then the name.
- **Looking in:** F at the edge, or the hand button on a phone. Touching the water does nothing.
- **The list (ui/arena/):** a full screen of still water under a night sky, with a design of its own (colors, sizes and timings in data/moonglassScreen.js) instead of the parchment windows. One boss at a time stands before a huge moon and its reflection, with its recommended level and, under it, an Info button. The best time is the largest thing on the screen (124 px), the best stun the second (50 px), then the 3 stars and the reward. Under the time stand the class, level and day of that win; records from before 2026-12-31 have none. The buttons are pale glass (MoonButton, MoonArrow, MoonClose). Arrows, A and D, the wheel or a swipe change the boss; Enter or Fight starts, Escape or Close leaves.
- **Info (ui/arena/BossInfo.js, texts in data/pash/info.js and data/yori/info.js, sizes in INFO_SCREEN):** one page per boss that never scrolls: its icon, how to stun it, what its red, gold and blue attacks ask, its special attacks, and its second phase or ultimate without giving the scene away. It opens from the boss screen and from the pause menu of the fight, and closing it leads back there. Numbers come from the boss's own data.
- **Moon ranks (systems/MoonRank.js):** the best time lights the moon: Crescent for any win, then Half, Full and Golden. The limits are `ranks` in the boss entry (Master Pash: 150, 100 and 70s), the same for every class; a boss without its own uses MOON_RANKS.times. A boss never beaten has a dark moon. In test fights at level 85, mastered play averages 53s with the Assassin and 76s with the Swordsman and the Mage.
- **Fight timer (ui/arena/FightTimer.js):** at the top left during the fight: the time, the best time, and a moon that shows the rank still in reach and for how long. When a limit passes, the moon wanes within 0.6s with a soft sound.
- **The fight (states/ArenaState.js):** a round floor with a radius of 640 px over a dark mirror. The player starts with full HP, both dashes and every skill ready, and an empty ultimate. Levels count as everywhere else: each boss has a fixed level, so a higher player hits harder (up to 30% more, from 10 levels above) and is hurt less (down to 30%, from 24 levels above), and a lower one the other way round.
- **Every real boss has a place of its own:** its entry names it (`place`), and world/ArenaMap.js picks the renderer. It is only for looks: the floor stays round, 640 px wide from the middle, and nothing stands on it. A boss without one gets the plain mirror.
  - **The Stone Palm (Master Pash; render/arena/, numbers in data/pash/palm.js):** the open palm of a giant stone hand high above the clouds, with old fist marks in the stone and a thin layer of water that still mirrors both fighters. Four fingers, one of them broken off, and a thumb rise around the edge, with a small pine, a lantern and a strip of cloth. In his second phase the fingers slowly close within 3.4s, with falling dust, a small shake and grinding stone; they never reach over the floor, and a new try opens them again.
  - **The Old Star (Yori; render/arena/, numbers in data/yori/oldStar.js):** the round hub of a giant shuriken of black iron lying in dark sand, so the player stands on the same weapon that is thrown at them. Its blades reach out into the sand; one is broken off and stands upright in the distance, under a huge pale moon in a red evening sky. The worn iron has old cuts, rust and a dull reflection of both fighters. In his second phase sand wind rises around the star within a few seconds, with one groan of iron; it never blows over the floor, and a new try lays it down again. Each ultimate cuts a groove into the floor that glows white, cools down and stays until a new try.
- **The safe stun (entities/arena/, numbers in ARENA_STUN in data/arena.js):** every boss has its own stun time and way to get stunned, set in its entry.
  - **Ways:** a bar (BarStun.js) filled like a dungeon break bar, plus a little from normal hits, or moments (MomentStun.js) at fixed HP marks shown on the HP bar. A mark passed during a stun waits until 4s after it. Matt has a bar and a 12s stun, Frank is stunned at 75%, 50% and 25% HP for 6s.
  - **During it:** the boss lies still, cannot be pushed and takes the usual 30% more damage. The E skill is ready at once, but nothing else about it changes: the Ronin's extra uses only open when a Flicker hits the stunned boss, and the Reaper's Payback still needs a perfect dodge or a hook. Nothing can hurt the player until it ends. A boss with a full bar starts no new attack, and its projectiles vanish.
  - **Ending:** it trembles for the last 2s, then a wave pushes a player within 220 px back by 90 px. A combo still running stretches the stun by up to 1s. The boss waits at least 1.5s before its next attack.
  - **Counter (ui/arena/StunCounter.js):** hits, damage and the best stun so far, at the left edge. A better total is saved.
- **Nothing counts (systems/ArenaVisit.js):** no exp, drops, titles or quest progress, and totems and titles do not save the player. Leaving gives back the exact HP, cooldowns and place from before. Closing the game during a fight loads the save at the edge of the pool.
- **Falling** opens the result, not the End Screen, and costs nothing. Again, the main button at the right, starts over with the intro, which can be skipped; Other boss opens the list; Leave wakes the player at the edge. The pause menu (ui/arena/MoonPause.js, PAUSE_SCREEN) is a full screen of the same still water: the time of the fight largest, under the moon still in reach, then the best time, the best stun of this fight and the three stars. Its five buttons are Leave the water, Settings, Retry (from the start, with the intro), Info and Resume, the main one at the right. Settings open in their usual window over the water.
- **Winning** is saved at once. If both fall together, the player wins.
- **Stars:** 1 to 3 per boss, each with its own condition, and they may come from different fights. A fall earns none.
  - **Conditions (systems/ArenaStars.js):** win, a time limit, a number of parries or evades, never being hit by one named attack, never letting the boss finish a Deep Breath, or a number of hits in one stun. Every star also needs a win. Keep counts low: bots showed that no class reaches 8 parries in a fight, and that the Swordsman lands 9 hits at most in a 6s stun.
  - **During the fight:** a condition that fails shows one small notice, unless that star is already owned. The pause menu lists all three: earned, done, still possible, how far, or missed (ui/arena/StarPanel.js). Time in the pause menu and in ultimate scenes does not count.
  - **Names of attacks (effects/MoveSign.js, MOVE_SIGN in data/arena.js):** when a boss starts a move, its name appears above his head with a line in the color of the attack, stays at least 0.7s and fades once it fired or was broken. Near the top of the screen it moves below him, so it never covers his face. Every move of a real boss needs a name.
  - **Result (ui/arena/ArenaResult.js, WIN_SCREEN):** the same water, with the time at 150 px under the moon. The time counts up, and on a new best the old time cracks and sinks, the moon turns to its new rank, and the screen says how much faster it was. A slower win says how far the best time is away. Then come the best stun of this fight, the stars and the reward. The buttons work from the first moment. A fall shows a dark moon, "Nothing is lost here", the time and the best time. New stars light up one after another, and the stones around the pool show them too. The first time all three are owned, the result says so and the record is marked once (`onThreeStars` in ArenaState). Each boss brings its own reward.
  - **Reward (systems/ArenaReward.js):** a boss entry can name one item, given once per run when all three stars are owned. The boss screen and the result show it. With a full bag it waits, and is handed over the next time the player looks into the water with room for it.
- **Bosses (data/arenaBosses/):** level 75 and up, HP measured in player hits. Finished: Master Pash (docs/specs/master-pash.md) and Yori, The Homeward Blade (docs/specs/yori.md, level 80). **Yori:** his blades fly out red and come back gold, opened into stars with three arms (98 px), and four broken blades stun him (BladeStun.js). His ultimate comes twice, at 75% and at 25% HP: his HP waits there until he has thrown the giant shuriken, and a stun ends at once for it. A fourth blade broken while the shuriken flies stuns him only when it is gone. Until the throw every hit on him shows "Immune!" (immune in entities/Enemy.js, refuse in systems/DamageSystem.js), an ultimate pressed then is refused and keeps its charge, and a running one, such as the Assassin's domain, always ends normally first and may push his HP below the mark, though not below the next one or under 1% before his last throw (floorFor in entities/yori/Yori.js). The first one also starts his second phase. His look (data/yori/look.js, render/bosses/YoriArt.js, MaskArt.js, BladeArt.js) has its own pose for every attack, his blades can be counted on his back, in his hand and in the floor, and his iron mask cracks at the first ultimate and loses one half after the second. Every throw leaves its own trail (dust, a glowing crescent, flying stone), and he leans back and pulls each blade home by its thread. An answered star is cut apart and its arms fly past the player while the thread whips back and jerks his arm. During Four Roads Home the floor goes dark, the threads form a web and the next blade glows; when several blades come home, only the first path is fully bright, and every path is bright at least 0.6s before its blade arrives (render/bosses/ThreadArt.js, effects/yori/). His ultimate is a scene of 5s in 2D (cinematics/yori/, numbers in data/yori/ultimate.js) while the clock of the fight stands still: he leaps to the far side, always in the upper half, his four blades lock into a star above his hands, and it grows to 2480 px while the camera pulls back until both fighters are about 3% of the screen high, with a thin light outline (render/TinyOutline.js). Then silence, his mask cracks, and he throws. The flight of 0.9s is normal play, seen from far away by StarLens.js; the gold ring never gets smaller than 92 px on the screen. Sent back (1.8s), the star strikes him and breaks into four blades that stand around the arena until the stun ends. A hit (1.4s) is one white line, throws the player over the floor, and the blades fly home one by one. Dodged, it falls apart behind the player without a scene. The gathering and both endings also play in 3D (cinematics/yori/solid/, numbers in data/yori/solid.js) with the player's real class, look and weapon, at the same moments and with the same damage and end; the flight is always drawn in the normal view. The 3D loads before the fight, and if it fails at any moment the 2D goes on from there. In the intro a blade flies home into his hand; beaten, he catches one last blade, nods and sinks away (cinematics/yori/LastCatch.js). His stars: beat him, parry or evade both giant shurikens in one fight and win (a hit or a plain dodge loses it; `answers` in systems/ArenaStars.js, told by GiantStar.judge), and win within 150s. All three give 1 Totem, once per run. The tests add two stand-ins of their own (tests/helpers/StandIns.mjs), which the game never sees. An entry with `finished: false` never shows in a release; without any boss the list says "The water shows nothing yet."

#### Master Pash, The Far Fist

An old martial artist whose punches fly as fists of air. Level 75, 262 player hits of HP, a stun bar and a 9s stun. He has only red, gold and blue attacks. Numbers are in data/pash/fight.js, his stun in data/arenaBosses/pash.js. The whole fight, his look, faces and sounds, the mist, his bows and his two scenes in 3D and 2D are built.

- **Stars:** win without letting him finish a Deep Breath, win without a touch from his Hundred Fists, and win within 150s.
- **Long Fist** flies at 450 px/s, half as fast as at first, after the user found it too hard to dodge.
- **Reward:** 1 Totem for all three stars, once per run.

- **Reading him:** closed fists with a red edge are red and must be dashed. Open palms with a gold edge are gold and must be parried or evaded. Each gives a ring and a sound 0.5s before it lands, also while it is flying. Two answers are never closer than 0.45s. His hits stun the player half as long as usual: 0.35s for red and 0.7s for gold (stunShare). His red hits deal 100% and his gold hits 150%, instead of the usual 150% and 300%, because nearly all his attacks are red or gold. A fist that reaches the edge bursts there in a small circle.
- **Red:** Long Fist (fast, straight), Closing Door (a circle of 210 px around him), Falling Palm (lands where the player stood after 0.75s), Closing Hands (two fists from both sides), Rising Fist (second phase only: a dark ring of 105 px where the player stood, and 1s later his reflection punches up through the floor; no other attack ever lands within 0.45s of it), and Fist Storm (a lane 230 px wide for 4s that slowly follows; step out of it).
- **Gold:** Mountain Fist (big and slow), Twin Mountains (two, 0.6s apart), Returning Fist (passes by, turns and comes back from behind), and Mountain Step (he steps in and hits). A parry or evade sends a Mountain Fist back at him, which fills his bar by 16%.
- **Deep Breath (blue):** he breathes in for 3s and slowly pulls the player closer, first after 15s and then at most every 25s. Five marks break it: a normal hit counts 1, a charged attack or an E skill 3, each quick cut of the Reaper 1, an ultimate all. One charged attack counts once, however many small hits it lands, and also when the Ronin's moon or the Reaper's blood is empty. The heavy attack is ready the moment he starts. Beasts and side hits do not count. Broken, he is stunned for 1s and his bar rises by 30%. Not broken, he hits for three normal hits, a dash does not help, and a player above half HP keeps at least 1 HP. This hit is one of two scenes that take hold of the player.
- **Second phase:** at 50% HP he bows for 1.6s and throws off his robe with a shout, never during a stun. His combos get longer, Rising Fist can open them, and Fist Storm ends in Twin Mountains. From now on his reflection is dark, with glowing eyes, holds its own pose and drifts away from him; it is gone while a Rising Fist is on its way.
- **The two scenes (cinematics/pash/, numbers in data/pash/scenes.js):** they play when Deep Breath is not broken, 3.6s the first time in a fight and 2s after that. They cannot be skipped, but pausing holds them. The game clock and all cooldowns stand still, and shots in the air wait. Afterwards the player cannot be hurt for 1s and has all dashes, and he waits 1.5s.
  - **One Finger (first phase):** the air drags the player to him, then everything stops and goes silent. He puts one finger on the player's chest, smiles and taps. A fist as big as the room bursts out behind the player, who skips across the mirror three times, each time lower and softer, like a flat stone.
  - **Through the Mirror (second phase):** the player floats up while his dark reflection looks up from below. A giant fist punches the player through the floor. In the quiet world under the mirror the reflection punches them back up, the mirror bursts, and they fly past the moon and land.
  - The lock-on mark is hidden, and the weapon points away from his face. Reduced Flashes and Screen Shake apply. Both scenes are drawn once while the first fight loads (cinematics/pash/PashRehearsal.js).
  - **In 3D (cinematics/pash/solid/, numbers in data/pash/solid.js):** both scenes play in 3D with the player's real class, look and weapon, at the same moments and with the same damage and end as in 2D. The camera starts and ends exactly on the view of the fight. The 3D is built while his fight loads, only for him, and freed on leaving. It has seven quality levels and picks one that the device draws fast enough. If the 3D fails at any moment, the 2D goes on from there; Cinematics set to 2D never builds it.
  - **His 3D body (data/pash/sculpt.js):** made of round shapes that melt into each other, with a robed and a bare version and six faces. The mirror is real: everything above it is drawn a second time upside down, and in the second phase his reflection has its own pose and glowing eyes.
- **Look (data/pash/look.js, render/bosses/PashArt.js):** a thin old man with a white beard, a topknot, an open robe and wrapped hands that float apart from his body. Every attack has its own first pose of the hands. Hands, beard, topknot and cloth move on springs, so they follow late and settle (entities/pash/PashFigure.js). He is calm in the first phase and determined in the second, breathes in with round cheeks, coughs when his breath is broken, and kneels and laughs during his stun.
- **Mist:** thin mist drifts over his floor. Flying fists tear holes in it that close within 2.5s (render/FloorMist.js).
- **Bows:** he bows in the intro. Beaten, he bows with a sad smile and sinks through the mirror in 2.4s (cinematics/pash/PashBow.js). The win counts the moment he is beaten, also when the player leaves during the bow.
- **Measured with bots (20 fights per class, decent play):** 82s for the Ronin to 116s for the Swordsman and the Mage, first stun after 17 to 21s, then one every 23 to 26s, never a win before the third stun. They break 86 to 94% of his breaths. These numbers are for level 75. From level 85 fights last 65 to 90s, and at 100 his hits do 30% of the damage; below 75 he quickly gets too strong (docs/specs/master-pash.md §11).

## 11. Difficulty and End Screen

- Difficulty starts at 1 and increases by 1 each time the player beats Zen, up to difficulty 3 for now.
- Higher difficulty raises enemy levels and stats (on Challenger and Apex, enemy levels also follow the player's level; see §9.1), switches drops to that difficulty's more valuable materials, and raises the level cap (20, 50, 100).
- The end screen shows victory or defeat, playtime, and difficulty level. Revive restarts from the last checkpoint at the map center with a fresh map, keeping the difficulty and the playtime. A checkpoint snapshot records the checkpoint level reached (with the level progress and inventory at that moment). Checkpoints depend on the difficulty (the checkpointRules setting). Casual: the snapshot is taken at death, so the player revives exactly as they died and keeps everything. Challenger: checkpoints are at levels 3, 5, 8 and 10 of every 10 levels, up to the cap of 50 (3, 5, 8, 10, 13, 15, 18, 20 … 48, 50). Apex: every 5th level up to the cap of 100 (5, 10, 15 … 100). On Challenger and Apex a fall costs 1 level (deathLevelLoss), but never below the highest checkpoint reached on that difficulty, however many times the player falls: on Challenger, dying at 37 with checkpoint 35 revives at 36, a second fall at 35, and later falls stay at 35; dying at 38 (a checkpoint) revives at 38. On Apex, dying at 49 revives at 48, then 47, and never below 45. Materials are always kept, lost levels are not refunded, and level progress is lost when a level is lost. Continuing into a new difficulty takes an entry snapshot, so the player never revives below the level they entered with. The Level page shows the next checkpoint and what is at risk.
- **Hexa Crystal:** the first victory on Apex adds a line to the Victory screen saying a Hexa Crystal was gained; on the other worlds a message says it after landing (§4.1).
- **Layout:** the panel grows with its rows and buttons and always sits in the middle of the screen.
- **Defeat timing:** the death is recorded when HP reaches 0, so closing the game during the animation still counts it. The End Screen opens 1s (deathEffects.player.endDelay) after the soul has risen, with the defeat sound.

## 12. Visuals and UI

- Shapes only, no sprites. Player is a circle.
- Enemy shapes: triangle (common), square (elite), pentagon (legend), octagon (boss).
- **Color and attention:** color tells the player where to look, using techniques from Pixar's films: a limited palette with key hues saved for what matters (WALL-E), saturation judged against its surroundings, light aimed at the key area, and a color of its own for each character. The rules:
  - Red and gold belong to attack telegraphs, violet to Zen and his enemies, and blue, green or wine red to the player's class. Scenery never uses them at full strength; tests/color.test.mjs checks this.
  - Enemies share one violet family that darkens with danger: Common #b594ff, Elite #8a4fe0, Legend #4a2f9e with a faint ground glow, Zen #352b5c with a #9b7bff rim and a stronger glow. The boss entrance glows violet too.
  - The player stands in a soft white ground light. Melee effects are blue and cyan (#5ee7ff), Ranged effects are mint (#7dffb5), Summoner effects are cream and rose (#ffd9bd), Mage effects are orchid pink (#ff9cec) and take the colors of the path's elements, Ronin effects are silver and violet (#cfc4ff), set per class in its heavy entry.
  - Each area has a grade over the scenery, below all entities: the meadow darkens slightly toward the screen edges (up to 30% #1f3d3a), and the boss room is a violet dusk (22% to 62% #1d1838).
  - While a red or gold cue is on screen, the scenery darkens by 22% (in over 0.12s, out over 0.3s) so the telegraph is the brightest thing in view. Enemy slashes are drawn in their attack color, and pale violet for normal attacks.
  - **Stack bars (ui/stacks/, numbers in data/stackBars.js):** each special class has a bar of its own on top of the HP bar, after the Forte bars of Wuthering Waves. It only shows the stacks the class already has and changes no rule; the signs around the character stay. A class names its bar with `stackBar` and reports its stacks with `stacks` (share from 0 to 1, and how often they were spent).
    - **Ronin, MoonBar:** three crescents on each side light up from the outside in, one per point, and the moon in the middle grows with them. Full: it glows and petals drift by. A red or gold hit breaks the lost crescents into shards, and Moon Draw sends light out to both sides.
    - **Reaper, BloodBar:** blood runs along a scythe blade past two notches, one per step. Full: the blade glows and drips, and a grin with two eyes opens on it. Lost blood splashes off, and Drink sweeps along the edge. From level 50 the combo streak stands above the blade as *Combo ×2*, grows with it and turns red at ×10. It has nothing to do with the level of the heavy attack.
    - **Assassin, ChainBar:** lightning runs through three links between two daggers. Full: the chain is white and tight, with sparks on the blades. Spent links shoot out through a dagger. Current is never lost, so nothing falls.
    - An empty bar is half see-through 4s after the last fight. While the player or an enemy stands behind it, it is see-through too, so it hides nobody. Reduced flashes makes its light weaker and the lightning calmer. It grows with the HP bar on a phone and has no sound of its own, because gaining, losing and spending already have theirs.
  - **Status icons:** a row of 26 px icons (46 px on a phone) sits just above the HP bar, or above the stack bar of a special class, starting at its left edge, for every temporary effect on the player (hud.statusBar in data/config.js). Buffs are green circles: Heal, Oathguard, Bloodrage (while its bonus is at least 1%), Aegis, Gale Step, Last Dawn, Eye of the Storm, The Great Hunt, Falling Mountain and One Heart. Class skill and ultimate buffs use the same symbol as their E or Q button. Debuffs are red rounded squares: Stunned, Frost (on Terence's ice) and Wading. A dark sweep covers the icon as its time runs out; Bloodrage and Wading have no timer. Hovering an icon shows its name, whether it is a buff or debuff, what it does with its current numbers, and the time left. Always-on passives have no icon, and hovering never blocks attacks.
  - The player's HP bar is green on a dark frame and turns orange (#ff9a5c) at 30% HP or less. **Poison on the bar:** the end of the HP that poison will still take is drawn dark green with moving light stripes. It is part of the same shape as the HP: it ends where the HP ends now and begins where the HP will be once the poison is over, so that edge stands still while the stripes shrink toward it (ui/PoisonPart.js, `bar` in data/kiyo/fight.js, tests/healthBar.test.mjs). While a shield is up (Aegis or Last Dawn), a blue outline wraps the HP bar and shrinks from the right as the shield absorbs damage, leaving a faint track; two shields count together, a hit flashes it white, and it fades when the shield is gone (ui/ShieldOutline.js, hud.shieldOutline). Enemy HP bars are pale violet (#c9a2ff). Labels in the world are white with a dark outline.
  - Menus show one violet button for the main action (Continue, or New Game without a save; Enter the world; Resume; Revive); all other buttons are leather brown.
- **Theme:** everything to read sits on parchment, in a stitched leather frame, with dark brown ink; HUD pieces are night violet with thin brass edges. Every button is a plaque with cut corners and a brass line (ui/PlaqueRenderer.js). One serif font is used everywhere (theme.font). Panels come from ui/ThemePanel.js.
- **Rules every page and window follows** (tested in tests/uiRules.test.mjs, tests/journal.test.mjs and tests/lessonMenu.test.mjs):
  - The same layout on a computer and a phone, on one screen without scrolling. What does not fit gets tabs or arrows.
  - A page has its list on the left, what is chosen large in the middle, a panel on the right and its main button below the panel (places in ui/menu/MenuLayout.js).
  - One purple main button, at the right. The others are brown. Deleting and giving up are red, stand apart and need a held or a second press.
  - A tap only chooses; the main button does it. The chosen thing shows by a frame or a tick, not only by its color.
  - A button that cannot be used says why.
  - The red X at the top right closes every page and window. The pause menu, the end screen and windows that need an answer have buttons instead.
- **Menu scene (render/MenuScene.js, data/menuScene.js):** all screens outside the world share one living night scene: stars and falling stars, another world hanging in the sky, floating islands, a lit castle, hills, fireflies and a turning rune portal, moving slightly with the mouse. The character of the save played last stands before the portal. Now and then Zen's eyes open inside it and follow the mouse. After a win the same land lies in dawn light without the portal; after a loss it is dark.
- **Entering the world:** Continue, Enter the world and a named new game dive into the portal for 1.05s (ui/PortalDive.js) before loading.
- **Saves:** each card shows the save's name, character, class, level, difficulty, area, playtime, a wax seal per difficulty where Zen was beaten, and when it was last played. The chosen card is lifted, has a thick frame and a tick, and is the only one whose buttons show. The Save Book is read-only: a Journey page (class path, level progress, place, seals, deeds) plus Stats, Skills, Titles, Companion, Memories and Inventory, each only once the save can use it.
- **One look for the menus (ui/menu/, data/menuScreens.js):** Class Select, Saves and the Save Book share their places on every screen size: the title at the top left, the red X at the top right, and the main button at the bottom right under the thumb. Only that button is purple, and Delete is red and stands apart. What is selected shows by its shape (it slides out, or gets a frame and a tick), not only by its color. A newly chosen character grows into place over 0.2s and swings its weapon once with its own sound (`swingSound` in the class entry). Arrow keys and WASD move the selection, Enter presses the main button and Esc does what the red X does.
- **Names:** up to 24 characters (save.nameLength), typed or picked at random from JOURNEY_NAMES. A save without a name shows as Journey and its slot number.
- **Loading screen:** whenever a map or the boss room has to be drawn first, or the player travels, a loading screen covers the pause: a sky in the area's colors, rising stars, a turning magic circle with runes, the place's name, a gameplay tip and a progress line. From Challenger on, the tip on the way into Zen's room is about Zen. It lasts at least 1.5s for maps and 0.9s for the boss room and travel, and the game clock waits (CONFIG.loading, data/loading.js).
- **World map (M or click the minimap):** pauses the game and shows the whole area painted in its own colors with place names, waypoints, discovered camps, Zen's entrance, the player and one pin. Drag moves it, the wheel zooms, clicking a mark shows its details (with Travel on awake waypoints and the player’s own waystone) and clicking empty ground sets a pin, which the minimap also shows. M, Esc or × closes it. A camp appears after the player comes within 620 px of it. Awake waypoints, found camps and pins are saved with the run and survive death.
- **Area looks:** data/looks.js holds each area's colors. Amberfall Valley has muted amber grass, maples and birches; Moonreach Highlands has blue-violet grass, pines, moonwoods and crystals under a night grade; its snowfield is pale blue and its desert a muted dusk tan, both kept mid-tone so attack colors, white effects and text stand out. Campfires are a soft, dim orange so they never read as a red or gold attack.
- **Patch Notes (states/PatchNotesState.js, ui/notes/, texts in data/patchNotes.js, sizes in data/patchNotesView.js):** all changes of one version on a single page that scrolls, the one screen where scrolling is wanted.
  - Categories in this order: New Features, Classes, Bosses and Enemies, Items, Balance, UI and Controls, Bug Fixes. One without changes is left out. A new class stands first in Classes, with a "New Class" tag above its name. Changes to a class stand under its name and picture, changes to a boss under its square icon (`boss: 'yori'` in the entry, its name is used when the entry has none; `gallery` lists several bosses as a row of icons with names; render/BossIcon.js, data/bossIcons.js). Every boss has an icon. Kiyo is marked secret: only the icon and name stand in the 1.1.1 row of all bosses (user, 2027-01-01), and no entry ever tells more. A changed number shows old → new in one neutral color.
  - The list on the left jumps to a category and lights up the one being read. Drag, wheel, or the up and down arrows scroll, and a flick keeps gliding.
  - Newest version first. With two or more versions, arrows at the top (or left and right, or a swipe) turn to an older or newer one.
  - A version number is its branch name without the v. tools/check.mjs reports a branch from v1.1.0 on that has no notes. The numbers in the notes are history and are never read from config.
  - A dot on the menu button shows until the newest notes are opened. This is saved for all saves together.
  - Never name a secret: hidden bosses, the ending, Zen's moves, what a class's own guide keeps back, or a class still hidden in the released game (tests/patchNotes.test.mjs).
- **Map look (Casual; the other areas use the same layers in their own colors):** a fresh fantasy meadow, drawn procedurally with canvas shapes (no image files) from the mapSeed setting, so it looks the same every run. Decoration is render-only, drawn below all entities, and never changes hitboxes or gameplay. Ground: muted grass (#86b37a) with 220 soft patches in light green, dark green and teal shadow (120–320 px, 12–18% opacity), pre-drawn in 1000 × 1000 px chunks and drawn only on screen. Cliffs: each obstacle is a stone formation inside its hitbox: an uneven top (8–10 points), a darker 28 px front face with 3–4 cracks, moss on top, grass tufts at the base and a shadow to the bottom-right. Obstacles 300 px wide or more get a smaller second level raised 16 px. Border: a 220 px cliff wall outside the playable edge with boulders, moss and about 150 round trees on top, three layers of hazy snow-capped mountains beyond it moving at 0.9× camera speed, and a sky gradient (#bfe6ff to #e9f7ff) behind everything. Sunlight is a faint white gradient from the top-left, and shadows fall to the bottom-right. Life: 1500 grass tufts of 3 blades, spread evenly with Poisson-disk sampling (at least 60 px apart, the grassMinSpacing setting), sway 8° at 0.4 Hz as a wave across the map; tufts within 40 px of the player or an enemy bend 18° away and spring back over 0.35s. There are 400 small flower clusters (pale white, blue, lilac and teal), 40 pinwheel flowers turning 60° per second, and 200 small stones. Five soft cloud shadows drift across the map at 20 px/s, and 40 dandelion seeds and 20 leaves drift across the screen, fading near its edges. Counts scale with the area, so the boss room and tutorial arena get fewer. Ponds are drawn above the ground and below entities (see "Water look and feel" below), and no grass, flowers, pinwheels or stones grow inside them. Detail: mapDetailLevel (high, medium, low) sets 1500, 720 or 300 tufts and scales the drifting particles to match.
- **Water look and feel:** ponds go from pale shallows to a deep blue center, with a wet sand rim, pebbles, a white foam line that follows the shore, foam that laps toward it, a slowly moving web of light in the shallows, and small glints. Lily pads bob, some with a flower, and drift away from anyone near; reeds sway and bend. Everything here is visual and never changes movement or hitboxes.
  - Wading: anyone in water has a wavy waterline across the lower body, a foam ring and a shadow under the surface, easing in over the same 0.1s as the slowdown.
  - Movement: moving leaves a V-shaped wake; standing still only makes a slow ring every 1.1s. Dashes and lunges (330 px/s or more) leave a stronger wake and spray.
  - Splashes: walking in makes a small splash and dashing in a big one, scaled by body size. Melee heavy hits, Legend explosions, dying enemies, spent projectiles and drops also splash when they land in water. Rings stay inside the pond. Leaving water throws drips and leaves wet marks on the grass for up to 2.4s.
  - Sound: water sounds are built from bubbles, short tones that rise in pitch, over a soft wash of noise. Bigger bodies sound deeper. Walking in, dashing in, rushing through, wading, leaving, small plops and explosions each have their own sound, and ponds near the player drip at random.
  - Settings: CONFIG.water, with sounds in data/sounds.js.
- **Ronin's cuts (effects/katana/, data/katana/slashes.js):** stillness, one cut, stillness. A cut is one stretched picture of the blade, a hair-thin bright edge, a silver crescent with a violet rim that tears open from its tail, and a thread of light that hangs in the air for a moment.
  - **The world answers:** grass bends away, water parts, and snow and sand keep a thin line for a moment.
  - **The body (entities/katana/):** the round body stays, with feet, hands, a sheath and poses of its own. Hat, hair, scarf, cape and ribbons are cloth that lags behind and settles by itself.
  - **Cut enemies:** a thin line crosses the body, and the two halves slip apart and close again. On a kill they keep sliding and turn to moonlight. Bosses only show the line.
  - **Order:** everything is drawn below red, gold and blue warnings.
  - **Zanshin (effects/katana/SenseGlint.js):** a small star flashes across the enemy's face and a thread of light runs there from the open sheath, both gone within 0.7s. Each color has its own star: a single thin ray for normal, a long and a short ray for red, eight rays for gold, six for blue.
  - **Falling Petal (effects/katana/PetalDrift.js):** two pale petals hang at the moon while charging. When one goes, the player leans aside and a soft shape of petals stays where they stood, comes apart from the side of the blow and flutters down.
- **Beasts:** animal shapes of dark wine-red smoke with a cream edge and pale eyes, slightly see-through. They are drawn below enemies and attack warnings, so they never hide one, and never flash red or gold (data/beasts.js, render/BeastRenderer.js). A wolf runs, turns, bites and leaps; the bear gains claw marks, stone or a glowing heart with the player's class.
- **Mage (effects/mage/, data/mage/effects.js):** an open book floats beside the hand and turns its own pages, and bolts leave from the orb above it. While charging, pages rise and circle the orb.
  - **Signs (render/ElementSigns.js):** marks, flames or drops circle the enemy, one per stack, clear of its name and HP bar. Ice wraps the body in a clear shell that cracks before it thaws.
  - **Fire and lightning:** explosions show in the order the lightning jumps, 0.08s apart. The wall is a row of flames with embers, and it stays below attack warnings.
  - **Water and ice:** the whirlpool turns inward with foam; broken ice flies outward in shards.
- **Reaper (effects/reaper/, entities/reaper/, data/reaper/figure.js, motion.js and slashes.js):** loose, loose, vicious. He sways and drags the scythe, then every cut is sudden and exact. Ash gray, black and dirty bandages; the look goes from a hood to a torn coat and one glowing eye, and at last a broken halo of blades and floating bandages.
  - **Scythe (data/reaper/scythe.js):** black iron with a dark red cutting edge, a shaft and blade back built like a spine, and a long curved blade. It grows with each class: worn and chipped with few bones, then longer with small thorns, then red cracks and a second small blade, and at last thorns almost to the tip, dripping blood and a red eye in the joint. Blood fills the blade from the tip while the heavy attack charges. Its look never changes the attack range.
  - **Blood** is near-black crimson with an ink outline, always below attack warnings, and never a ring or a filled area, so it cannot be mistaken for a red attack. Wounds and stains, but no organs and no severed limbs.
  - **Drink:** a stretched smear toward the target, one thin cut per hit at its own angle, then he lands crouched and the blood bursts from all cuts at once.
- **Assassin (effects/dagger/, entities/dagger/, data/dagger/figure.js, motion.js and effects.js):** smoke, then a spark. Everything flows softly, and only an attack is sudden. Nearly black clothes, a half mask, two daggers on one chain, and hair of blue shadow fire that grows as the links fill.
  - **How much lightning:** clicks 1 to 3, shadows and the double have none, only a thin pale cut. Click 4, a locked chain, a Snap and a finished combo have one bolt, Spark one, Surge three, Black Bolt one big one. Standing or running, one small bolt runs along the chain every 3 to 5s, and none with Reduced Flashes on.
  - **Bolts (effects/dagger/BoltArt.js)** appear at once, keep their shape and fade in 0.3s. On the ground and on enemies they are white with a pale ice edge, never the blue of a warning, and the class never draws a closed ring around an enemy.
  - **Calm on purpose:** standing still with full links, no step changes more pixels than the Ronin or the Reaper. tools/scenes/calm.mjs measures it.
  - **Shackle (effects/dagger/ShackleArt.js, DAGGER_SHACKLE in data/dagger/effects.js):** the chain hangs loose between hand and enemy, drawn below enemies and warnings. In its last second it pulls straight and turns white, and a white ring closes on the skill button. Snap scatters its links; when time runs out they just fall. With Long Chain the free end waits on the ground.
  - **Slipping through a red or gold attack (cinematics/dagger/SlipScene.js, solid/SlipPlay.js, numbers in data/dagger/slip.js):** a mini ultimate in 3D, with the same beats in 2D as the backup. Time stops, the attack cuts through smoke in its own color, a chain shoots out of the dark and winds around the enemy, light runs along it while the Assassin stands behind with glowing eyes, then 0.14s of silence, and the chain pulls tight in one strike.
  - **Lightspeed (numbers in data/dagger/wire.js):** made after hand-drawn anime lightning.
    - **Hold:** sparks climb from the feet to the head, the hair rises, a buzz grows louder and the dash button fills. A tap is only a dash, and letting go early calls nothing.
    - **Strike (effects/dagger/SkyStrike.js):** he throws his arms wide, a thick white bolt comes down from above the screen and he stands in it as a dark figure for one moment. Then a short blank, a second bolt of another shape, and thin remains. Light and small bolts run along the ground. The game stops for 0.07s.
    - **Aura (effects/dagger/WireAura.js):** spikes of lightning cover the whole body and get a new shape at uneven times, 0.04s to 0.13s apart. Bolts jump between hands, feet, head and blades, the hair turns to bright lightning, and the light falls on him and the ground. When he runs, the spikes stream backwards.
    - **Trail (effects/dagger/WireTrail.js):** three jagged lines, from the body and both hands, that break up at the end, with blue afterimages between them and sparks on sharp turns.
    - **Speed (entities/dagger/SpeedSense.js, `speed` in data/dagger/wire.js):** while he moves, the ground blurs along his direction and he, the enemies and drops stay sharp (effects/dagger/GroundBlur.js). His body stretches backwards (SmearBody.js), wind lines pass by (WindLines.js), and the grass bends behind him. Starting cracks three rings through the air and throws dust (SonicRing.js, sound wireLaunch); stopping lets wind and dust overtake him (wireStop). A normal walk shows none of it, and reduced flashes makes it weaker.
    - **View:** the camera eases out to 0.72 zoom during the run, about 40% more in every direction, looks ahead of him, and eases back after it. In the 2 safe seconds after it his body is half see-through.
    - **Sounds:** wireGather while holding, wireCall for the strike (crack, tearing and a short rumble), wireAura as a crackling loop with small wireCrackle snaps over it, more often while running, and wireEnd.
    - With reduced flashes one calm bolt fades slowly, nobody turns dark, and the aura is dimmer and keeps its shape. On a phone it is a thumb held on the dash button, and the button empties while the lightning lasts.
  - **Never There:** a missed attack shows Miss! over the player, a ? under the enemy and a burning shadow where he stood. It does not count as a dodge.
  - **Nowhere to Run as a place (effects/dagger/DomainArt.js, data/dagger/place.js):** the ground turns into dark water-like shadow with slow blue flames, twelve chains stand at its edge, and the world outside is gray and far away. Enemies keep their colors and are drawn on top of it, and the whole picture stays as bright as the quiet beats of Moonless Night. Flames out of view are not drawn.
  - **Attacks inside:** each dash is one thick white bolt with a blue glow, three side branches, a second flicker, light on the ground and sparks at the enemy (effects/dagger/DashStreak.js). Every finished combo, up to four, makes it wider and adds a branch. There is no flash over the screen, and with reduced flashes the bolt is dimmer with one branch and no flicker or sparks. E throws a chain (effects/dagger/ChainLash.js) that wraps around the enemy and stays staked to the ground, and one chain at the edge shakes at every press. Thousand Cuts is eight dashes that form a star, Gallows pulls the enemy off the ground on five chains (effects/dagger/GallowsArt.js), and Execution goes up and falls on the enemy as one bolt.
  - **What stays (effects/dagger/DomainTrace.js):** every dash leaves a faint line on the ground and every E its chain. Each finished combo makes the lines brighter, lights three more chains at the edge and lets three more shadows stand around the enemy, up to twelve. All of it is gone when the domain closes.
  - **Nowhere to Run as a scene (cinematics/dagger/NowhereScene.js):** the daggers meet, all color runs out of the world into the player's shadow, the shadow spreads, and eight chains rise from its edge and close high above. One bolt drops, Umbra's wings open, and for a moment only the eyes glow.
  - **Last Link as a scene (cinematics/dagger/LastLinkScene.js):** the chains fall, and shadows rise around the enemy, each in the pose of a strike the player really made (entities/dagger/BurntShadows.js keeps the last twelve; missing ones are filled with the four clicks). Their chains pull tight, and they strike one after another, faster and faster (times in data/dagger/volley.js). Then silence and a close look at the player, who cuts through as one black bolt and stands with the back to the enemy, pulls the chain, and the dark world breaks like glass (cinematics/dagger/GlassBreak.js) with the bright one behind it. **It grows with the finished combos:** 4, 6, 8, 10 or 12 shadows, a wider bolt and a stronger shake, and after four combos a second, giant bolt falls from the sky.
  - **Both in 3D (cinematics/dagger/solid/, numbers in data/dagger/solid.js, connected by cinematics/dagger/PairView.js):** the same beats with the player's real look, starting and ending exactly on the view of the fight.
    - **Nowhere to Run:** a close look at the face, the clap, then the camera flies back while streaks of color run over the ground into the shadow. The world turns gray from far away to the feet. From behind, the shadow spreads as dark water with burning edges, and eight chains close into a crown. The last shot shows only the eyes.
    - **Last Link:** the chains fall one after another, a slow walk around the target shows the shadows standing up behind it, and the pull is seen from above. The camera sinks and circles while the shadows run through the target one by one. In the silence it looks into the player's face; whoever stands in between is not drawn. The cut is seen from the side, then the second bolt, and last the player from the front, with the enemy behind them on the chain. The glass break is the 2D one, made from the last 3D picture.
    - **How it is made:** the domain is a circle in the shaders of the ground, the grass and the rocks, so it fits every place and works in the snow and in dungeons. The water mirrors everything that stands on it. The painted ground of the 2D domain lies under the water in the same tone, so the cut back to the fight is not seen. The twelve shadows are statues built once while loading, one per strike, and only moved after that (Statues.js), which halved the time per frame.
    - **Quality:** five levels like the other 3D ultimates. The two lowest have no mirror, the lowest no shadows under the figures. Measured on the development PC, a frame costs about as much as one of Moonless Night.
    - **Researched first:** effects that end at a place in the world ([oliverm-h](https://oliverm-h.blogspot.com/2014/08/ue4-localized-post-process-effects.html), [Godot docs](https://docs.godotengine.org/en/4.4/tutorials/shaders/advanced_postprocessing.html)), chains ([godot-catenary](https://github.com/Donitzo/godot-catenary), [rope physics](https://hugonyberg.github.io/RopePhysics.html), [drawing a rope](https://blog.devgenius.io/verlet-integration-rendering-the-rope-97dae2832dce)), lightning ([krazydad](https://krazydad.com/bestiary/bestiary_lightning.html), [Godot shaders](https://godotshaders.com/shader/random-2d-lightning-strikes/), [lightning strips](https://www.ui-skills.com/skills/mengto/lightning-energy-skill-vfx)) and breaking glass ([Godot shaders](https://godotshaders.com/shader/simple-glass-broken/), [Voronoi cells](https://gamedev.net/shaderlab/22-voronoi-cells/)).
  - **Always true for both:** nothing covers the target at the hit, the number stays readable, never more than three full flashes in any second, and weaker ones with Reduced Flashes. Weak devices break the glass into fewer pieces.
- **The Stone Palm (render/arena/):** StonePalm.js builds on MirrorFloor.js, so reflections, rings, mist and the bright stun work the same. CloudSea.js draws the drifting clouds and peaks far below, PalmStone.js paints the stone once and keeps the picture (smaller on phones), and PalmFingers.js draws the fingers live, leaning with the camera so they look tall. Weak devices show fewer clouds and no glints. His two 3D scenes stand on the same hand (cinematics/pash/solid/HandModel.js, shaders/stone.js): real stone fingers around the water, as open or closed as in the fight, the painted palm below the water, and clouds and peaks instead of the shadow giants. A finger that would stand between the camera and the fighters is left out of that shot.
- **The Old Star (render/arena/):** OldStar.js builds on MirrorFloor.js, like the Stone Palm. StarIron.js paints sand, blades and hub once and keeps the picture (smaller on phones), SandWind.js draws the drifting sand and the ring of wind, cut off at the hub, and StarGroove.js draws the grooves of the ultimate (`carve` in MirrorFloor.js, empty for every other floor). The inlay in the floor is a dark wine color, so it never looks like a red warning. Weak devices show less sand.
- **Moonglass (render/MoonglassRenderer.js, render/MirrorFloor.js):** the pool reflects the moon, the standing stones, the player and now and then a boss. Choosing a boss plays a 1.6s scene: its stone glows, its shape rises, the player sinks. Inside, the floor takes the boss's colors, with a huge moon below, flipped reflections of both fighters and faint giants around the edge. During a stun it turns bright and still in 0.4s. Weak devices show fewer stars and no reflections.
- **Master Pash's scenes in 3D (cinematics/pash/solid/, data/pash/solid.js):** a violet night against one warm moon. Fists are made of moving wind with bright edges and tear apart as they fade. The hit is always seen from the side, so nothing covers the player. Under the mirror the light falls through the broken plates into deep blue water. Researched first: water with reflections and refractions ([GPU Gems 2](https://developer.nvidia.com/gpugems/GPUGems2/gpugems2_chapter19.html), [jbouny/ocean](https://www.github.com/jbouny/ocean/blob/master/water-material.js), [WebGL water](https://levelup.gitconnected.com/implementing-animated-water-with-reflections-and-refractions-in-webgl-1104b556d5c1), [OpenMW](https://sources.debian.org/src/openmw/0.47.0-3/files/shaders/water_fragment.glsl)), light under water ([Renou](https://medium.com/@martinRenou/real-time-rendering-of-water-caustics-59cda1d74aa), [Ameye](https://alexanderameye.github.io/notes/realtime-caustics/), [Babylon.js forum](https://forum.babylonjs.com/t/chilling-undersea/56478)), melted shapes ([fast-surface-nets](https://docs.rs/fast-surface-nets), [SignedDistanceFieldJS](https://github.com/codegonite/SignedDistanceFieldJS)) and wind ([Real Time VFX](https://realtimevfx.com/t/wind-effect-breaking-sonic-barrier-need-help-with-the-texture/27462), [80.lv](https://80.lv/articles/check-out-this-stylized-ribbon-vfx-made-in-unreal-engine-5), [dissolve](https://gamedeveloper.com/programming/the-great-disappearing-act-creating-dissolve-vfx-with-unity-surface-shaders)).
- **Yori's ultimate in 3D (cinematics/yori/solid/, data/yori/solid.js):** a red evening with one huge pale moon over dark sand, and the hub of the Old Star as the floor. Black iron, white-hot edges and crimson channels. The camera dives to his feet, watches the four blades lock, and then pulls back in one unbroken move from his feet to about 90 m away, while the star grows from his size to wider than the picture; on the screen it only ever gets larger. At the widest moment both fighters are 2.5 to 3% of the screen high and the shadow of the star lies over the floor. Then a silent close look at his cracking mask, and the throw passes over the lens. Sent back, it is seen over the player's shoulder and then from behind Yori; a hit starts as a dark still picture with one white line. StarPlay.js holds what all three share, StarPicture.js draws them, and StarRehearsal.js draws a few trial pictures while loading, so the first one does not stutter.
- **HUD: a diep.io-like flat theme. HP bar at the bottom center, a slim line of 250 × 14 px, 26 px above the edge (310 × 18 px and 22 px on a phone), after the one in Genshin Impact: long enough to read, too thin to hide an enemy. Its text lies over it and rounds both current and max HP up, with commas, so a full bar reads 1,250 / 1,250. The level (Lv N) stands to its left as plain outlined text without a box, the skill display at the bottom right, three round-cornered buttons at the top right (Pause, Character with a pulsing gold dot when a level is affordable, and Journal with a dot when a page has something new; ui/TopButton.js, glyphs in data/topGlyphs.js; with a mouse, pointing at one shows its name and key, ui/TopLabel.js), difficulty and playtime under them, and Zen's HP bar at the top of the boss room. Every boss bar (Zen, dungeon bosses and Kiyo) shows the boss's level after its name, like KIYO · Lv 85. Skill display (arranged like Zenless Zone Zero's touch controls): four round icons, or five with a class skill, placed as offsets from the bottom-right corner: Attack (−139, −98) 86 px, the largest; Dash (−52, −48) 64 px at its lower right; Parry or Evade (−52, −146) 64 px above Dash; the class skill, once learned, (−226, −48) 64 px to the left of Attack with the key label E; and Heal (−304, −42) 44 px with a plus glyph to the left of the class skill. Attack and heavy attack share the Attack button: a ring around it in the class's heavy color is full when the heavy attack is ready, empties when it is used and refills over its cooldown with the time left above it, while the button itself stays bright because normal attacks still work. Each is a dark circle (#1b2330 at 70%) with a 3 px white outline at 60%, a centered vector glyph, and a pill key label (13 px bold) at its lower right: LMB, RMB, SPACE, E, Z. Glyphs come from each class's entry in data/classes.js (melee: sword, big sword with burst lines, double chevron, blade block; ranged: bow with arrow, large arrow with speed lines, double chevron, swirl arrows). Cooldowns show a clockwise dark sweep with the remaining time (14 px, one decimal): dash over 0.8s and heal over 60s; the dash icon has 2 pips (6 px) for its charges. When an ability becomes ready its ring flashes for 0.2s and the icon pops 1.0x → 1.2x → 1.0x over 0.15s. Pressing a key shrinks its icon to 0.92x and back over 0.1s. While charging, the Attack button shows the heavy glyph and fills with the class's heavy color by the charge fraction and shimmers at full charge. With stance lock on, the parry or evade icon pulses a white outline during the stance. The Ultimate button (Q, 76 px, above the class skill) looks locked until it can be used: a gray outline, a darker button, a faded glyph and a padlock in the middle (skillCluster.locked). The class color still rises behind the padlock as it charges, and while it is on cooldown the time left shows under the padlock. When both the charge and the cooldown are ready, the padlock disappears with the usual flash and pop, and the full button shimmers. Pressing Q or clicking the locked button shows a small box above it for 2s (skillCluster.ultimateHint) that says what is missing: the charge, the cooldown, or both, with live numbers. It closes early once the ultimate is ready, and clicking the button still attacks as usual. While staggered, all icons drop to 40% opacity tinted in the stun color.**
- **Character screen (ui/character/CharacterScreen.js, numbers in data/characterScreen.js): one design for computer and phone, built like the character screens of Genshin Impact, Honkai: Star Rail, Wuthering Waves and Zenless Zone Zero. Press C or the character button; the game pauses underneath, and Esc, C or the red X at the top right closes it. It cannot open during the boss intro. The night sky of the menus fills the screen. Top left: the class name, level / cap and difficulty. Left: the pages as large named buttons with a dot when one has something new. Middle: the character, drawn large with the real player renderer over a round stage with an HP bar, always in view; it breathes, follows the mouse, attacks only when clicked itself, wears the look chosen on the Class page and glows on a level-up. Top right: the three class crystals with their counts; pointing at one or tapping it tells what it is for and where it comes from. Right: a parchment panel with the chosen page. It opens on Class when an upgrade is affordable, on Level when a level is, on the scroll when a chapter is unread, and otherwise on the page used last.**
  - **Stats:** six tiles; clicking one shows its breakdown below (base, level growth, titles and class).
  - **Level:** the level, the progress bar, the target selector, the material chips (tagged D1/D2/D3 by difficulty), Take back, stats with green +X gains, the next checkpoint and what is at risk if you fall, and Level Up.
  - **Skills (ui/character/SkillsTab.js, systems/SkillPages.js, texts in data/skillPages/, design in docs/specs/skills-page.md):** says what every unlocked attack, skill and passive does, with all its numbers; how to play the special classes stays in their guides. The character steps aside, so the page fills the screen beside the list. One row of tiles (Attack, Heavy, Dash, Guard, Skill, Ultimate, Heal, Passives), below them the parts of the chosen one, its text with notes, and its numbers, without scrolling.
    - **Violet words** name another move. A click or tap opens it, and a Back button leads back step by step. Locked moves are plain words and never linked.
    - **New:** parts that an upgrade added or improved have a dot until they are opened, and so does the page in the list (systems/SkillNews.js, not saved). Improved numbers are green, with the name of the small upgrade.
    - **Secrets of The Loose Link** stay hidden here until their chapter is done.
    - Every class has full texts, one file each in data/skillPages/. tests/skillsPage.test.mjs checks that nothing is missing and that every violet word leads somewhere.
  - **Class:** each path as one line of three looks with its small upgrades as points between them; the chosen one is described below. One button upgrades after a second click or says what is missing (§4.1).
  - **Moon Scroll, Bandage Notes or The Loose Link:** only in a run of a special class, there from the start (§12.3). On this page the character steps aside and fades out (`hidesFigure` in ui/character/ScrollTab.js), so the page fills the screen beside the page list and the drawing is up to 1.2 times as big. All its signs stand in one row, and the character is back on the next page.
- **Journal (ui/character/Journal.js, numbers in data/journalView.js, texts in data/journalText.js):** the same design as the character screen, for computer and phone, without scrolling. Press B or the Journal button; Esc, B or the red X closes it. It holds what you collect: Inventory from the start, Quests and Memories on Apex, Companion once Snow is found, and Titles with the first title or from Challenger on. A page appears only once it can be used (systems/BookPages.js), as on the character screen and in the Save Book.
  - **Layout:** the pages in a list on the left, a stage in the middle that shows what is chosen, a parchment panel on the right, and one big button below it for what can be done.

    | Page | Stage | Panel | Big button |
    | --- | --- | --- | --- |
    | Inventory | The item, large | A grid with room for every item, and what the chosen one does | Use, or why not. A Gate Key asks a second time |
    | Quests | The giver, or the story's flower | List, Story and Trust (§10.3) | Track; Give up stands apart in red |
    | Titles | The character with the three title slots | Everyday and Renowned, with arrows | Wear it, Take it off, or why not |
    | Companion | Snow, who can be petted | Bond (what it gives now and next) and Keepsakes (her charm too) | Mend the charm, or let her wear a keepsake |
    | Memories | The memory's sign | All seven, and the packing list when it is read | Play, Read or Put it away |

  - **Keys:** up and down turn the pages, left and right turn the parts or arrows of a page first, Enter presses the big button.
  - **Sound:** it opens and closes with the sound of a book.
  - **News:** a page gets a dot when it holds something new: a new item that is not a material, a finished quest, a new title, a memory, a keepsake or a higher bond (systems/JournalNews.js). The Journal opens on that page first, else on the page used last. The dots are not saved; loading a game starts without any.
- **Save Book (states/SaveDetailState.js, ui/saves/SaveBook.js):** the character screen's list, character and panel instead of a book. Stats and Skills are the same pages as on the character screen (the Skills page covers the figure and the buttons at the bottom, which are back on the next page); the others have a version made for the panel. Titles shows five at a time with arrows, Everyday and Renowned apart. A tap on a keepsake or an item explains it below. In Memories a tap on a seen one plays it and comes back to the same page. Up and down change the page; left and right turn the titles first.
- **Text fitting: no text leaves its box. Buttons and single-line labels shrink their font to fit (down to 70%, textFit.minScale), text blocks such as lesson card summaries wrap and shrink, and an ellipsis is used only as a last resort (ui/TextFit.js).**
- **Materials look: drops are small shapes with a 2 px dark outline and a soft shadow, bobbing 2 px: a diamond for Shards, a hexagon for Crystals and a glowing core for Cores, colored by rarity, with a count label when merged.**
- **Tutorial hub: Tutorial in the menu opens a hub of 14 lessons in three groups (Basics: moving, attacking, heavy attack, dash; Combat: enemy types, attack colors, parry, evade or blink, stun and knockback, class skills; World: materials and leveling, the map, the boss room, saving, what comes later). The three groups and the glossary are a list on the left, the class stands in the middle with arrows to change it, and the lessons of the group are in the panel. Nothing is locked; finished lessons show a check, the first unfinished one is chosen and marked Start here, and one button starts the chosen lesson. New players learn the essentials from the first-run guide (see 12.2) while they play; the lessons are extra practice to master each mechanic, and the guide’s last tip points to the pause button and says to choose Tutorial there. Each lesson runs in a practice room, step by step, with Replay, Back and one main button that says Ready, Next or, while the task is open, Skip step, and practice options (dummy auto or manual, speed, timing, reset room). The class skills lesson lends the player each path's level 50 class in turn, so they can try both E skills on a dummy before earning one, then a final class with a full charge to try its ultimate; its cooldown is 6s there (tutorial.skillCooldown), and the player's own run is not touched. The character screen in the materials lesson shows Stats, Level, Skills and Class for the practice hero, and there is no Journal. The menu's lessons offer the Swordsman, the Archer, the Summoner and the Mage. During a Ronin run the list has 13 lessons in plain wording, without the one about class skills (without in data/tutorial.js, tutorial/LessonList.js). All text lives in data/tutorial.js and reads numbers from config through placeholders, so it never drifts from the game.**
- **Simple Mode: a toggle in the hub that switches every lesson and glossary text to a short, plain version in larger type (26 px instead of 18 px). The choice is saved with tutorial progress.**
- **Glossary: the last page of the hub, with 16 words at a time, arrows for more and the chosen one in the panel. 73 game terms in data/glossary.js (one of them, Batak, appears only once the player has met it), each with a standard and a simple definition, including level progress and target level. Linked words inside lesson and glossary text are shown in violet and open their entry. Lesson 10 (materials and leveling) covers defeating targets, picking up the materials they drop, leveling up on the Level page of the character screen, choosing a target level, the six stats, and what a fall can cost.**
- **Minimap:** a circular minimap in the top left (200 px across, 16 px from the edges), shown on the map only and hidden in the boss room. It shows a circle of world space twice the camera width across (2560 px), centered on the player and not rotating. Its background is the same painted picture as the world map, so grass, water, paths, trees and rocks keep the area's colors. On top: the player as a white arrow with a view cone, enemies as violet dots that grow with their tier, waypoints, camps, the boss entrance and the pin. The entrance and the pin stay at the rim when they are far away. The frame is dark violet with a pale inner ring and brightens on hover, with an "M Map" hint below. It is drawn in screen space, so camera zoom and shake do not affect it.
- **Reach indicator:** a dashed aim line for the Archer, the Summoner and the Mage (260 px). The Summoner's starts at the bell and ends where the bolt ends, 210 px on. The Archer's (2 px, 8 px on and 8 px off, white at 35% opacity) runs from the bow tip, 26 px from the player's center, toward where the shot will go, ending where the arrow ends: 300 px from where the arrow leaves the bow (the arrowMaxRange setting), or at the first obstacle or map edge, matching arrow collision. From 180 px, where the arrow starts to slow, the line fades to 12% opacity. At its end is a white diamond outline 10 px across with four corner brackets (no ring, so it is not confused with red and gold telegraphs). While the line crosses an enemy within reach, the line and marker turn mint (#8dffc0); this can be turned off with reachIndicatorEnemyHighlight. During the draw the line rises to 80% opacity and the brackets close from 18 px to 12 px; at full draw the marker flashes to full opacity for 0.05s, and on release the line drops back to 35%. An optional faint circle (1 px, 12% opacity) shows the full reach around the player when showReachCircle is on (off by default). It shows on the map and in the boss room only, is drawn above the ground and below the player and enemies, and fades out over 0.15s while the player is staggered or dead.
- **Boss intro:** on entering the boss room, a 7.4s cinematic plays on real time (bossIntro in data/config.js). The 80 px black bars are in place from the start and the HUD is hidden. 0.05–0.5s: the picture fades in at 1.5x zoom while a round violet portal (60 px radius, effects/WorldPortal.js) spins open at the bottom of the room, with spiral arms, a rippling bright rim, a ring of runes and sparks pulled into its center. 0.45–0.85s: the player rises out of its center, growing and turning in its light, then steps forward to the entry spot by 1.25s. 1.3–1.6s: the portal collapses behind the player with a 5 px shake and leaves a faint sealed rune circle on the ground. 1.75–2.85s: the camera glides to the boss spot with ease-in-out while the room dims to 70% brightness from 2.3s and a dark vignette fades in. 2.05s: thunder rumbles. 2.4s: light is drawn in toward the boss spot. 2.6s: lightning strikes it, flares, throws sparks and strikes again along the same path, leaving a thin bright crack in the air. 3.15–3.55s: it rips open into a jagged dimensional rift (256 px tall, 160 px wide) with a dark starry void inside, cracks in space around it, flying fragments and a 5 px shake; smaller bolts keep jumping from its edges. 3.5–4.4s: two glowing eyes open in the dark and Zen comes closer inside the rift, a black shape growing from 0.3x to 0.62x. 4.38–4.7s: he leaps out to full size with overshoot; at 4.5s a second strike lights him up and the scene holds still for 0.08s, a ring grows from 40 px to 300 px over 0.4s, the screen flashes white at 30% for 0.2s and the camera shakes 8 px for 0.2s. Violet energy fades from his body by 5.0s and small bolts crawl over him, while the camera pushes in from 1.5x to 1.62x. The rift stays open behind him and closes at 6.25–6.65s, leaving a thin scar of light that shrinks away over 0.45s. Every shake in the rift scenes lasts 0.2–0.3s and fades. Lightning flashes the whole screen at most twice in any second, at 22% opacity. 4.8s: the name card (cinematics/BossNameCard.js, nameCard in data/config.js) tears open below him: a horizontal rift, 500 px wide and about 90 px tall, with the same dark void and glowing edges. ZEN slams into it from 2x to 1x over 0.18s in jagged 54 px letters drawn as shapes, white fading to violet, with a glow and flying fragments. At 5.2s a crack splits the letters and shifts the halves apart while small bolts run along the tear. ONLY ONE WALKS OUT then spreads out from its middle on the lower black bar, between two thin spikes of light. From 6.4s to 6.7s the tear snaps shut on the name. 6.7–7.4s: the camera zooms back to 1.0x, the bars retract from 6.8s, and the HUD and boss HP bar fade in from 7.0s. At 7.4s the battle starts. Press Enter to skip shows (14 px, 60% opacity) from 0.5s until 6.7s; skipping fades to black over 0.3s, cuts to the final framing with the player on the entry spot, and fades back in over 0.3s, and the 1.0s grace period still applies. A save made during the intro stores the entry spot. The boss room lesson plays the same intro.
- **Ultimate scene:** 3.45s on real time in 2D and 5.03s in 3D (8s for Moonless Night, which has a scene of its own, below), and like the E cast it cannot be skipped or shortened (ultimate in data/config.js; cinematics/ultimates/). 0–0.25s: the world freezes and dims and the camera closes in. 0.25–1.1s: a close-up of the character with moving light behind and the ultimate's name. 1.1–2.05s: 13 animated impact frames in one hue, pale paper and deep ink: the character as line art with converging spikes, then the class's mark growing until it fills the screen, then glowing beams on near-black. 2.05–2.9s: slashes in the world while enemies stay frozen. 2.9s: the finisher, where all damage lands. The color returns over the last 0.55s. Each class has its own mark and finisher: a falling sword, a jagged crack that splits the screen, a star that shrinks to a point and becomes one line, crossing cuts, a stampede of wolves, a paw as wide as the screen, claws torn through everything, a meteor that lands in a ring of fire, a wave that freezes and shatters, and cuts that all open at once when the blade clicks home. No second holds more than 3 full-screen flashes (tested).
  - **Two versions:** the 2D version above is unchanged and is the backup. The 3D version (cinematics/ultimates/solid/, data/ultimates/) follows the same beats and the same 13 impact frames, plus a slow motion before the finisher. The times below are scene time, which runs slower than real time only during the slow motion. The 3D version may never last more than twice as long as the 2D one (slow.most in data/ultimates/solid.js, tested), except Moonless Night.
  - **3D slow motion (2.72–2.91s, about 1.7s of real time, none in Moonless Night):** time drops to about 5% speed just before the finisher and snaps back to full speed during it. The damage, the boom and the camera shake land at the snap (cinematics/ultimates/Tempo.js, slow in each class's script).
    - **Each class:** the tip of Dawnbringer's giant sword sinks toward the ground through rings of light. Warbringer hangs in the dive, axe first, wrapped in fire. Astral Hunter's arrow drinks in the light around it while rings line up along its path. Lightning crawls down for Stormlord while thin cuts light up one by one. Wild Sovereign's wolves hang in mid-leap with every paw in the air. The bell's ring bends the air under Titan Warden's falling paw. Wildheart's bear turns to light and flows into the player. Cataclyst's meteor hangs above the ground while its cracks light up from bottom to top and dust lifts toward it. Ice climbs through Winterborn's wave from foot to crest.
    - **Picture:** its own camera move, stones hanging in the air, softer colors with a tint per class, a blurred background and thicker black bars. Stones, slabs and enemies that would block the camera turn see-through.
    - **Sound:** the world slows down with a falling tone, then the class's own tone, one heartbeat, and the touch of the weapon, followed by near silence until the boom.
  - **3D staging:** it opens on the exact picture of the fight, then the camera dives behind the player's own 3D model and weapon, on the real spot with the enemies who stand there. Dawnbringer: dawn light gathers in the sword and a giant sword of light comes down. Warbringer: a leap, then a crack that splits the ground. Astral Hunter: a full draw under the stars and one line of light. Stormlord: a turning storm, crossing cuts and a last bolt. Cataclyst: the book burns while a star grows in the sky, small burning rocks and lightning break the ground, and the meteor lands. Winterborn: jets of water break through the ground, a wave rises with the enemies on it, freezes and shatters. The camera then returns to the exact view of the fight.
  - **3D impact frames:** the 13 frames keep their timing but are drawn from the live 3D scene by their own ink shader (InkFrames.js, shaders/ink.js, frame styles in data/ultimates/solid.js, cameras and poses per class in the class's script). Characters are hard two-tone shapes with thick brush outlines and a clean gap around them, and the emblem on the player always glows. Behind them are halftone dots, dry-brush speed strokes, ink splatter, and energy dots that grow around the class's mark and the beams.
    - **Order:** pale portrait, pale from the other side, pale close-up, the same close-up turned dark, dark extreme close-up of the emblem, dark with the mark, two frames in the class's full color, two pale frames where the mark fills the screen, and three dark frames where the beams grow behind the silhouettes.
    - **Motion:** each frame hits with a zoom punch that settles within 0.07s, and its ink is redrawn 30 times a second, so nothing stands still. The Screen Shake setting scales the shaking.
    - **Flashes:** measured frame by frame, never more than 3 full flashes in any second. Reduced Flashes draws all 13 in one dark, calm palette.
  - **3D destruction:** after the impact frames the ground really breaks, in the shape of each class's finisher (ruin in data/ultimates/, Ruin.js, RuinShape.js, RubbleShape.js, shaders/ruin.js). Holes have depth and a glowing floor, the ground around them cracks into slabs that tilt or fly off, rocks burst out fast and then hang, and hot smoke cools and breaks apart.
    - **Strikes (2.05–2.72s):** Dawnbringer's falling swords each leave a crater. Warbringer cracks the ground, leaps off it and dives back wrapped in fire. Astral Hunter pulls stones and enemies toward the star. Stormlord's tornado lifts boulders while each cut opens a gash.
    - **Landing (2.91s, at the snap):** the picture breaks open: a cross of light with craters, a burning canyon with side cracks, a long trench with three bursts along it, two crossing trenches, a round crater with seven glowing cracks, or a long frozen lane. Hit enemies are thrown into the air and come back to where they stood.
    - **Scar:** the same shape stays on the real ground for 2.2s, glowing and then cooling (effects/RuinScar.js). It is only for looks, and it stops at rocks, furniture, water and the edge of the map. The 2D version leaves none.
    - **Limits:** none of this appears in the impact frames, and no flying rock can fill the picture when it passes the camera.
  - **3D light and air:** real shadows, light from the weapon on grass and enemies, bloom, dust, sparks, drifting haze and filmic colors (AgX).
  - **Labels:** damage numbers are spread out so they do not cover each other and never grow past 1.75× their usual size (numberMost), then move to their usual places as the fight returns.
  - **Which one plays:** the loading screen builds the 3D scene once the player has a final class and tries five quality levels (data/ultimates/solid.js) until frames are fast enough. After a class change in play, it is built bit by bit between frames. It also draws two impact frames and the HUD (with the buff the ultimate gives) once in advance, so nothing stutters on the first hit or when the damage lands. The 2D version plays when the player chose 2D (Cinematics, below), while the 3D is not ready, without WebGL 2, or when even the lowest level is too slow. If the 3D fails halfway, the 2D version carries on from the same moment.
- **Moonless Night in 3D:** 8s every time, with beats, impact frames, camera, light and sound of its own (data/ultimates/moonless.js and moonlessLook.js, MoonlessPlay.js, cinematics/ultimates/solid/moonless/). It is the only ultimate allowed past twice its 2D length. Damage, area and the 2D version are the same as for every ultimate. It tells one story without words: the Ronin takes the moon out of the sky, and gives it back.
  - **0–1.2s, the moon:** the fight freezes and the camera sinks to the ground behind the Ronin. A huge moon hangs over the enemies, mirrored in a thin sheet of water. The hand settles on the sword and the name appears.
  - **1.2–2.1s, it goes out:** a close view from the side. The thumb pushes the blade open at 1.42s, and a shadow crosses the moon until only a thin ring is left, then nothing. The last light is a line along the blade.
  - **2.1–3.1s, the cuts:** the Ronin vanishes. Eight cuts cross the dark, faster and faster. Each lights the enemies and the water for an instant and leaves a hairline of light. The camera follows in one unbroken shot and always arrives a moment late (ChaseCamera.js).
  - **3.1–5.0s, the silence:** the Ronin stands with their back to the enemies and slowly slides the blade home. The camera circles in on blade and hand. Only dust, breath and cloth still move.
  - **5.0–5.6s, the click:** nothing happens for 0.1s, then five impact frames in 0.38s, then every cut opens at once. All damage lands at 5.48s.
  - **5.6–8.0s, the moon returns:** the last cut runs on into the sky and splits the night. Moonlight pours through onto the broken floor while the camera rises from the water to the sky, then climbs above the whole wound until 7.42s and turns into the game's own view.
  - **The broken ground (ruin and rift in data/ultimates/moonless.js, shaders/moon/rift.js):** one rift, about 100 px wide and 825 px long, passes beside the Ronin, and six side cuts of 20 to 25 px cross the whole attack area. Slabs tilt and lift along them. The rift has layered rock walls with water running down, light flowing along its bed, and mist and motes rising from it (RiftAir.js). Its side is chosen so that as few survivors as possible stand over it, and rock always stays under those who do and under the Ronin. Halves of defeated enemies can fall in. It is only a picture: nobody is blocked by it. The shape is drawn into a map once, so the detail stays cheap.
  - **Solid enemies:** every enemy and boss becomes a rounded body made from the outline of its own picture (BodyShape.js), so new ones need no model. An enemy the hit defeats is cut in two: the halves slide apart, tip over and land in the water (CutBody.js, FallingHalf.js), and it does not play its death effect a second time. Survivors, Legends and bosses always stay whole: their cuts glow and close again.
  - **Water and light:** the scene is drawn a second time upside down for the mirror, and ripples run from feet, cuts and falling halves. Beams of moonlight cross the mist and are blocked by bodies. The blade has a temper line and a highlight that runs along it. Feet and stones have contact shadows. Motion blur is only used on the cuts and on the pull back after the hit.
  - **Shake:** none under the moon and none in the silence, one low pulse as the moon goes out, a short kick along each cut, and the strongest jolt at the hit, followed by a rumble and small bumps as halves land. It follows the Screen Shake setting.
  - **Quality:** eight levels (levels in data/ultimates/moonlessLook.js). Lens streaks and ground detail go first, then motion blur, the beams, and the mirror, which becomes a soft glow. Solid enemies stay at every level. The loading screen tries it with a crowd of 12 stand-ins.
  - **After it:** the broken ground stays on the map for about 6s at the same place and size as in the scene. It is a real top-down picture of the 3D ground (shaders/moon/print.js), taken once cold and once glowing as the last shot begins. The glow cools in about 2s and the mark turns fainter (calm in the script), always below fighters, drops and warnings and never over rocks or water. Dust drifts for up to 2s (effects/RuinScar.js, RuinDust.js). If the 3D fails before the picture is taken, a drawn mark takes its place.
  - **If the 3D fails,** the 2D version takes over at the matching moment of its own scene (flat in the script), and the hit still lands once.
- **Agony Divine (cinematics/agony/, data/reaper/agony.js):** a scene of its own, 8s or 3s, told in one shot. The fight stands still meanwhile.
  - **0–1.0s:** a pitch black void and one closed eye. Nothing else of him is ever shown here: no skin, no brow.
  - **1.0–2.6s:** it snaps open, gray, with the blade reflected in it. The blade goes in out of sight: the pupil shrinks to a dot, the veins swell and red burns through the iris.
  - **2.6–3.2s:** ink impact frames, then a dark hooded figure arched backward with the scythe through him and one eye burning.
  - **3.2–5.4s:** the camera shoots up and away through three layers of cloud, until the curve of the world shows. Clouds rushing toward the middle make the speed and the size.
  - **5.4–8.0s:** red spreads over the land like an iris. The world is his eye and he is its pupil. It blinks, and the fight is back.
  - **The 3s version** has the eye, the red, one fast flight and the blink, without impact frames and without the world as an eye.
  - **Quality and backup:** five quality levels. The 2D version (AgonyFlat.js) plays when Cinematics is on 2D or the 3D breaks, also in the middle of the scene. Reduced Flashes draws the impact frames in dark, calm tones.
- **Zen's ultimate scene:** real time, and it cannot be skipped or shortened; Escape pauses it, sound included (cinematics/worldEnd/, data/worldEnd/). There are two versions with the same rules, the same 14 impact frames and the same ending.
  - **Worldfall, in 3D (WebGL 2 without any library, worldEnd/solid/):** 22s until control returns. 0–2.5s: it opens on the exact picture of the fight, the HUD fades, the flat floor grows grass, and the camera sinks behind the player until Zen stands against a night sky. The player is a 3D model of their own class look, for all 26 looks. 2.5–6.5s: he tears the sky open, and two worlds, painted from the game's own Casual and Challenger maps, come through. 6.5–10s: the ground breaks and lifts the player toward them under a red sky. 10–14s: a rock sweeps past, and the player hangs on a last piece of meadow between the closing worlds. 14–15s: the colors drain, only a heartbeat is left, and the gold ring closes. 15–16s: the impact frames. 16–18.5s: from far away, the worlds touch without a sound. 18.5–21.5s: they burst, and the player falls burning through the sky, back into the room.
  - **Light and air (3D):** real shadows with one main light at a time, light shafts, bloom and filmic colors (AgX), mist, dust between the worlds, clouds, motion blur, and a curtain of molten rock where the worlds touch. Both worlds are planets with land, water, clouds and glowing cracks. The flames of the fall are drawn around the player's own model, orange after a full hit and in the class color after a parry.
  - **The crash (3D, 21.44–22s):** two ink frames, only after a full hit, then the player hits the ground on their back (data/worldEnd/landShot.js, solid/shots/LandShot.js).
    - **Ground:** the picture holds still for 0.07s, then the floor breaks into slabs that heave up over a glowing pit. Stones fly past the camera, a ring of dust runs outward and splits around Zen, and seven small meteors hit around them.
    - **Player:** thrown up, rolls over and lands on their feet just before control returns. After a parry they land crouched, with half the force.
    - **After it:** dust, embers and smoke drift on below the fighters for up to 3s, and shorter on slow devices (solid/Aftermath.js).
  - **Quality (3D):** five levels in data/worldEnd/solid.js, from 1.5× size with everything to two thirds of the size without soft air, shafts and streaks. The loading screen times seven moments, the crash included, and steps down until each is fast enough. The canvas grows to match during the scene, then goes back.
  - **Only One World, in 2D:** 12.9s. 0–2.1s: a close-up of two burning eyes, then the view pulls back to a Zen as large as the sky, holding the boss room like a card with the fight frozen on it, the player where they stood. 3.1–4.5s: he tears the card in two. 4.5–6.5s: the halves turn over and become the two worlds. 6.5–9s: he pushes them together; they crack, spill their water and break into plates around the player. 9–9.7s: the heartbeat and the gold ring. 9.7–10.7s: the impact frames. 10.7–12.4s: white light, then a long fall back into the room.
  - **Impact frames:** violet and pale ink, with deep violet ones in between so that no second holds more than 3 flashes. Both versions were measured frame by frame against that limit, landing shake included. After a parry they show the player holding the worlds apart, in the class's color.
  - **Landing:** the damage lands with a short, hard shake, and control returns 0.5s later while rubble rains down. The new floor has pieces of both worlds in it, and its glowing cracks cool to dark lines.
  - **Which one plays:** the loading screen builds the 3D one and practices it, the warning included, so nothing stutters the first time. The 2D one takes over when the browser has no fast WebGL 2, when a frame takes more than 22 ms even at two thirds of the size, or when the graphics card is lost. If that happens during the scene, the cast is called off without damage and he casts the 2D one a few seconds later.
  - The pictures are painted on the loading screen before the fight and the sound is mixed in the background, which takes a few seconds. He can fight before the sound is ready, but he cannot be beaten before he has used his ultimate (§9.3).
- **Morning (§9.4):** 40s on real time, drawn with Worldfall's 3D engine and hero model. It is prepared on the boss room's loading screen, only when it can play, and given back to the graphics card afterward. There are no flashes.
  - **Light:** one main light at a time, the moon and then the sun, with real shadows that are sharp where they touch and soften with distance. The portal and Snow cast light and shadows too, the campfire lights the guests, and light shafts show in the air. Low sun shines through the snowfield with blue shadows, small sparkles and pressed-in footprints.
  - **Air and lens:** haze that thickens in the valley, drifting mist and blown snow, breath, chimney and campfire smoke, a soft focus on the player, and filmic colors (AgX).
  - **Motion:** the player leans into the walk, breathes when still, and the cape trails behind. Every step lands on its footprint with its sound and a puff of snow, turns settle instead of stopping dead, Zen bows as a solid 3D shape, Snow glows with each note of her laugh, and the camera drifts slightly.
  - **Sharpness:** the game's canvas grows up to 2x during the ending to match the screen, then goes back.
  - **Quality:** six levels in data/morning/solid.js, from 2x size with every effect to two thirds of the size with simpler shadows and no air or focus effects. The loading screen draws five moments of the scene and steps down until each frame is fast enough; if the last level is still slower than 22ms, the 2D version plays.
- **Skill cast (E):** 0.42s of build-up while the fight holds still, then a 0.3s release over live play (cinematics/casts/). The world dims, the camera pushes in to 1.16x, and a slanted banner in the skill's color slides across the top with a close-up of the class and the skill's name, leaving before the fight resumes. Aegis: six shield plates fly in and lock around the player. Earthsplitter: the player leaps while the ground cracks and embers are pulled in, then slams. Starfall: a star circle opens, sparks gather into the bow, and a beam shoots up. Gale Step: wind ribbons tighten, then streak along the blink. Rush: eyes open in a ring around the player and close in, then trails shoot ahead. Trade Places: two rings turn around the player and the bear while ribbons cross between them, then claws tear the old spot. Wildfire: flames curl up around the player while pages circle and burn, then a wave of fire opens to both sides. Undertow: arms of water spiral around the player and pull drops inward. Flicker plays a mini ultimate instead (below). The last 0.07s is a single dark impact frame with spikes of light, drawn dark so it also suits Reduced Flashes.
- **Flicker, a mini ultimate (cinematics/flicker/, numbers in data/katana/flicker.js):** the game clock stops for 1.7s. It stays a little below the ultimates: one camera move and one cut, no impact frames and no breaking ground.

  | Time | Part |
  | --- | --- |
  | 0–0.4s | **Cast:** night falls, a thin moon closes behind him, threads and motes are drawn in, the cloth goes still and the thumb clicks the guard. The skill banner shows |
  | 0.4–0.95s | **Slow motion:** he draws at about 7% speed. The camera pushes in to 2.5x, light runs along the blade to a star at its tip, and dust and enemies creep |
  | 0.95–1.4s | **Cut:** full speed again. Ink floods the world, he is gone, and five moonlit copies cross the lane with one brush stroke each. A last long stroke runs the whole lane, then the ink drains away |
  | 1.4–1.7s | **Silence:** he stands behind them, the blade slides home, and at 1.52s every cut opens at once with the damage |

  - **3D:** with Cinematics on 3D, it starts from the game's own view and the camera swoops down to behind his shoulder. The enemies stand where they really stand. In the ink the page is redrawn on every second frame, like drawn animation, and in the silence the camera is back in the normal view before the cuts open (cinematics/flicker/FlickerPlay.js and FlickerView.js, numbers in data/katana/flickerSolid.js). It shares the 3D engine of the ultimates. The 2D version plays when Cinematics is on 2D, 3D is missing or not ready, or something fails. `solid: false` in FLICKER_SCENE makes it 2D for everyone.
  - **Used again within 5s:** a 0.8s version with 0.2s of slow motion and three copies, always in 2D and without the banner.
  - **Reduced Flashes:** the ink page is dark violet instead of pale.
  - **Second cut:** when he slips through a red or gold hit, a band of night opens back along his path with a sound of its own, and "Perfect dodge!" stands on the side away from the enemies. A Moon Draw that gives a use back sends out a small ring and three rising bells.
  - **Rehearsal:** both versions are drawn once out of sight while the game loads or in quiet moments (cinematics/SceneRehearsals.js), so the first use does not stutter.
- **Ultimate icon:** above the E icon, 76 px. It fills from the bottom as it charges and shimmers when full.
- **Penta Crystal look:** a faceted pink pentagon with a soft glow on the ground.
- **Boss defeat:** every win over Zen except the true ending (§9.4) plays a 7.4s cinematic on real time that mirrors the intro (bossOutro in data/config.js). The win is recorded and saved on the final blow, so closing the game during the scene keeps it. The game clock is paused and input is off. 0–0.6s: a white flash at 35% opacity for 0.3s, a 6 px shake, the HUD fades out and the 80 px bars slide in. 0.6–2.0s: the camera pushes in on Zen to 1.5x, the room dims, and nine seeded violet cracks spread across him. 2.0–2.6s: he breaks into 18 dark shards that hang in the air, with an 8 px shake and a violet ring. The scene holds still for 0.1s on the break. 2.15s: lightning strikes the same spot, and at 2.35s the rift rips open behind the shards. 2.6–3.7s: they spiral back into it while bolts jump from its edges. 3.5–3.9s: it snaps shut with a last strike. 3.9–4.5s: the empty room, with fading embers and a slow zoom out to 1.3x. 4.5–6.25s: a cut to the sealed circle, which opens into a portal in pale sea green, the light of the outside world; the player walks onto it, sinks into its center while shrinking, and it closes behind them. The screen fades to black from 6.1s, and at 6.4s Only One Walks Out (44 px, white) appears and the victory tune starts. At 7.4s the Victory screen fades in from black over 0.4s. On Casual and Challenger the scene ends when the screen is black, without those words, and the trip begins. Enter skips from 0.5s until the fade to black starts, leading to the same Victory screen or trip. If the player dies in the same instant as Zen, the defeat screen shows instead.
- **Trip to the next world (cinematics/crossing/, data/crossing.js):** an 8s scene on real time that cannot be skipped. The old world shrinks into a round window above while the player falls through a violet space, past five rings of light that change from the old world's color to the new one's. From 3.9s a window into the new world opens below and grows until it fills the screen, and at 5.55s the player lands with a flash, a ring and dust. Then the place name appears with "World 2 of 3 · Challenger" and three small worlds in a row, where a light moves on to the new one. Amberfall has a low sun, maples, waterfalls and drifting leaves; Moonreach has a large moon, snowy peaks, pines and snow (render/WorldVista.js). All drawn with canvas shapes from a seed. Camera shake and flash follow the comfort settings. The map then fades in over 0.6s.
- **Telegraphs:** red and gold attacks show a ring in the attack's color that shrinks onto the enemy (or the projectile) over 0.5s and closes at the hit frame, with an outline of the attack area for lunges and slashes. Blue attacks show a closing hexagon with marks instead (§6.1). The rings, the area outlines, and the red and gold body outlines have a 3 px dark outline (#2b1d2b) so they stay visible on the grass.
- **Parry and evade success:** hit-stop, camera zoom from 1.00 to 1.08 over 0.1s then back over 0.2s, a shockwave ring growing from 20 px to 140 px over 0.25s, 12 shape-based sparks lasting 0.3s each, a white screen flash for 0.1s at 40% opacity, and camera shake for 0.15s at 6 px.
- **Dodge effects:** a normal dodge shows plain afterimages that fade over 0.4s. A perfect dodge shows a high-contrast, rim-lit afterimage trail in the attack's color (0.45s), a burst of 14 particles at the dash origin, and a small camera zoom to 1.04 with no shake.
- **Feedback text: short rising text above the player: Parry!, Perfect parry! (the Ronin only, §6.2), Evade!, Perfect dodge!, Whiff.** It is drawn in front of tree tops, characters and effects, so nothing covers it
- **Damage numbers:** every hit dealt by the player or an enemy shows its final damage as a whole number, rounded up and with commas (minimum 1), in world space above the target, below the HUD, spawned from the single damage function. Bold sans-serif with a 2 px dark outline. Styles: player hit on an enemy white 18 px; parry counter cyan 22 px; enemy normal hit on the player orange 18 px; enemy red hit red 22 px; enemy gold hit gold 28 px. Size is the base size x (1 + min(damage / target max HP, 0.5)), and a killing blow is another 1.25x. Each number lives 0.8s on real time, so it keeps animating during hit-stop: it spawns at the target's radius plus 10 px with up to 12 px random horizontal offset, pops from 0 to 1.4x over 0.08s and settles to 1.0x over 0.08s (gold instead pops from 1.5x to 1.0x over 0.15s), rises 50 px with ease-out while drifting up to 20 px sideways, and stays fully opaque until 0.5s before fading out by 0.8s. A number spawned within 0.15s of another on the same target sits 16 px higher, up to 4 levels. At most 40 are active (oldest removed first), and hits off screen show no number.
- **Player death (2.6s):** the player's soul is called away to another world, in the class color. A 0.12s hit-stop, a soft white flash (45%, 0.18s) and a 7 px camera shake that fades over 0.25s; projectiles in flight fade out over 0.25s and the world darkens by 55%. 0–0.6s: glowing white cracks spread across the trembling body while a summoning circle with runes (92 px radius) draws itself underneath. 0.6s: body and weapon break into shards that turn to light and rise, from the top down. 0.75s: the soul, a white flame with a colored glow, appears and pulses like a heartbeat as it lifts. 1.5–1.8s: a beam of light opens above it; at 1.8s the soul shoots up through it in 0.45s, the circle fades and a few sparks drift down. The pattern is seeded, so it looks the same every run. Sounds: playerDeath, soulBreak and soulAscend. All on real time; settings in deathEffects.player, drawing in effects/PlayerSoulDeath.js.

### 12.1 Audio

Combat and cutscene sounds layer short real recordings over a synthesized recipe (see Recorded layers below); the interface, rewards and ambience are synthesized with the Web Audio API. A few sounds are a single recorded clip in assets/audio, sorted by category: attacks/ (swipe and swipe1 for the melee normal attack, played in turn, and charge for the heavy charge), defense/ (parry, evade, and perfect dodge), movement/ (dash), and progress/ (cha-ching for level up). summoner/ holds real wolf howls and a real bell, and ronin/ a real blade being drawn, swung, struck and sheathed. The clips in worldEnd/ are mixed into Zen's ultimate, and those in moonless/ into Moonless Night. A recorded clip replaces the synthesized sound of the same name; if a file fails to load, the synthesized sound plays instead where one exists.

Every synthesized sound is a recipe in data/sounds.js, built from six layer types: tones, filtered noise, FM bells, electric crackle, a synthesized choir and runs of notes. Tones and noise can also buzz (30–80 Hz on/off), which makes them sound electric. Noise can flicker at random (fire, rumble), a recipe can be driven into soft distortion for weight, slow layers can swell so they are heard from the start, and runs can scatter small debris across left and right. Mixing settings live in the audio block of data/config.js. The single recorded clips play as they are, at an unchanged level.

**Recorded layers:** 202 combat and cutscene sounds, and three loops, mix up to four short recordings with their recipe. The 102 clips are in assets/audio/combat/ (all CC0, sources in CREDITS.md) and listed in data/clips.js; the rockfall, thunder, ice and wind recordings of the two endings are reused. Each sound's mix is in data/recordings.js, data/bossRecordings.js or data/zenRecordings.js: how loud the recipe stays, how loud the clips are, and each clip's speed, start, fade and length. A clip with several takes never plays the same take twice in a row (systems/ClipBank.js). Clips follow the same position, pitch by enemy tier, variation, reverb and voice limit as the recipe, and each mix is leveled to within about 3 dB of the purely synthesized version. If a clip does not load, the full synthesized sound plays instead. Red, gold and blue cues keep their synthesized tone in front, so warnings stay easy to recognize. tools/sounds/index.html plays every sound in its old and new version.

- **Palette:** the player, menus and rewards use bright harp, bell, wood and paper sounds, mostly in D major pentatonic (D, E, F#, A, B). Enemies, Zen and the portal use low, detuned, darker tones around Eb, Ab and Bb. Hits, attacks and scenes are built from materials (steel, stone, wood, bowstring, water, glass, choir and electric crackle), never from drum-like layers (a low tone that drops in pitch with an instant start). Only the heartbeat keeps one, and a test enforces this. A short shared reverb ties both sides together.
- **Interface:** each action has its own sound: hover (a very quiet tick, once each time the pointer enters something clickable), press, confirm, back, open (rising harp), close (falling harp), toggle, value tick, warning before something risky, success (rising bells) and failure (two low knocks). Clicking a disabled button plays failure. Starting or loading a run, reviving, deleting a save, and opening, turning and closing the Journal have their own sounds.
- **Confirmed results only:** success and reward sounds play after the action worked: a material sounds when it enters the bag, saving sounds successful only if the save was written, and materials only when they were added.
- **Telegraphs:** a low warning tone for red, a bright chime for gold, a rising swell for blue. They never drop below 75% loudness with distance and ignore the voice limit.
- **Player:** charging a heavy attack uses the recorded clip; at full charge a bell rings once, then a soft hum holds until release or cancel. Heavy releases have their own slash and shot, stronger with more charge. Each enemy a heavy arrow pierces rings one note higher. Raising a guard, a whiff, a near miss, a skill on cooldown, a skill becoming ready again, and a heal finishing or being broken all have sounds. Below 30% HP a heartbeat plays, faster as HP drops.
- **Class upgrades:** each passive and class skill has its own sound (holy choir and glass for Aegis, cracking stone for Earthsplitter, whistling arrows for Starfall, wind for Gale Step), and so do upgrading, learning a minor upgrade, and gaining a Hexa or Penta Crystal. A Penta Crystal also chimes when it drops. Ultimates have sounds for being ready, the freeze, the close-up, the impact frames and the slashes, and one finisher per class. The 3D versions have 48 sounds of their own (data/ultimateSounds.js), timed to the key moments of each scene and layered with recordings the game already had (data/ultimateRecordings.js). Every impact frame that hits has one: a heavy opening, brush strokes, an inhale when the picture turns dark, a glint on the emblem, a surge through the color frames, a tearing blast for the beams, and the class's own sound on two of them (data/ultimates/inkCues.js). The destruction has ten: a short pull of air before the landing, breaking ground and falling stones, plus the cross of light, the fiery dive, the opening canyon, the pull of the star, its three bursts, the scouring wind and the two tearing cuts. The slow motion has eleven: the falling tone, a tone and a touch for each class, the rings of Astral Hunter and the thin cuts of Stormlord.
- **Summoner:** its material is the bell, and each beast has its own voice. 18 sounds in play (data/summonSounds.js): a clear chime for a bolt, one full ring and a howl for the call, rushing fur and a landing, short snaps for bites, a yip for each hound that rises in pitch as the pack grows, growl and earth for the bear, and the rush, the swap, the claw waves and the three 2D finishers. The 3D scenes have 30 more (data/beastSceneSounds.js), layered with recorded wolves and bells (data/summonRecordings.js, data/beastSceneRecordings.js). Bites are quiet and limited, so six beasts never drown out an attack warning.
- **Mage:** paper and glass, with the elements on top. 31 sounds in play (data/mage/sounds.js, recordings in data/mage/recordings.js): a page and a glass tone for a bolt, one note higher for each mark, flames that catch, crackling jumps, drops, closing ice, and breaking ice with a deep thump of air. Burn ticks are quiet and limited, so they never cover a warning. The two 3D scenes have 22 more (data/mage/sceneSounds.js, data/mage/sceneRecordings.js), with recorded fire, falling rock, ice and a deep sea rumble.
- **Ronin:** thin steel and silence. 54 sounds and a charging hum (data/katana/sounds.js), layered with 28 clips of a real blade (assets/audio/ronin/, data/katana/recordings.js).
  - **Cuts and hits:** several takes for every cut, and a clean slice that sounds different on bodies, armor, stone, wood and ice (material in data/enemies.js).
  - **Moon:** soft glass, one note higher for each phase. Charging is a click of the thumb per phase while the surroundings get quieter.
  - **Full moon:** a real blade rings in front of the chime, and every cut made while it is full carries a quiet bell.
  - **Moon Draw:** steel leaves the sheath, nothing for a moment, then the cut opens with bass that grows with the phase.
  - **Parry:** the Swordsman's parry first, then the slice.
  - **Perfect parry:** the same hit, the world is muffled, one pure ring, then the cut.
  - **Zanshin and Falling Petal:** a soft click of the thumb on the guard, higher for gold and lower for red and blue; a breath of silk and leaves for the petal.
  - **Unbroken:** each thread is one note higher, and every one that is cut snaps.
  - **At rest:** the blade slides home and clicks, the class's signature.
  - **Moonless Night in 3D:** one score of 9.8s (data/ultimates/moonlessScore.js and moonlessVoices.js), mixed in the background while the game loads (cinematics/ultimates/ScoreShelf.js) by the same mixer as Zen's. The game's other sounds are lowered while it plays, and the scene follows its clock.
    - **Moon:** night wind, cloth and one low temple bell far away. The guard opens, and the wind and a high tone die with the moon.
    - **Cuts:** real swings and slices, each from its own side, over one bass that climbs with every cut.
    - **Silence:** one long sheathing in two slides, and one heartbeat.
    - **Click:** the real click alone, then a tenth of a second with no sound at all. Steel rises under the impact frames, and blades, ice and rock break at once with one deep boom, a close thunder strike and a roll that lasts through the splitting sky.
    - **Lightning:** each cut has its own short crack of real lightning, a little stronger every time, and a branch of pale moonlight along it (MoonBranches.js). Both stop dead when the silence begins. More branches run along the rift at the hit. Reduce Flashes dims them.
    - **Moon returns:** ice cracks across the sky, stones fall, then water, wind, a warm low chord and the bell again. It rings out for 1.8s in the game.
    - **Falling halves** splash when and where they land, on a channel of their own that is not lowered, so nothing splashes when nobody falls.
    - **Recordings:** assets/audio/moonless/ (sources in CREDITS.md), with clips the game already had. Until the score is ready, separate sounds play at the same moments.
- **Reaper:** rusty iron over stone, wet cloth and a voice. 51 sounds and a charging hum (data/reaper/sounds.js). A growing combo streak sounds a little deeper and louder with each step, the tenth has a sound of its own, and losing it is a cracking snap. All are layered with free recordings (assets/audio/reaper/ with its CREDITS.md, data/reaper/recordings.js).
  - **Voice:** he laughs only in Agony Divine, and his angry lines come with a growl.
  - **Combos:** each step rings one note higher, quieter for clicks than for E. A finished combo closes with a scrape and a bell that get heavier up to the fourth in a row, a dropped one with a dull iron clank.
  - **Blood:** a heavy drop into water at each mark, with a low tone below the full one.
- **Assassin:** a heavy iron chain and dry, close thunder. 66 sounds and two held ones (data/dagger/sounds.js), layered with free recordings (assets/audio/dagger/ with its CREDITS.md, data/dagger/recordings.js). Electricity is heard only when a bolt is seen, and thunder is a crack with a long tail, never a beat. Last Link is silent before it hits (at least 0.18s in 2D, 0.4s in 3D), and that hit is the loudest sound of the class.
  - **Last Link in 3D** has one score of 6.55s (data/dagger/lastLinkScore.js), mixed while the game loads like Moonless Night's, in two versions (the second bolt has its own thunder): each chain that falls is one heavy slam with a rattle behind it, cloth and wind rise with the shadows, one slam when all chains pull tight, a blade and a spark for every shadow, higher and louder each time, over a rising crackle, silence, the hit as one dry close crack that dies away, and a chain pulled tight right before the glass. The game's other sounds are lowered while it plays. Nowhere to Run uses its normal sounds.
  - **Links:** each one that fills is a short note, higher than the last, and the third is one clear strike.
  - **Heavy levels:** each one is a chain that locks with a louder crackle, the third a crack of thunder, a little louder than the Reaper's three.
  - **Slip:** the world drops away, cloth tears through smoke, a chain rattles closer and slams shut, a crackle runs along it, silence, and one crack of thunder when it pulls tight.
  - **Shackle:** the throw rattles, the lock slams, the chain creaks with the enemy's steps, higher the less time is left, and in the last second it sings like a tight wire.
  - **The double** sounds like the player behind a wall.
  - **Inside the domain** all other sounds of the world are far away and dull (stepBack in systems/AudioSystem.js), and a chain at the edge answers every cut. Each finished combo has its own sound, higher with each one, over a deep swell that gets louder and lower. A dash is a crack of real thunder over a deep fall, louder and lower with each finished combo; Thousand Cuts and Execution end in the heaviest thunder, below Last Link. E is three real recordings in a row: the throw, the rattle and the hard clank when the chain pulls tight.
  - **Drink:** while charging, one, two, then three heartbeats, each deeper, and a ringing blade at the third level. Vanishing and landing sound heavier with each level. One thin scrape per cut, each a little higher than the last.
  - **Agony Divine:** one score for each length (data/reaper/agonyScore.js): heartbeat, breath, a scream that breaks into laughter, the wind of the flight and near silence at the top.
- **Enemies:** noticing the player, each windup (lunge, slash, projectile), feints, sidesteps, strikes (normal, red and gold versions), shots breaking on walls, and deaths. Pitch follows the tier: commons are high, Legends low, Zen lowest. A dying Legend's charge-up and explosion have their own sounds.
- **Dungeon bosses:** recipes, loops and the sound of every move are in data/bossSounds.js. Each attack has three stages: a windup that grows until the hit, a release, and an extra hit sound in the boss's element when it lands. A release layers a sharp start, a body, low weight and a tail of debris. Signatures are the loudest, then red and gold releases, then normal ones, then windups. Boss sounds never drop below 70% loudness with distance. Each boss also has its own presence loop, roar (entrance and second phase), wall-hit sound and death.
  - Matt: creaking and splintering wood, stones and leaves. Roots groan underground before they erupt; bark knocks when it blocks and splinters when it breaks.
  - Qyrie: glassy bells, airy cuts and a cold choir, with a delayed second ring on the echo slash. Vanishing falls in pitch and reappearing rises.
  - Terence: cracking ice, glass shards and frozen wind. The room freeze builds for its whole length, then shatters.
  - Frank: flickering flames, embers and sand. Digging and the sun beams sound for as long as they last, and two bells ring when the beams change direction.
- **Zen's skills (Apex):** 22 recipes in data/zenSounds.js, a windup and a release for each skill. Grasp creaks like knuckles under a cold choir, Rift Chain rattles and snaps like glass, and the golden orb rings higher with every return. Swap is two sweeps crossing each other, Old Friends plays one note per friend, and Collapse rises for its whole charge, goes silent, then bursts.
- **Zen's second half (Apex):** Stillness swallows the wind and leaves one bell; the counter breaks it like glass. When the room breaks open, one long blade is heard, then ice cracking across the whole picture, then a deep fall into open wind. In All Four a choir calls four light notes, they rise again as the lights join him, and the last blow carries all four.
- **Morning (§9.4):** wind until the door closes, then near silence. Recorded footsteps in snow, a campfire and morning birds, with a soft synthesized bass as the sun rises. The song's first four notes play during the look back, and the fifth returns with the sun.
- **Trip to the next world:** eight sounds (CROSSING_SOUNDS in data/crossing.js), layered with free recordings the game already had (data/crossingRecordings.js): the pull away, the fall, one note per ring, a landing and a short theme for each world, and a bell when the light reaches the new world.
- **Zen's ultimate:** its own soundtrack, 24.5s in 3D and 15s in 2D, with a separate ending for a parry (cinematics/worldEnd/sound/, data/worldEnd/). Synthesized bass, choirs and tearing are layered with free recordings of icebergs, a rockfall and thunder (assets/audio/worldEnd/, sources in CREDITS.md). It builds until the worlds close in, falls silent for the heartbeat, then ends in one deep boom; in 3D the worlds touch in near silence first. The other sounds fade out while it plays, and the scene follows its clock. Two short sounds announce it: one when the two small worlds touch, one for the warning.
  - **The 3D one (data/worldEnd/solidScore.js, solidVoices.js)** also uses recordings of a rocket launch, a steam vent, a forest fire and a singing lake. Lightning cracks with every strike in the picture, and a reversed swell stops just before the boom.
  - **The end of the world (data/worldEnd/endOfWorld.js):** one long recording of 16.6s runs under both versions. It starts with the warning, goes on into the scene without a gap and ends at the exact moment Space starts to count. The start that does not fit is left out: 0.6s of near silence in 3D, 5.6s in 2D. Pausing stops it, and it picks up at the right place.
  - **The fall:** the boom drops away at once, then fire and wind grow louder until a breath of silence, and the player hits the ground. Stones rain down, and each small meteor has its own hit.
  - **After a full hit** the ears ring and the world stays muffled for about 2s. A parry ends in soft bells instead.
- **Snow and items:** data/companionSounds.js and data/itemSounds.js. Snow has six small voices, all bright and high; her laugh is the melody Zen answers. The clover, the meat (thrown, sniffed, chewed, pulled under) and the turning key each have their own sounds, some layered with recordings (data/recordings.js, ITEMS).
- **True ending:** data/endingSounds.js, layered over free recordings of wind and footsteps in snow (assets/audio/ending/, sources in CREDITS.md). The wind stops after “Go.”
- **The song (data/song.js, systems/Song.js, systems/MusicSystem.js):** Snow's laugh has five notes, C, A, B♭, G and F, one for each friend and the last for Zen. Played slowly on a synthesized piano, music box and strings, they are the game's only music.
  - It plays near someone with a story chapter, at the campfires, in story talks, memories and the ending, and never in fights.
  - A friend's note joins once the player has met them. The fifth note is missing until Zen laughs. After that the song is complete.
- **Chapters:** each chapter card plays one more note of the friends’ song. The fifth repeats the four notes over a longer chord, because Zen’s note belongs to the true ending. A Totem has five sounds of its own: a dark hush over one heartbeat, a rising swirl with bells while it spins up, three dry cracks, a burst of stone and glass over a low tone, and a choir that swells as the light returns. Not Done Yet, Second Dawn and Last One Standing have three each, all after the same single heartbeat: blood rushing in, a laugh and the cut; a quiet night, a rising choir and the dawn with birds; wind, the banner landing and its cloth snapping open.
- **Story scenes:** data/storySounds.js, layered over the wind, snow, ice and rockfall recordings the endings already use.
- **Living map:** wind with occasional birds (only while no enemy is fighting) and leaf gusts in the meadow; a low drone and distant chimes in the boss room. Water laps near ponds, the boss entrance hums and whispers within 640 px, and Legends and Zen give off a low pulse when near. Footsteps differ on grass, in the arena and in water, plants sometimes rustle, and pinwheels tinkle when passed. Water sounds are described under "Water look and feel" in section 12.
- **Biomes and weather:** snow crunches and sand hisses underfoot. The snowfield has a thin whistling wind and rare ice chimes, the desert a low wind and sand gusts. Rain and blowing sand are loops that follow the weather's strength where the player stands.
- **Loot:** drops pop out and land; Shard, Crystal and Core pickups sound richer by rarity, and quick pickups in a row climb in pitch.
- **Position:** world sounds pan left and right and fade with distance from the player, silent beyond 1,000 px.
- **Mixing:** three buses (game, interface, ambience) and a small one for sounds inside a lowered scene (stage) feed the master volume, then a soft limiter that only acts on loud peaks. At most 4 copies of one sound and 26 synthesized sounds play at once; cues and other important sounds always play. Ambience drops to 35% while paused, and audio sleeps while the tab is hidden.
- **Settings:** one page for the main menu and the pause menu (ui/settings/SettingsPanel.js), with the tabs Sound, Graphics and Game. The rows of each tab are in data/settingsMenu.js, and what each row changes is in ui/settings/SettingsDesk.js. On or off is a switch, one of several is a row of choices, and an amount is a slider. A new setting gets a row here, never a button in the pause menu. Every change is saved at once, apart from game saves.
- **Switch buttons:** on or off buttons outside Settings show the same switch (ui/SwitchButton.js): Simple Mode in the tutorial, and Auto dummy and Timing in lessons.
- **Graphics quality:** Auto (the default), High, Medium or Low. Auto measures the game, picks what this device can run and remembers it for next time; the row shows its pick. High, Medium and Low stay as chosen. What each level leaves out is in §16, Speed.
- **Frame rate (FPS):** Auto (the default), 30, 60, 120 or Unlimited. It only changes how often the picture is drawn; the game itself always runs 60 updates per second, so speed, damage and timing are the same at every choice (tests/frameRate.test.mjs). Numbers are in data/frameRate.js.
  - **30, 60 and 120** are upper limits. A screen that cannot show 120 gets its own highest rate.
  - **Unlimited** draws as often as the screen refreshes. A browser never draws more often than that.
  - **Auto** starts at 60. On a computer with a screen of 90 Hz or more it goes up to 120 after 12 smooth seconds of play with plenty of time left over, and back to 60 for the rest of the session if that does not hold. It picks the highest rate up to 120 that the screen can show evenly: 90 on a 180 Hz screen, 72 on 144 Hz, 120 on 120 or 240 Hz. On phones it never goes above 60, to save battery and heat. If a device stays below 45 even after the graphics quality could not help, Auto picks a steady 30 and tries 60 again once, after 2 smooth minutes. The choice is remembered for next time.
  - **Above 60**, the camera, the player, enemies, projectiles, beasts and Snow are drawn between their last two positions, so movement gets smoother. Poses, effects, menus and scenes still change 60 times per second.
- **Show FPS:** in the Game tab, off by default. Shows the frame rate, the average, the slowest 1%, the time per frame, long frames and memory (only Chrome and Edge report memory).
- **Volume:** a master volume (5 steps) and mute, in Settings (slide the bar, press the speaker, or press M, −, = there or in the pause menu). Every sound and loop follows it. Music has its own row under it, 70% at first. Audio starts on the first click or key press.
- **Comfort:** two rows in Settings. Screen shake sets the strength of camera shake and recoil: 100%, 75%, 50%, 25% or Off. Softer flashes dims screen flashes to 20% of their strength, stops a dying Legend from blinking, keeps lightning steady, and draws every ultimate impact frame on the dark background so nothing alternates. Red and gold attack warnings never change. Settings: CONFIG.comfort, applied through systems/Comfort.js.
- **Fullscreen:** a switch in Settings. On a phone it is on by default: the first tap opens it, because browsers only allow it after a touch, and turning it off is remembered. Esc still pauses while in fullscreen where the browser allows it (Chrome and Edge; holding Esc leaves). In other browsers Esc leaves fullscreen, and the game pauses. Browsers without fullscreen do not show the switch. Built in systems/Fullscreen.js.
- **Cinematics (Big scenes in Simple Mode):** a switch in Settings that picks 3D (the default) or 2D for the scenes that have both: the class ultimates, Zen's ultimate and Morning. Damage and rules never depend on it, though Zen's 3D ultimate lasts longer than his 2D one.
  - Kiyo's ending follows the switch too. Its 3D is built in the background, one step per frame, from the moment its shadow circles the player; if it is not ready in time or the device is too slow for it, the 2D version plays and the other 3D scenes stay as they are.
  - **When it changes:** after leaving the pause menu, a short loading screen builds what the new choice needs. A scene that is already playing finishes first.
  - **Devices that can't run 3D:** the 2D versions play by themselves. A notice says so once, the first time it matters, and the button always shows the reason: no 3D on this device, too slow, or it stopped working. Switching to 2D and back tries 3D again.
  - The choice and the device's state live in systems/SceneMode.js, the texts in data/sceneText.js. It is saved with the other settings.

- **Kiyo (data/kiyo/sounds.js, data/kiyo/recordings.js):** water under everything. A low hum near the lake after the first sight, moving water that grows with its speed, and a water sound for the first sign and the hit of every attack. Over the water lies the snake itself: real recordings of hisses, a snarl, lunges and long breaths, slowed down, for its signs, bites, pain, anger, tongue and idle breathing (entities/kiyo/KiyoVoice.js). The storm, falling trees, the whirlpool, being under water and the ending have their own sounds. On land its body scrapes and thuds instead of splashing, waiting at the shore and bursting out have a sign and a hit of their own, and it leaves with one long breath and sinking water. Clips and their sources are in assets/audio/kiyo/CREDITS.md.
- **Moonglass (data/arenaSounds.js, data/arenaRecordings.js):** glass and still water. A low hum near the pool, a glass note under each step on the mirror, single tones for the first sight, a deep gulp when sinking, rising water when waking, and a quiet slow bed inside the fight. Winning rises, falling sinks, both without drums. A stun starts with a glass crack (a real recording), its last 2s have a rising tone, and it ends with a soft wave of water. Master Pash (data/pash/sounds.js, data/pash/recordings.js) is air and cloth: a first sign and a release of its own for every attack, and a wind bed during Fist Storm. His breath, laugh and cough are real recordings of an old voice (assets/audio/pash/CREDITS.md), and the falling robe, the bow, the breaking floor of Rising Fist and his sinking have their own sounds. One Finger goes fully silent until the tap, then has the loudest hit of the fight and three skips that rise in tone and fade. Through the Mirror has its own sound for the lift, the falling fist, the breaking mirror, the quiet below, the punch back up, the burst and the landing. Yori (data/yori/sounds.js, data/yori/recordings.js) is iron, air and cloth: a blade flies out with a short cut, its thread hums higher until it comes home, a caught blade sounds dull and soft, and every broken one rings higher than the last. He never speaks; only his breath is heard, clearer once half of his mask has fallen. The Old Star has a low, dry wind, steps on iron, single gusts of sand and now and then the iron groaning; his ultimate starts with one low tone, every blade that locks rings higher, the star hums deeper and wider while it grows with edges passing from left to right at uneven times, then silence and the crack of the mask before the throw; the sand wind of his second phase rises with one long gust. The Stone Palm has its own high wind with single gusts, and grinding stone when the hand closes. New stars ring three glass notes, each higher than the last, and a missed one two quiet falling notes.

#### Big-moment sound

The standard for ultimates, boss skills and cutscenes, set by Zen's ultimate:

1. **Layers:** deep synthesized bass for weight, a real recording for texture, and a choir or tone for emotion.
2. **Shape:** build up, go silent just before the hit, one deep boom, then a long fade.
3. **Reuse:** slow down, speed up, reverse or chop the clips to get new sounds from the same file.
4. **Timing:** long scenes follow the soundtrack's clock, so picture and sound never drift apart.
5. **Size:** normal attacks use one or two short clips at a low level, so big moments stand out; clips are mono, short and shared between sounds, so loading stays fast.
6. **Check:** the user listens before a sound is final; measurements alone are not enough.

### 12.2 First-run guide

A contextual guide teaches the essentials while playing. When something happens for the first time, the game pauses, dims the screen, spotlights what matters, and shows a short parchment note the player clicks through. All text lives in data/guide.js, each string in a standard and a Simple Mode version, with placeholders that read numbers from config, enemies.js and classes.js (and the class’s defend name). Every timing, size, color and sound value lives in the guide block of data/config.js, and the code lives in guide/.

- **Moments:** (1) entering a new game: the goal, the boss entrance marker on the minimap, then moving with WASD (try-it); (2) the first enemy that notices the player: attacking; (3) the heavy attack ready during the first fight; (4) the first normal windup: dashing (try-it); (5) the first red ring: red means dash, Space does not work; (6) the first gold ring: parry or evade with Space in the last 0.35s (try-it on that same attack); (7) the first stun; (8) the first material picked up; (9) the first affordable level outside combat: press C or click the character button, then a second card inside the character screen on the Level page (target selector, then Level Up); (10) HP below 50%: healing; (11) the first legend on screen: its explosion; (12) the first time within 420 px of the boss entrance: no leveling in the boss room, Zen’s level on that difficulty, and the recommended level; (13) the first death: Revive and what Casual keeps, on the end screen; (14) after moment 9, at least one kill and out of combat: the pause button, and Tutorial in its menu for the lessons; (15) the first time in Challenger and (16) in Apex: what a fall costs and where the checkpoints are, on the difficulty label, then dungeon gates on Challenger, and towns, Quests and Memories on Apex; (17) to (19) the Companion, Titles and Class pages, each when it appears; Companion, Titles, Quests and Memories point at the Journal button, Class at the character button; (20) the first item that can be used: where to find it in the Journal. Nothing later is hidden from the lessons: “What comes later” covers every page and feature after Casual, and the glossary always shows every word.
- **Rules:** each moment shows once per save slot. One moment shows at a time; others queue with at least 1.5s of game time between moments. Nothing shows during the boss intro, a hit-stop or slow motion, while a heavy attack is charging, while the pause menu, character screen, Journal or tutorial hub is open (except moment 9’s card on the Level page), or in the boss room; moments only trigger on the map, apart from the death card. A queued moment checks its condition again when its turn comes and waits for the next time if it no longer applies.
- **Pausing and input:** while a card is up the game clock is paused like the pause menu, so all gameplay timers freeze; guide animations, text and sounds run on real time. The click or Enter that closes a card never triggers an attack, dash or other action.
- **Cards:** a torn parchment note in the Journal’s style (serif ink font, torn edges, stains, burn marks), drawn with canvas shapes and seeded so it looks the same every time. It is 420 px wide, sits beside the target without covering it, and stays inside the screen. Click or Enter continues; multi-page moments show a page indicator; the first click while text is still inking finishes the text. Every card has a Skip tip button (book button style) that dismisses only that moment. Once a browser has started the guide, every later new game also shows Skip guide, which marks all remaining moments for that slot as seen.
- **Spotlight and motion:** the screen dims to 45% black over 0.2s while a soft-edged spotlight (a circle or a rounded rect fitted to the target) closes from full screen onto the target over 0.35s with ease-out, and glides between targets over 0.3s. The target gets a white outline pulsing at 1.2 Hz and the bobbing hint arrow, never gold or red, so a highlight is never confused with an attack telegraph. A card unfolds from 0.9x to 1.0x while rising 12 px over 0.2s with ease-out-back, text inks in at 60 characters per second, and “Click to continue ▸” blinks at 1.2 Hz once the text is done. On close the card folds and fades over 0.15s and the dim lifts over 0.2s.
- **Try-its:** moving, dashing, and parry or evade. After the card, the game resumes and the card shrinks over 0.25s into a parchment banner at the top center showing the keys, until the player does the action once; then the Good job banner plays. Skip tip and Skip guide also work on the banner.
- **Freeze moments:** the red and gold cards open on the very tick the cue ring appears; if they cannot show then, they wait for the next red or gold attack. The world desaturates slightly over 0.15s while the attacker and its ring stay in full color, and game audio ducks to 30% over 0.1s, returning over 0.2s on resume. Guide sounds are not ducked.
- **Sounds:** recipes in data/sounds.js, played with the master volume and mute. Card opens: a paper rustle and a soft wooden thock. Text: very quiet pen-scratch ticks, one every 3 characters. Spotlight: two airy glass notes. Continue: the page-turn sound. Freeze: a muffled time-stop sweep. Try-it success: the tutorial chime. Skip tip: a paper flick. Skip guide: a closing-book thud.
- **Immunity:** on Casual and Challenger, a card that opens during a fight leaves the player immune for 2s after it closes (`immunity` in the guide block of data/config.js). Attacks that land do nothing and show Immune!, poison too. Dodges and parries still count, so the lesson can be practiced. Apex gives no immunity.
- **Progress:** stored per save slot (see 13); saves made before the guide count as fully guided and show no moments.

### 12.3 Moon Scroll, Bandage Notes and The Loose Link

A second guide, only for special classes and only inside a run. Each such class has a book of its own (data/scrollBooks.js): the Ronin's Moon Scroll, the Reaper's Bandage Notes and the Assassin's Loose Link. The code in scroll/ is shared; chapters, drawings, colors, signs and what opens a chapter come from the class's `book.js`. What follows describes the Moon Scroll; the other two work the same way. It has its own texts, look and progress, separate from the first-run guide, and skipping that one does not touch it. Nothing outside a run mentions it.

- **Finding it:** 1.5s into a new run, a pale page drifts out of the sheath and flies to the character button. From the start the character screen has a Moon Scroll page, which has the whole screen beside the page list, without the character, so its scenes have room (ui/character/ScrollTab.js). It cannot be missed or lost.
- **Chapters (data/katana/scrollChapters.js):** all chapters of a class step open together (`rank` in the data): the first six with the plain class, the rest with each class upgrade, also while the character screen is still open. Nothing has to be done in a fight for them. Chapters of later upgrades are not shown. Saves from before get the missing chapters of their class and keep their goals.

  | Chapter | Class | Practice goal |
  |---|---|---|
  | Four Cuts | Ronin | 5 fourth cuts |
  | The Moon | Ronin | 3 draws with a crescent or more |
  | Patience | Ronin | 3 full draws |
  | Red | Ronin | 3 perfect dodges |
  | Gold | Ronin | 3 perfect parries |
  | Losing Light | Ronin | Fill the moon twice without losing light |
  | Unbroken | Duelist | Hold all 5 threads at once |
  | Zanshin | Duelist | Dodge or parry 3 attacks after their glint |
  | Unseen | Duelist | Begin 3 fights with your own strike |
  | Falling Petal | Duelist | Hit with 2 draws after a petal fell |
  | Flicker | Blademaster | Slip through 3 hits with Flicker |
  | Combo | Blademaster | Finish the whole combo twice |
  | Moonless Night | Kensei | A full draw right after it |
  | One Breath | Kensei | All three in one fight without being hit by red or gold |

- **Pages:** a small moving drawing of the technique (scroll/ScrollStage.js, data/katana/scrollScenes.js), a bar with the exact window where timing matters (ui/TimingBar.js), and one or two short sentences. Minor upgrades add a line to the chapter they change.
- **Combo page (data/katana/comboPage.js, ui/character/ComboStrip.js):** combos that need a step the player has not reached are not listed, for every special class. its drawing plays the whole combo through the real game code: Flicker through a red hit, Flicker, a full Moon Draw, Flicker, Flicker. Below it the five buttons light up as they are pressed, with the total damage to one enemy beside them (1,000%, 1,200% with all minors, without Unbroken). Its sign is three lines instead of a moon. It opens at Blademaster and from then on stands first in the row of signs, as in the Bandage Notes.
- **Goals** count by themselves in normal fights once their chapter is open. They give only a silver mark.
- **Training yard (states/YardState.js, data/katana/yard.js):** a button on every page opens a practice room whose dummy uses exactly that chapter's attack. It shows how long before the hit the player pressed. It is locked while fighting, and practice never counts toward goals.
- **Never in the way:** new chapters make the character button glow and play one quiet note, once for all of them together. The glow and the dot on the page name end as soon as the page is looked at, and the screen then opens on the first new chapter. Each unread chapter keeps a small dot on its own sign. It never pauses a fight or opens by itself.
- **Progress** belongs to the save slot (SaveSystem.saveScroll) and survives falling, reviving and new difficulties.

**Bandage Notes (data/reaper/scrollChapters.js):** a strip of bandage comes loose at the start of a run, with notes he scratched on it himself.

- **Combos (data/reaper/comboList.js, ui/character/ComboPage.js):** the first page of the notes, there from the start. The combos stand in a list at the right, and a click or tap on one plays it at the left in the real game code, also one the player has not reached yet (scroll/ComboScript.js builds the drawing from its buttons). Under the drawing the buttons light up as they are pressed. Encore shows the combo it needs first. The page lists every combo with its buttons, what it does, the level it needs and its total damage to one enemy, also those the player has not reached yet. The totals come from the real combo code (scroll/ComboTotals.js), include owned minor upgrades and leave out the bonus against wounded enemies. The training yard opens from it with full blood.

  | Chapter | Class | Practice goal |
  |---|---|---|
  | Swings | Reaper | 5 third swings |
  | Blood | Reaper | Fill the blood 3 times |
  | Drink | Reaper | 3 full Drinks |
  | Hook | Reaper | 3 perfect hooks |
  | Open Wound | Laughing Reaper | 5 times |
  | Butchery | Laughing Reaper | 5 times |
  | Payback | Laughing Reaper | 3 times |
  | The Floor | Laughing Reaper | Drink from there twice |
  | Encore | Crimson Psycho | 3 times |
  | Dread | Crimson Psycho | Hit 5 trembling enemies |
  | Agony Divine | Death | 6 combos during it |
  | Again | Death | All three without being hit by red or gold |

**The Loose Link (data/dagger/scrollChapters.js):** 1.5s into a new run one link falls out of the chain. Every chapter is a link of it, and the row of signs is one chain: while classes are still ahead it ends in an open link, and with the last chapter it is whole (scroll/LinkSign.js).

- **Found by doing it once:** every goal needs only one time, and closes its link. Goals only hint at what there is to find.
- **Secret pages (`secret` in the data):** five chapters have a last page that is not there until its goal is done. Then the character button glows again, and the book opens at the new page. This is the only place that tells the Assassin's five secrets (§4): shadows fill the bar, a late Snap hits twice as hard, even Zen falls for the double, combos make Last Link stronger, and the best order around Nowhere to Run.
- **Combos (data/dagger/comboList.js):** the first page, with the two answers and, on its second side, the three rows of Nowhere to Run. Same page as the Reaper's, with its own keys, totals (scroll/LinkTotals.js) and videos (scroll/LinkScript.js).
- **Drawings:** Nowhere to Run and Last Link play as short versions on the small stage (scroll/StageNowhere.js, scroll/StageLastLink.js), without their scenes.
- **Training yard:** bar and skill come back fast, and Nowhere to Run can be opened again and again. The dummy never dies.

  | Chapter | Class | Closes its link | Secret page |
  |---|---|---|---|
  | The String | Assassin | Hit with the fourth cut | |
  | Shadows | Assassin | A shadow fills the bar | Shadows fill the bar |
  | Current | Assassin | Fill all three links | |
  | Spark, Surge, Black Bolt | Assassin | Hit with a Black Bolt | |
  | Backstab and Reel In | Assassin | One of them after a perfect guard or dodge | |
  | Second Shadow | Shadowbound | A boss attacks the double | Even Zen falls for it |
  | Shackle | Stormbound | Snap in the last second | The late Snap |
  | Long Chain | Stormbound | The chain takes the next enemy | |
  | Lightspeed | Shadowbound | Call the lightning | |
  | Never There | Shadowbound | Make a white attack miss | |
  | Nowhere to Run | Umbra | Finish a row of four | |
  | Last Link | Umbra | Last Link after at least one row | Rows make it stronger |
  | The Whole Order | Umbra | Black Bolt right before Nowhere to Run, then two rows and Last Link inside | The best order |

## 13. Technical Plan

**Stack**

- HTML5 Canvas + vanilla JavaScript (ES modules), no engine, no build step
- VS Code with the Live Server extension
- Claude Code for development (rules in CLAUDE.md)
- No engine, no build step and no dependencies; Node runs the checks in tools/. Everything is drawn with 2D canvas shapes, except the 3D scenes, which use the browser's own WebGL 2: Zen's ultimate, Morning, the class ultimates and Agony Divine

**Architecture**

- A state machine in Game.js switches between Menu, Class Select, Slot Select, Map, Boss Room, End, Dungeon, Tutorial Hub, Tutorial and Training Yard. Map, Boss Room and Dungeon share a CombatState base (combat, HUD, effects, pause).
- Entering the boss room creates a fresh boss, which gives the respawn behavior
- One damage function used everywhere
- Hit-stop and slow-motion run through TimeSystem.js; visual effects and audio run on real time.
- Class definitions, stat growth, leveling costs, boss tuning, and feel values live in data/config.js; enemy tiers, enemy attack behavior, and spawn settings live in data/enemies.js.

**Saving and hosting**

- The game is hosted as a static site on Vercel for friends to play, at https://zenzone-sage.vercel.app. Vercel publishes `main` by itself after every push; other branches get test links of their own. Saves belong to the address, so it must not change.
- `vercel.json` runs `node tools/release.mjs`, which copies only the game into `dist/` (no docs, tests or tools), gives the release an id made from its contents and writes `sw.js` from `tools/release/worker.js`. Playing from the source with Live Server needs no build and never stores files for offline play.
- The site installs as an app (`app.webmanifest`): landscape and full screen on Android and on computers with Chrome or Edge, and through Add to Home Screen on iPhone. Its icons in `assets/icons/` are the only image files, because phones require them; `tools/scenes/icon.mjs` draws them with canvas shapes.
- After the first visit the whole game is stored and plays offline. An update downloads in the background, only the changed files, and each file is checked, so versions never mix. Updates are required, as in online games. On the main menu with no run open, a window (ui/UpdateNotice.js) says the update is downloading, then that it is ready, with one button: Update now, which reloads the page into it. Nothing behind the window can be used. If the download takes longer than 30s or fails, the menu opens and the window returns once the update is ready, so a bad connection never locks anyone out (systems/AppUpdates.js). A run is never interrupted. A short message at the top says when an update starts downloading, and, once during a run, that one is ready on the main menu. It looks for updates when the game opens, when it is shown again and every 30 minutes (`updates` in data/config.js). Saves are not touched.
- Progress is saved in browser local storage in six save slots (save.slotCount), each holding a name, when it was last played, class, class upgrades, minor upgrades, the count toward the next guaranteed Penta Crystal, the difficulties whose Hexa Crystal was claimed, level, level progress, inventory, difficulty, playtime, the bosses defeated, the saved moment of play, the first-run guide progress (the moments already seen and whether the guide was skipped), and the Moon Scroll (chapters opened, read and waiting, and goals).
- Guide progress is written to the slot as soon as a moment is seen or the guide is skipped, and it is kept when the slot is overwritten on death, on revive, on Stay, the trip or Fight Zen again, and on load. Saves made before the guide have no guide progress and count as fully guided; missing or invalid guide data never blocks loading, so no save version change was needed. Whether this browser has ever started the guide is saved with tutorial progress and decides whether later new games offer Skip guide.
- All saving goes through SaveSystem.js, so an online save can replace it later without changing the rest of the game.
- **One tab per save:** the tab that opened a save last owns it, and no other tab can write to it. The older tab stops at once, goes silent and shows "This save is open in another tab" (ui/OtherTab.js). Play here loads the newest save and stops the other tab; Main menu leaves without saving. A save deleted in another tab does not come back.
- Saves from before names existed load as they are; without a time they count as the oldest. Renaming and copying keep the saved moment and checkpoints (SaveSystem.rename, SaveSystem.copy). Deleting or replacing a save moves it, with its checkpoints, to a list of the last 3 (save.deletedLimit), and Restore puts it back in its old slot, or in the first empty one. If it can't be kept there, nothing is deleted. The game autosaves to the current slot on level up, after defeating the boss, every 30s of play on the map and in the boss room (save.autosaveInterval), when the tab is hidden or the page closes, and on Save & Exit from the pause menu. If a save fails (browser storage full or blocked), a banner says so once, and Save & Exit stays in the world and turns into Leave without saving, so nothing is lost silently; each click tries to save again first. Enemies of an unknown kind in a damaged save are left out. Checkpoints (see 11) are handled by CheckpointSystem, which takes a snapshot of the level, level progress and inventory when a checkpoint level is reached, when the player enters a new difficulty, and on Casual at death. SaveSystem stores the latest snapshot separately for each difficulty in local storage (zenzone.save.<slot>.checkpoint.<difficulty>), writes it with every save, and always uses the snapshot of the difficulty being played as the floor for a revive. If a stored checkpoint is older than the highest checkpoint level the save has reached, loading raises it to that level. When the player dies, the slot is overwritten with the revive state (the level after the level loss, the current inventory, same difficulty, same playtime) and the checkpoint is kept unchanged, so Revive and loading the slot from the menu both start from it, even if the game was saved at a higher level in between. Deleting or overwriting a slot also removes its checkpoints from the slot. Saves are versioned (save version 3). Older saves are migrated when loaded: an old exp pool fills level progress up to one exp below the next level's cost and the rest comes back as materials; older saves without a pool keep their level and start with an empty inventory; a banner says once that the save was updated.
- Saved moment: every save made during play also stores a snapshot of the exact moment (systems/SnapshotSystem.js), so a player who exits mid-battle continues where they left off instead of starting at the map center at full HP. It records the area (map, boss room or dungeon, with the dungeon's room enemies and drops; gates and their progress are part of the slot itself); the player's position, HP, dash charges, and the time left on the attack, heavy, dash and heal cooldowns (a running heal keeps going); every living map enemy's tier, level, position, spawn point, HP, whether it is the roaming legend and whether it was fighting; pending respawn timers; material drops on the ground; and each camp's state, camp membership and enemy activities. Actions in progress (windups, lunges, projectiles, staggers, dashes, knockbacks) are not saved: enemies that were fighting resume chasing. In the boss room Zen keeps his HP, position, attack guarantees and ultimate meter (but not what he learned about the player), the map behind the entrance is saved too, the intro is skipped and the grace period applies. A save made after Zen dies stores the map with the player at the boss entrance. The end screen saves no moment. A death overwrites the slot without one, so Revive still starts at the map center with a fresh map. A missing or invalid snapshot falls back to the normal start. The saved moment also names its map: one from a different map (such as a Challenger or Apex save from before the bigger maps) keeps level, items, HP and cooldowns, but starts in the middle of the new map with fresh enemies, and drops left on the ground are moved next to the player. A save made inside the boss room continues there.
- Export and import save codes were dropped in favor of save slots. Volume and comfort settings are saved separately.
- Clearing browser data erases the save.

**Working notes**

- Run the game with Live Server on index.html; it does not work from file://. Node is needed only for the checks in tools/.
- Players see Swordsman, Archer, Summoner, Ronin, Reaper and Assassin, but the class ids stay `melee`, `ranged`, `summon`, `katana`, `scythe` and `dagger` so older saves keep working.
- A class with `finished: false` in its entry is left out of Class Select in a released game but playable on a local server (ClassSystem.shown). Saves of it still load.
- The dungeon enemy Caller was once named Summoner. Its file and id keep the old name, so old saves load.
- After moving anything on a map, run tests/landscape.test.mjs: it checks that every camp, waypoint and the boss entrance can be reached.
- World text (gate, entrance, door and prompt labels) is drawn in renderLabels, after the scenery and the player, never in renderArea. Scenery fades in front of anything returned by keptInView: gates, Zen's entrance and dropped crystals. Labels, marks and key prompts in Zen's room pick a spot the HUD does not cover (ui/ClearSpot.js, hud.zones).
- New map drawing reads its colors from `map.lookAt(point)`, so biomes stay correct. New effects send shake and flashes through systems/Comfort.js.
- The next frame is requested before drawing, so a drawing error costs one frame instead of freezing the game. The test canvas (tests/helpers/headless.mjs) throws where a browser would, for example on a negative circle radius. For Zen's 3D scene, tests/helpers/fakeGl.mjs plays the graphics card: it refuses broken numbers and counts what is never given back.
- The browser can drop every picture kept in graphics memory at any time (graphics card reset, driver update, sleep). A picture that is painted once and reused must be kept in a render/PictureShelf.js, which paints it again after a loss; never store it with `??=`. Canvases redrawn every frame do not need it. tests/pictures.test.mjs checks the main screens, and `node tools/shot.mjs tools/scenes/graphicsReset.mjs` crashes the real browser's graphics and takes pictures before and after.
- Tests and screenshots set `game.loading.instant = true` to skip the loading screen. Gameplay randomness is not seeded, so tests replace Math.random when a run must repeat.
- tools/moves/index.html is the move lab: it plays the Ronin's, the Reaper's and the Assassin's moves at full, half and frame-by-frame speed, with sound, beside another class.
- tools/try/index.html is the try-out page: it starts the real game as any special class at any of its steps, on the open map, against Master Pash or against Zen, on a copy of the saves so nothing is kept; the ultimate can stay charged and HP can stay full. It works on a phone too.
- tools/classUltimates/index.html plays the ten class ultimates in 3D or 2D, also in slow motion, and can stop the 3D on purpose to test the switch.
- tools/pash/index.html plays Master Pash's two scenes without fighting him, with every class, in 3D or 2D, long or short, also in slow motion, and can stop the 3D on purpose. It works with fingers on a phone held sideways. `tools/scenes/pash3d.mjs` takes pictures of their key moments.
- tools/yori/index.html plays Yori's ultimate without fighting him: sent back, hit, dodged, or answered by yourself, as his first or second one, with the player below or above him, with every class, in 3D or 2D, and in slow motion, and can stop the 3D on purpose. It works with fingers on a phone held sideways. `tools/scenes/yoriStar.mjs` takes pictures of every beat (`AT=x,y` sets where the player stands, `FLAT=1` the 2D, `SECOND=1` his second ultimate, `CLASS` and `PATHS` the class, `TIMES` and `ENDS` the moments).
- tools/kiyo/index.html plays Kiyo's first sight, the fight and both lengths of the ending in 3D or 2D, and can stop the 3D on purpose.
- tools/morning/index.html plays Morning and its titles in 3D or 2D, and can stop the 3D on purpose to test the switch.
- tools/qa/ holds the quality checks: random bots (oddPlans.mjs holds the ones that misuse the game, YoriWatch.mjs watches every fight against Yori), real input in Chrome and Edge, storage, offline play, terrain, text overlap, memory and speed (frames.mjs times whole frames per scene, drawCost.mjs each drawn part, rates.mjs tries every frame rate choice in the real loop), and descriptions that do not fit (descriptions.mjs). docs/qa/QA_REPORT.md lists the commands, results and open issues.
- Names read from a save are looked up with `Object.hasOwn`, and positions are moved back inside the map, so a damaged save cannot crash or block a fight.
- tools/balance.mjs compares the damage of every class build. Class ids after it limit the run, for example `node tools/balance.mjs melee`. With `levels` it plays every class badly, decently and masterfully instead.
- Tests check scenes and other big objects with `assert.ok(x === null)`, never `assert.equal`: a failed `assert.equal` prints the whole game as text and can fill the computer's memory.

**Coding conventions**

- One class per file
- Clean code with no inline comments
- Build step by step, testing each step before the next

**File structure**

```
index.html
Game.js
main.js
ai/
  ApexBrain.js
  BossBrain.js
  BossHabits.js
  ComboBook.js
  DashMemory.js
  GreedWatch.js
  EnemyActivity.js
  Meal.js
  EnemyExpression.js
  Foresight.js
  AiDebugView.js
  AttackSelector.js
  EnemyBrain.js
  CompanionBrain.js
  KiyoBrain.js
  PashBrain.js
  PashExpression.js
  YoriBrain.js
  ZenExpression.js
  behaviors/
    ApproachBehavior.js
    FeintBehavior.js
    FlankBehavior.js
    HeavyDodgeBehavior.js
    HoldBehavior.js
    RetreatBehavior.js
    StrafeBehavior.js
animation/
  WindupAnimator.js
  ZenAnimator.js
cinematics/
  BossIntro.js
  BossNameCard.js
  BossOutro.js
  CinematicOverlay.js
  DungeonBossIntro.js
  Easing.js
  ArenaSink.js
  BannerScene.js
  MoonglassSight.js
  crossing/
    CrossingTitle.js
    WorldCrossing.js
  CharmWake.js
  pash/
    BreathArt.js
    BreathScene.js
    OneFinger.js
    PashBow.js
    PashRehearsal.js
    ThroughMirror.js
    UnderMirror.js
    solid/
      BreathPicture.js
      BreathPlay.js
      BreathSet.js
      BreathView.js
      FistModel.js
      HandModel.js
      OneFingerPlay.js
      PashModel.js
      Sculpt.js
      ThroughMirrorPlay.js
      shaders/
        air.js
        night.js
        pash.js
        splash.js
        stone.js
        water.js
  yori/
    LastCatch.js
    StarAnswer.js
    StarCut.js
    StarGather.js
    StarLens.js
    StarRehearsal.js
    StarScene.js
    solid/
      AnswerPlay.js
      CutPlay.js
      GatherPlay.js
      OldStarModel.js
      StarGround.js
      StarModel.js
      StarPicture.js
      StarPlay.js
      StarSet.js
      StarShape.js
      StarView.js
      YoriModel.js
      shaders/
        air.js
        evening.js
        floor.js
        sky.js
        steel.js
  MemoryScene.js
  SceneRehearsals.js
  SceneTrouble.js
  NamingScene.js
  SpokenLine.js
  StoryScene.js
  VioletCharm.js
  CarryOut.js
  DawnScene.js
  DialogueBox.js
  DialogueScene.js
  FireRest.js
  StoryVoice.js
  EchoScene.js
  GrinScene.js
  MercyWait.js
  RescueScene.js
  SceneCamera.js
  SkyBreakScene.js
  TotemScene.js
  agony/
    shaders/
      eye.js
      figure.js
      finish.js
      flight.js
      world.js
    AgonyFlat.js
    AgonyPicture.js
    AgonyScene.js
    EyeLids.js
  ending/
    EndingDirector.js
    EndingScene.js
    EndingStage.js
    FallScene.js
    LaughScene.js
    LettingGoScene.js
    TitleScene.js
    WalkOutScene.js
    TitleAgainScene.js
  casts/
    AegisCast.js
    CastArt.js
    CutIn.js
    EarthsplitterCast.js
    GaleCast.js
    RushCast.js
    ShackleCast.js
    SkillCast.js
    StarfallCast.js
    TradeCast.js
    UndertowCast.js
    WildfireCast.js
  dagger/
    GlassBreak.js
    LastLinkScene.js
    NowhereScene.js
    PairScene.js
    PairView.js
    ShadowCircle.js
    SlipScene.js
    UmbraWings.js
    solid/
      BladeWings.js
      BoltShape.js
      ChainShape.js
      DaggerCanvas.js
      DaggerGrips.js
      DaggerPlay.js
      DaggerSolid.js
      FlameRing.js
      LastLinkPlay.js
      NowherePlay.js
      PaperMesh.js
      PaperShelf.js
      SlipPlay.js
      Statues.js
      shaders/
        umbra.js
  flicker/
    BrushStroke.js
    FlickerPlay.js
    FlickerRehearsal.js
    FlickerScene.js
    FlickerView.js
    InkCopy.js
    InkWorld.js
    NightCast.js
  kiyo/
    DeepClock.js
    DeepFlat.js
    DeepHead.js
    DeepPicture.js
    DeepScene.js
    DeepSet.js
    DeepView.js
    FirstSight.js
    NightShore.js
    shaders/
      deep.js
  ultimates/
    AstralArt.js
    BeastMarks.js
    Beats.js
    CinderArt.js
    CloseUp.js
    DawnArt.js
    HeartArt.js
    HuntArt.js
    ImpactFrames.js
    InkReel.js
    MageMarks.js
    MoonlessArt.js
    MountainArt.js
    Ribbon.js
    ScoreShelf.js
    StillwaterArt.js
    StormArt.js
    Tempo.js
    UltimateArt.js
    UltimateCinematic.js
    WarArt.js
    solid/
      BattleGround.js
      Dust.js
      InkFrames.js
      Mirror.js
      MirrorCanvas.js
      NearGrid.js
      RelicShape.js
      RubbleShape.js
      Ruin.js
      RuinShape.js
      Slashes.js
      SolidNumbers.js
      SolidPlay.js
      UltimateSet.js
      UltimateSolid.js
      UltimateView.js
      beasts/
        BeastModel.js
        BeastShape.js
      forms/
        MeteorForm.js
        WaveForm.js
      moonless/
        BodyShape.js
        ChaseCamera.js
        CutBody.js
        FallingHalf.js
        FoeBodies.js
        MoonBranches.js
        MoonCamera.js
        MoonCanvas.js
        MoonRehearsal.js
        MoonSolid.js
        MoonStage.js
        RiftAir.js
        StandIn.js
      plays/
        AstralPlay.js
        BeastPlay.js
        BookPlay.js
        CinderPlay.js
        DawnPlay.js
        HeartPlay.js
        HuntPlay.js
        MoonPlay.js
        MoonlessPlay.js
        MountainPlay.js
        StillwaterPlay.js
        StormPlay.js
        WarPlay.js
      serpent/
        SerpentModel.js
        SerpentPose.js
        SerpentShape.js
      shaders/
        actors.js
        air.js
        beasts.js
        field.js
        finish.js
        forms.js
        ink.js
        light.js
        power.js
        ruin.js
        serpent.js
        sky.js
        moon/
          beams.js
          body.js
          floor.js
          lens.js
          night.js
          print.js
          reeds.js
          rift.js
          sheet.js
          steel.js
  worldEnd/
    Backstage.js
    BreakingWorld.js
    CraterPaint.js
    CraterPieces.js
    FlatInk.js
    FlatSet.js
    GiantHand.js
    Hero.js
    InkShow.js
    Jolt.js
    LongFall.js
    Noise.js
    OnlyOneWorld.js
    ParryPrompt.js
    Rehearsal.js
    RoomCard.js
    RoomPicture.js
    SceneSet.js
    Shatter.js
    Space.js
    Sparks.js
    StarGiant.js
    StitchedFloor.js
    Tint.js
    Track.js
    WorldDisc.js
    WorldEnd.js
    WorldGrounds.js
    WorldMaps.js
    ZenFace.js
    solid/
      Aftermath.js
      AirRing.js
      HeroDrag.js
      ImpactFrames.js
      LastOmen.js
      RockWipe.js
      SolidInk.js
      SolidSet.js
      Stage.js
      Worldfall.js
      gl/
        Canvas3D.js
        DeepCanvas.js
        Eye.js
        Frame.js
        Mesh.js
        MeshShelf.js
        Program.js
        Texture.js
        Turn.js
        Vec.js
      shaders/
        actors.js
        air.js
        common.js
        field.js
        finish.js
        flame.js
        land.js
        night.js
        planet.js
        post.js
        puffs.js
        solids.js
        space.js
      shapes/
        Bolts.js
        Boulders.js
        BoulderShape.js
        BowModel.js
        CapeCloth.js
        Field.js
        FlowingCloth.js
        HeroAura.js
        HeroGear.js
        HeroModel.js
        HoodHead.js
        KatanaDress.js
        BookModel.js
        DaggerDress.js
        DaggerHair.js
        DaggerModel.js
        KatanaHead.js
        KatanaModel.js
        LinkChain.js
        PaintedBall.js
        PartShape.js
        ReaperDress.js
        Rocks.js
        ScytheModel.js
        Shapes.js
        Slabs.js
        StaffModel.js
        Streaks.js
        SwordModel.js
      shots/
        FallShot.js
        GapShot.js
        LandShot.js
        MeadowShot.js
        TouchShot.js
    sound/
      Mixer.js
      Recordings.js
      Score.js
      ScorePlayer.js
  memories/
    DoorPlay.js
    FireworksPlay.js
    LightsPlay.js
    MemoryGround.js
    MemoryPlay.js
    NightPlay.js
    PracticePlay.js
    RacePlay.js
  morning/
    Highlands.js
    MorningCast.js
    MorningFlat.js
    MorningPlay.js
    MorningScene.js
    MorningSet.js
    MorningView.js
    solid/
      LandMesh.js
      MorningSolid.js
      Clay.js
      GateShape.js
      HomeShape.js
      MorningCanvas.js
      MorningLight.js
      PineShape.js
      Puffs.js
      Scenery.js
      ShadowMap.js
      Sparks.js
      ZenShape.js
      shaders/
        air.js
        cards.js
        casts.js
        land.js
        light.js
        sky.js
        things.js
data/
  bossIcons.js
  bossLetters.js
  bossSounds.js
  camps.js
  blessings.js
  dungeonBosses.js
  dungeons.js
  dungeonText.js
  loading.js
  looks.js
  menuScene.js
  menuScreens.js
  menuText.js
  patchNotes.js
  patchNotesView.js
  saveTabs.js
  sceneText.js
  settingsMenu.js
  quests.js
  questText.js
  residents.js
  scrollBooks.js
  scrollChapters.js
  settlements.js
  worldmap.js
  characterScreen.js
  characterTabs.js
  characterText.js
  journalText.js
  journalView.js
  lessonView.js
  phoneSizes.js
  areas.js
  biomes.js
  weather.js
  beasts.js
  beastSceneRecordings.js
  beastSceneSounds.js
  classes.js
  classFinals.js
  classLooks.js
  classPaths.js
  config.js
  crystalText.js
  expressions.js
  enemies.js
  glossary.js
  crossing.js
  crossingRecordings.js
  guide.js
  installText.js
  items.js
  sounds.js
  soundParts.js
  skillPages/
    common.js
    dagger.js
    katana.js
    mage.js
    melee.js
    ranged.js
    scythe.js
    summon.js
    text.js
  speedWords.js
  statusEffects.js
  summonFinals.js
  summonLooks.js
  summonPaths.js
  summonRecordings.js
  summonSounds.js
  ultimateRecordings.js
  ultimateSounds.js
  ultimateText.js
  targetLock.js
  titles.js
  topGlyphs.js
  touch.js
  touchWords.js
  smooth.js
  frameRate.js
  tutorial.js
  zen.js
  zenSkills.js
  zenSounds.js
  clips.js
  recordings.js
  bossRecordings.js
  zenRecordings.js
  zenUltimate.js
  companion.js
  companionSounds.js
  companionText.js
  ending.js
  endingSounds.js
  itemSounds.js
  keepsakes.js
  storyScenes.js
  storyQuest.js
  usableItems.js
  zenFaces.js
  zenLines.js
  friends.js
  memories.js
  pathHints.js
  song.js
  storySounds.js
  storyText.js
  arena.js
  arenaRecordings.js
  arenaSounds.js
  arenaText.js
  moonglassScreen.js
  rescueScenes.js
  stackBars.js
  totemScene.js
  zenAllFour.js
  zenSky.js
  zenStillness.js
  zenStyle.js
  kiyo/
    body.js
    deep.js
    dressing.js
    feel.js
    fight.js
    lake.js
    recordings.js
    sounds.js
  reaper/
    agony.js
    agonyScore.js
    blood.js
    book.js
    chains.js
    class.js
    combat.js
    comboList.js
    extras.js
    figure.js
    final.js
    glyphs.js
    looks.js
    model.js
    motion.js
    paths.js
    recordings.js
    scroll.js
    scrollChapters.js
    scrollScenes.js
    scythe.js
    signs.js
    slashes.js
    sounds.js
    temper.js
  worldEnd/
    boulders.js
    endOfWorld.js
    fallShot.js
    flat.js
    flatScore.js
    floor.js
    gapShot.js
    giant.js
    heroModel.js
    ink.js
    landShot.js
    lens.js
    meadow.js
    meadowShot.js
    score.js
    solid.js
    solidInk.js
    solidScore.js
    solidVoices.js
    touchShot.js
    voices.js
    wipe.js
  morning/
    flat.js
    land.js
    script.js
    solid.js
  mage/
    class.js
    combat.js
    effects.js
    elements.js
    finals.js
    glyphs.js
    looks.js
    paths.js
    recordings.js
    sceneRecordings.js
    sceneSounds.js
    sounds.js
  ultimates/
    astral.js
    beastModel.js
    cinder.js
    dawn.js
    heart.js
    hunt.js
    inkCues.js
    moonless.js
    moonlessLook.js
    moonlessScore.js
    moonlessVoices.js
    mountain.js
    serpent.js
    solid.js
    stillwater.js
    storm.js
    war.js
  katana/
    book.js
    class.js
    combat.js
    comboPage.js
    extras.js
    figure.js
    final.js
    flicker.js
    flickerSolid.js
    flickerStage.js
    glyphs.js
    looks.js
    model.js
    moon.js
    motion.js
    paths.js
    recordings.js
    scroll.js
    scrollChapters.js
    scrollPage.js
    scrollScenes.js
    signs.js
    slashes.js
    sounds.js
    yard.js
  arenaBosses/
    index.js
    pash.js
    yori.js
  dagger/
    book.js
    class.js
    combat.js
    comboList.js
    current.js
    domain.js
    effects.js
    extras.js
    figure.js
    final.js
    glyphs.js
    lastLinkScore.js
    looks.js
    model.js
    motion.js
    paths.js
    place.js
    recordings.js
    scenes.js
    scroll.js
    scrollChapters.js
    scrollScenes.js
    signs.js
    slip.js
    solid.js
    sounds.js
    volley.js
    wire.js
  yori/
    fight.js
    info.js
    look.js
    oldStar.js
    recordings.js
    sculpt.js
    solid.js
    sounds.js
    ultimate.js
  pash/
    fight.js
    info.js
    look.js
    palm.js
    recordings.js
    scenes.js
    sculpt.js
    solid.js
    sounds.js
effects/
  CalloutText.js
  MoveSign.js
  CrystalReward.js
  Critters.js
  FishLeap.js
  PoisonBubbles.js
  ShatterDeathEffect.js
  WispDeathEffect.js
  AfterimageEffect.js
  AttackPreview.js
  BossShatter.js
  Crater.js
  DimensionalRift.js
  GlowDisc.js
  LightningBolt.js
  PlayerSoulDeath.js
  SummonCircle.js
  DamageNumber.js
  DamageNumberSystem.js
  DustPuff.js
  GlowLineEffect.js
  GoldImpactEffect.js
  HealAura.js
  HeavyChargeVisual.js
  LegendExplosion.js
  PuddleDeathEffect.js
  RobeFall.js
  RuinDust.js
  RuinScar.js
  RimAfterimageEffect.js
  ScreenFlashEffect.js
  ShockwaveEffect.js
  SlashTrail.js
  SparkEffect.js
  SpeedLinesEffect.js
  StunIndicator.js
  StunStarBurst.js
  VignetteEffect.js
  WaterDroplet.js
  WorldPortal.js
  WaterRipple.js
  WaterWake.js
  WaterWall.js
  WetMark.js
  KeepsakeReveal.js
  dagger/
    BoltArt.js
    BoltFlash.js
    BoltRing.js
    ChainLash.js
    CutLight.js
    DaggerArt.js
    DashStreak.js
    DomainArt.js
    DomainTrace.js
    GallowsArt.js
    GroundBlur.js
    HeavyVisual.js
    LinkDrift.js
    LinkGauge.js
    RowSign.js
    ShackleArt.js
    ShadowArt.js
    SkyStrike.js
    SmearBody.js
    SonicRing.js
    ThrownChain.js
    WindLines.js
    WireAura.js
    WireTrail.js
    Wisps.js
  mage/
    ArcaneBloom.js
    FireBlast.js
    FireWallArt.js
    FlameHop.js
    FrostBloom.js
    IceShards.js
    LightningArc.js
    PageSwirl.js
    WhirlpoolArt.js
  yori/
    BladeCut.js
    BladeShards.js
    BladeStroke.js
    CloakGhost.js
    FloorChips.js
    MaskFall.js
    StarFold.js
    StarRemains.js
    BladesHome.js
    ThreadWhip.js
    WheelScar.js
  katana/
    BodySplit.js
    CutDeathEffect.js
    Dust.js
    KatanaArt.js
    LineCut.js
    MoonChargeVisual.js
    MoonComboSign.js
    MoonCut.js
    MoonGhost.js
    MoonLight.js
    PageDrift.js
    Petal.js
    PetalDrift.js
    SenseGlint.js
    SlashCut.js
    StillWorld.js
    ThreadSnap.js
  reaper/
    BandageDrift.js
    BloodGround.js
    BloodSpikes.js
    BloodSpray.js
    ComboSign.js
    DrinkScar.js
    DrinkVisual.js
    ReaperArt.js
    ReaperGhost.js
    VanishSmear.js
entities/
  Bird.js
  MeatBait.js
  Campfire.js
  Charm.js
  Companion.js
  arena/
    ArenaStun.js
    BarStun.js
    BladeStun.js
    MomentStun.js
  dungeon/
    Bomber.js
    BreakGauge.js
    Burrower.js
    DungeonBoss.js
    Frank.js
    FrostPatch.js
    GroundHazard.js
    IcePillar.js
    Matt.js
    Mender.js
    MoonTwin.js
    Qyrie.js
    Shieldbearer.js
    Splitter.js
    Summoner.js
    Terence.js
  Arrow.js
  BellBolt.js
  Boss.js
  BossBase.js
  Bow.js
  CasterPlayer.js
  ClawWave.js
  DaggerPlayer.js
  Enemy.js
  EvadePlayer.js
  HealSkill.js
  HeavyCharge.js
  ItemDrop.js
  MeleePlayer.js
  Player.js
  Poison.js
  Projectile.js
  RangedPlayer.js
  SkillAim.js
  TouchAim.js
  ReaperPlayer.js
  Resident.js
  Staff.js
  SummonPlayer.js
  Surge.js
  Sword.js
  KatanaPlayer.js
  LungeRush.js
  beasts/
    Bear.js
    Beast.js
  dagger/
    BoltRush.js
    BoltStep.js
    BurningScarf.js
    BurntShadows.js
    ChainLine.js
    ClickString.js
    Clone.js
    CloneBody.js
    Current.js
    DaggerBlades.js
    DaggerBody.js
    DaggerFigure.js
    DaggerIcon.js
    DaggerMotion.js
    DaggerPose.js
    Domain.js
    DomainCuts.js
    DomainRow.js
    DoubleBolt.js
    FlameTongue.js
    Footwork.js
    HandChain.js
    IdleSpark.js
    ShadowHair.js
    SpeedSense.js
  kiyo/
    CoilHold.js
    Kiyo.js
    KiyoBody.js
    KiyoCurve.js
    KiyoGlimpse.js
    KiyoLoop.js
    KiyoLure.js
    KiyoMotion.js
    KiyoNeck.js
    KiyoPart.js
    KiyoParting.js
    KiyoPose.js
    KiyoRetreat.js
    KiyoShore.js
    KiyoTrace.js
    KiyoVoice.js
    KiyoWake.js
    KiyoWatcher.js
    Snag.js
  yori/
    BladePath.js
    FallingBlade.js
    GiantStar.js
    HomeBlade.js
    Needle.js
    Yori.js
    YoriFigure.js
    YoriPoses.js
  pash/
    AirFist.js
    CountedSurge.js
    Pash.js
    PashFigure.js
    PashPoses.js
    RisingFist.js
    Storm.js
  passives/
    BloodScent.js
    Bloodrage.js
    ClassPassive.js
    Dread.js
    Guardian.js
    Hysterics.js
    LongShot.js
    NotDoneYet.js
    WorseAndWorse.js
    Oathguard.js
    Scent.js
    Shatter.js
    WildfireHeart.js
    ZephyrDraw.js
    Unbroken.js
    FallingPetal.js
    LiveWire.js
    LongChain.js
    NeverThere.js
    SecondShadow.js
    Unseen.js
    Zanshin.js
  reaper/
    BloodDrops.js
    ComboChain.js
    Drink.js
    HookSwing.js
    ReaperBody.js
    ReaperFigure.js
    ReaperIcon.js
    ReaperMotion.js
    ReaperPose.js
    Scythe.js
    ScytheShape.js
    SpilledBlood.js
    Temper.js
  skills/
    Aegis.js
    Bloodletting.js
    ClassSkill.js
    Earthsplitter.js
    Flicker.js
    GaleStep.js
    Rush.js
    Shackle.js
    Starfall.js
    TradePlaces.js
    Undertow.js
    Wildfire.js
  ultimates/
    AgonyDivine.js
    BeastUltimate.js
    Cinderfall.js
    EyeOfTheStorm.js
    FallingMountain.js
    GreatHunt.js
    LastDawn.js
    LastLink.js
    MoonlessNight.js
    NowhereToRun.js
    OneHeart.js
    Stillwater.js
    Ultimate.js
    WorldSplitter.js
    ZeroStar.js
  zen/
    AllFour.js
    BrokenStars.js
    FriendEcho.js
    Grasp.js
    OldFriends.js
    Rally.js
    RallyOrb.js
    RiftChain.js
    RiftStep.js
    StarShard.js
    Stillness.js
    Swap.js
    Tear.js
    WallThrow.js
    ZenSkill.js
    ZenUltimate.js
  mage/
    ArcaneBurst.js
    Book.js
    ChainLightning.js
    DeepFreeze.js
    ElementBolt.js
    MagePlayer.js
  katana/
    ClothStrip.js
    KatanaBlade.js
    KatanaBody.js
    KatanaFigure.js
    KatanaIcon.js
    KatanaMotion.js
    KatanaPose.js
    LightThreads.js
    Moon.js
    MoonCharge.js
    MoonGauge.js
    PetalPair.js
guide/
  FirstRunGuide.js
  GuideBanner.js
  GuideCard.js
  GuideEasing.js
  GuideRecord.js
  GuideTarget.js
  GuideTriggers.js
  ParchmentRenderer.js
  Spotlight.js
quests/
  DefendQuest.js
  DungeonQuest.js
  GatherQuest.js
  HuntQuest.js
  QuestKind.js
  QuestSites.js
  QuestText.js
  StoryText.js
  RescueQuest.js
  FountainRace.js
  StillWater.js
  TrialQuest.js
  EscortQuest.js
  FiresQuest.js
render/
  BeastRenderer.js
  ElementSigns.js
  CompanionRenderer.js
  KeepsakeRenderer.js
  WaystoneRenderer.js
  KeyGateRenderer.js
  LuckLeaf.js
  StillWorld.js
  MeatRenderer.js
  BossIcon.js
  BossPicture.js
  FloorMist.js
  GiantShade.js
  MirrorFloor.js
  TinyOutline.js
  MoonSign.js
  MoonglassRenderer.js
  MoonstonePainter.js
  arena/
    CloudSea.js
    MoonDisc.js
    OldStar.js
    PalmFingers.js
    PalmStone.js
    SandWind.js
    StarGroove.js
    StarIron.js
    StarSand.js
    StillWater.js
    StonePalm.js
  bosses/
    BossBody.js
    FistArt.js
    FrostArt.js
    MoonArt.js
    PashArt.js
    BladeArt.js
    MaskArt.js
    ThreadArt.js
    StarArt.js
    YoriArt.js
    RootArt.js
    SunArt.js
  kiyo/
    KiyoHeadArt.js
    KiyoMaw.js
    KiyoSigns.js
    KiyoSkin.js
    KiyoWater.js
    LakeArt.js
    LakeLens.js
    LakeWaves.js
    ShedSkin.js
    SnagArt.js
    Whirlpool.js
  zen/
    AllFourArt.js
    ChainArt.js
    CollapseArt.js
    CutArt.js
    FriendArt.js
    GraspArt.js
    OmenArt.js
    OpenSky.js
    OrbArt.js
    RiftSpace.js
    ShardBurst.js
    SkillPrompt.js
    StarArt.js
    StepArt.js
    StillArt.js
    SwapArt.js
    TearArt.js
  menu/
    LandPainter.js
    PortalPainter.js
    SkyPainter.js
  MenuScene.js
  CampRenderer.js
  DungeonProps.js
  DungeonRenderer.js
  GateRenderer.js
  ClassLook.js
  InkContext.js
  QuestRenderer.js
  ResidentRenderer.js
  PictureShelf.js
  ShapePainter.js
  DecorPainter.js
  FaceRenderer.js
  MapImage.js
  MapLook.js
  MoodRenderer.js
  PropPainter.js
  PropRenderer.js
  RiverRenderer.js
  TerrainPainter.js
  TownPainter.js
  WaterfallRenderer.js
  WaypointRenderer.js
  AmbientParticles.js
  AreaGrade.js
  BorderRenderer.js
  CliffRenderer.js
  CloudShadows.js
  GrassField.js
  WorldVista.js
  GroundMarks.js
  WeatherRenderer.js
  GroundLayer.js
  GroundLight.js
  MapRenderer.js
  PoissonDiskSampler.js
  SeededRandom.js
  SpatialGrid.js
  WaterBody.js
  WaterSurface.js
  WadeRenderer.js
  WarningZone.js
  FlowerRenderer.js
  FriendRenderer.js
  LaidWeapon.js
  StorySpotRenderer.js
  StoryFlower.js
  WalkerRenderer.js
  CampLeftovers.js
  MoonShape.js
  TotemArt.js
scroll/
  BloodSign.js
  ComboScript.js
  InkFoe.js
  KatanaNotes.js
  MoonSign.js
  PageWatcher.js
  ComboTotals.js
  LinkNotes.js
  LinkScript.js
  LinkSign.js
  LinkTotals.js
  LinkWatcher.js
  ReaperNotes.js
  ReaperWatcher.js
  ScrollPaper.js
  ScrollRecord.js
  ScrollStage.js
  ScrollText.js
  ScrollWatcher.js
  StageAgony.js
  StageCamera.js
  StageClock.js
  StageInput.js
  StageLastLink.js
  StageNight.js
  StageNowhere.js
  StagePair.js
states/
  BossRoomState.js
  CrossingState.js
  ClassSelectState.js
  CombatState.js
  DungeonState.js
  EndState.js
  MapState.js
  MenuState.js
  NameState.js
  PatchNotesState.js
  SaveDetailState.js
  SlotSelectState.js
  State.js
  TutorialHubState.js
  TutorialState.js
  EndingState.js
  MemoryState.js
  PracticeState.js
  YardState.js
  ArenaState.js
systems/
  CampSystem.js
  ElementSystem.js
  BlessingSystem.js
  DungeonSpawner.js
  Fullscreen.js
  GateSystem.js
  KiyoSystem.js
  LakeFear.js
  LakeOmens.js
  LakeStorm.js
  QuestSystem.js
  TargetLock.js
  TitleEffect.js
  TotemGuard.js
  SettlementSystem.js
  WandererSystem.js
  WildlifeSystem.js
  WeatherSystem.js
  AiLodSystem.js
  AmbienceSystem.js
  AppUpdates.js
  Device.js
  PhoneSizes.js
  ScreenFit.js
  AudioSystem.js
  BeastSystem.js
  BookPages.js
  BossFocusSystem.js
  CheckpointSystem.js
  ClassGains.js
  ClassSystem.js
  CombatSystem.js
  Comfort.js
  CueFocusSystem.js
  DamageSystem.js
  DeathEffectSystem.js
  DropSystem.js
  EffectsSystem.js
  FootstepSystem.js
  InputSystem.js
  MenuFingers.js
  PlayInput.js
  TouchControls.js
  TouchKeyboard.js
  TouchMode.js
  TouchTargets.js
  TouchZoom.js
  Inventory.js
  PathHint.js
  LevelPlanner.js
  LevelSystem.js
  PatchNews.js
  PathfindingSystem.js
  PlayView.js
  SaveSystem.js
  SceneMode.js
  SkillNews.js
  SkillPages.js
  Smoothness.js
  FrameRate.js
  StepClock.js
  Glide.js
  FrameMeter.js
  SnapshotSystem.js
  SoundLibrary.js
  ClipBank.js
  SoundSpace.js
  SpawnSystem.js
  StatSystem.js
  StatusSystem.js
  TimeSystem.js
  VoiceLimiter.js
  WaterSystem.js
  WaterInteraction.js
  BondSystem.js
  ItemUseSystem.js
  JournalNews.js
  BaitSystem.js
  KeyGates.js
  Luck.js
  QuestGifts.js
  MendingSystem.js
  WhistleSystem.js
  MusicSystem.js
  MusicVolume.js
  Song.js
  StoryProgress.js
  StorySpots.js
  WholeNumber.js
  WoundSystem.js
  WorldTrip.js
  ArenaReward.js
  ArenaRoster.js
  ArenaStars.js
  ArenaVisit.js
  ClearTime.js
  MaterialWorth.js
  MoonglassSystem.js
  MoonRank.js
tutorial/
  BossPreview.js
  CheckpointTrack.js
  GlossaryCard.js
  GlossaryPage.js
  GoodJobBanner.js
  HintArrow.js
  InstructionPanel.js
  KeyCap.js
  LessonPage.js
  LessonControls.js
  LessonList.js
  MapPreview.js
  PracticeExhibit.js
  PracticeGate.js
  PracticeOptions.js
  PracticeRing.js
  PracticeRoom.js
  RichText.js
  Speech.js
  TaskTracker.js
  TextWrap.js
  TimingOverlay.js
  TutorialHub.js
  TutorialProgress.js
  TouchWords.js
  TutorialText.js
ui/
  menu/
    ArrowButton.js
    ClassAbout.js
    ClassFigure.js
    ClassList.js
    ClassUpgrades.js
    DangerButton.js
    Entrance.js
    MenuFigure.js
    MenuKeys.js
    MenuLayout.js
    Pager.js
    StatBars.js
  notes/
    NotesPage.js
    NotesRail.js
    NotesScroll.js
  saves/
    DeletedPanel.js
    DeletePrompt.js
    JourneyTab.js
    SaveBook.js
    SaveCompanionTab.js
    SaveFigure.js
    SaveInventoryTab.js
    SaveLabel.js
    SaveMemoriesTab.js
    SavePreview.js
    SaveStatsTab.js
    SaveTitlesTab.js
    SealRenderer.js
  settings/
    Choice.js
    SettingsDesk.js
    SettingsPanel.js
    Slider.js
    Switch.js
  BossPanel.js
  LoadingScreen.js
  QuestPanel.js
  ChapterCard.js
  SpeedWords.js
  SpilledBar.js
  TitleCard.js
  MapIcons.js
  SurgeRing.js
  TalkCard.js
  WorldMap.js
  WorldName.js
  BlessingPicker.js
  DungeonPanel.js
  AlertMark.js
  Backdrop.js
  Button.js
  ClearSpot.js
  CueRing.js
  Enlarged.js
  GlyphRenderer.js
  InventoryDebugView.js
  ItemIcon.js
  InstallPage.js
  FrameReadout.js
  LevelBadge.js
  StatusBar.js
  UltimateHint.js
  Minimap.js
  NamePrompt.js
  NewsDot.js
  NoticeBanner.js
  OtherTab.js
  ChoiceWindow.js
  HudSpots.js
  UpdateNotice.js
  OutlinedText.js
  PauseButton.js
  PauseMenu.js
  PlaqueRenderer.js
  PoisonPart.js
  PortalDive.js
  ProgressBar.js
  ReachIndicator.js
  RisingText.js
  SaveSlotCard.js
  ShieldOutline.js
  SkillCluster.js
  SkillIcon.js
  TextEntry.js
  TextFit.js
  ThemePanel.js
  UiSounds.js
  WorldMeter.js
  ZenNote.js
  PageNote.js
  Subtitle.js
  SwitchButton.js
  ScreenTitle.js
  ScrollGlow.js
  TimingBar.js
  TopButton.js
  TopLabel.js
  TouchHud.js
  TurnPhone.js
  character/
    BondFacts.js
    BondPart.js
    CharacterFigure.js
    CharacterScreen.js
    CharacterTab.js
    ClassTab.js
    CloseButton.js
    CrystalBar.js
    HeroFigure.js
    InventoryTab.js
    Journal.js
    JournalHero.js
    JournalPart.js
    JournalStage.js
    KeepsakePart.js
    LevelTab.js
    LevelUpAnimation.js
    NightPlate.js
    PageList.js
    PanelTab.js
    PartsTab.js
    PathText.js
    QuestList.js
    QuestsTab.js
    RowList.js
    SnowStage.js
    StoryChapters.js
    StoryStage.js
    TabScreen.js
    TitlesTab.js
    TrustPlaces.js
    SkillsTab.js
    StatsTab.js
    CompanionTab.js
    MemoriesTab.js
    ComboPage.js
    ComboStrip.js
    ScrollTab.js
  arena/
    ArenaResult.js
    BigTime.js
    BossInfo.js
    BossList.js
    BossStage.js
    FightTimer.js
    MoonArrow.js
    MoonButton.js
    MoonClose.js
    MoonPause.js
    OldTime.js
    RecordBoard.js
    StarPanel.js
    RewardLine.js
    StunCounter.js
  stacks/
    BloodBar.js
    ChainBar.js
    MoonBar.js
    StackBar.js
    StackMeter.js
world/
  Biome.js
  Discoveries.js
  KiyoLog.js
  Landscape.js
  DungeonMap.js
  DungeonPlan.js
  GateBoard.js
  QuestLog.js
  TitleBook.js
  RectIndex.js
  River.js
  BossEntrance.js
  Camera.js
  GameMap.js
  Pond.js
  Settlement.js
  TerrainLayout.js
  Run.js
  CompanionLog.js
  StoryLog.js
  ArenaLog.js
  ArenaMap.js
  MoonglassPlace.js
```

## 14. Build Order

The original order the game was built in. All of it is done; later work is listed in the git history.

1. Canvas, game loop, state switching
2. Menu and class select
3. Player movement and dash
4. Melee and ranged attacks
5. Enemies, detection, and basic attacks
6. Damage function, red and gold telegraphs, stagger
7. Parry and evade
8. Exp materials and levels
9. Boss room, lock, and boss
10. End screen, continue, and difficulty scaling
11. Save system and pause menu
12. Audio

## 15. Open Items

- The Assassin in real play. Everything was measured, tested with random bots and looked at in pictures, but nobody has played the class by hand or heard it yet:
  - Whether the class is as easy to use as it is meant to be, and whether the jumps around the target stay clear in a crowd
  - Whether the look is calm enough now, above all with Umbra and in the domain, and whether the dark ground of Nowhere to Run is too dark on other screens
  - Its 66 sounds: whether the chain gets tiring, whether thunder feels close and never like a drum, and whether the score of Last Link carries its scene
  - Last Link itself: whether the growth from none to four combos is felt, and whether ending on the far side of the enemy is welcome
  - Whether the lightning dashes in Nowhere to Run are bright enough without hiding the enemy, whether their thunder gets tiring, and whether the new chain sounds carry E
  - Whether 164% against one enemy when mastered is too much. The earlier 148% came from a test bot that did not play the best order
  - Whether the three rows can be learned from the marks alone, on a phone too, and whether their names are read in time
  - Whether the double makes camps, dungeons or Zen too easy (its rest of 10s is the first number to try)
  - Whether it stings too much when an elite or a Legend sidesteps a Black Bolt and the bar is gone (30%, as for every class)
  - Whether 78% of a normal class against five enemies when mastered feels fair for a class with one target; the first plan was 96%
  - Dungeon bosses fall in 15 to 24s to a mastered player with the finished class, as fast as or faster than to any other class
  - Both scenes in 3D have only been measured on the development PC
  - The Loose Link: whether the goals hint enough at the secrets, and whether players notice the new page
- The Reaper in real play. Everything was measured, tested with random bots and looked at in pictures, but nobody has played him by hand or heard him yet:
  - His laughs, scream and growls, which are free recordings: whether they sound like a maniac or silly, and whether they get tiring
  - Whether the combos feel good to press, and whether dropping one feels like the player's own fault
  - Whether Dread makes camps too easy (letting the others find their courage about 5s after a fight starts is the first thing to try)
  - Whether Agony Divine every 24s stays exciting, and whether its scenes read well in motion
  - The plain class rewards skill only a little before level 20
- The Ronin in real play. Everything was measured and looked at in pictures, but nobody has played it by hand or heard its sounds yet:
  - Whether filling the moon with cuts alone feels too slow against Commons, and whether crescent and half moons have their moments or waiting for a full one is always right
  - Whether 0.15s for a perfect parry is hard but fair, and whether losing the moon stings without making players give up a fight
  - Whether the full Flicker combo is comfortable inside its 4s, whether a normal Flicker at half damage still feels worth pressing, and how the second cut and the returned use sound
  - Whether players open the Moon Scroll without being told
  - Whether Unseen makes camps and dungeons too easy, whether two petals make charging too safe (one petal is the first thing to try), and whether the glint of Zanshin helps without crowding the screen. The balance tool cannot measure these
  - Flicker's mini ultimate: whether 1.7s every 14s stays exciting in 3D or gets tiring (making it always 2D is one setting), whether the slow motion is long enough, and its eight sounds, which were measured but not heard
- Moonless Night in 3D, which was measured and looked at in pictures but never watched in motion or heard: whether the story is clear without being told, whether the silence is tense or too long, whether the click hits hard enough, whether the ending feels earned or slow, whether 8s stay enjoyable after many uses, and whether it is too dark on other screens
- The new picture and soundtrack of Zen's 3D ultimate, above all the crash at the end: the sounds were measured but not heard
- Challenger in real play: whether levels 20 to 30 are now too gentle, whether Legends feel like a fair step up from Elites, and whether leveling twice as fast feels right. Measured with a bot on the open map only: 20 to 50 took 15 minutes of fighting instead of 30, with about 7 falls instead of 21; dungeons were not measured
- Whether 30% as the most a level gap can take away feels right on Casual and Challenger
- The Summoner in real play: whether two wolves feel like enough of a pack at level 1, whether calling every 6s feels like a rhythm or a chore, whether beasts make warnings harder to see, and whether players notice that bolts choose the target. Its 48 sounds were measured but not heard, and its three 3D ultimates have not been judged yet
- The Mage in real play: whether “three bolts, burst” feels like a rhythm from level 1, whether stacks are easy to count in a crowd, whether Blink feels as good as slowing time, and whether 1.5s of freeze is fun without making strong enemies easy. Its 53 sounds were measured but not heard, and its two 3D ultimates have not been judged yet. Cataclyst measures about 5% above its damage target against five enemies
- The 3D class ultimates of the Swordsman and the Archer: the scenes, the impact frames and the destruction are approved. The slow motion and its eleven sounds have not been judged yet, and nothing has been tried on weaker computers
- Morning in real play: its sounds have not been heard yet, its pacing has not been judged, and its quality levels have not been tried on weaker computers (on the development PC it runs at 78 to 109 frames per second)
- The sounds of the items, Snow, Zen’s lines and the true ending have not been heard yet, and neither have the song, the story voices and the memories
- The story in real play: how the last fight feels, whether players find F without help, and whether the memories are the right length
- Drop chances, bond points and scene timings are first values **(proposed)**
- The recorded combat and cutscene sounds were matched to the old ones by measurement only and have not been heard yet; tools/sounds/index.html compares them
- The new menu sounds (portal dive, quill, menu wind) have not been heard yet
- The Patch Notes in real play, above all scrolling with a finger on a real phone
- The new Skills page in real play, on a computer and a real phone (docs/specs/skills-page.md)
- Class Select, Saves, Save Book, Journal, lessons, glossary and the changed windows in real play, on a computer and on a real phone (docs/specs/menu-screens.md, docs/specs/journal-and-ui.md)
- Zen's ultimate on other computers: the 3D scene holds about 180 frames per second at 1.25× size on the development PC, but has not been tried on weaker ones
- tools/ultimates/index.html plays both versions outside the fight; keep it as a viewer or remove it
- Zen's ultimate in real play: how often the meter fills before 25% HP, whether the parry is clear the first time, and how the scene sounds
- Zen's six skills in real play: whether each answer is clear the first time, how hard Collapse is to break as an Archer, and how the 22 new sounds feel
- Zen's new brains in real play: how hard he is for each class, and whether players understand “That side. Again.”
- Kiyo in real play: whether the fourth version (ending, snake sounds, storm, omens, attacks at the shore, leaving in plain sight, its 3D look in ultimates) is frightening and flows, difficulty for each class, whether every sign is clear the first time, how strong poison feels, and all of its sounds, which nobody has heard yet
- The Lucky Clover, Meat Bait and Gate Keys in real play: whether keys and Penta Crystals come too often, whether five guests at the meat are fun or too easy, and how their sounds feel
- Kiyo on a real phone: whether the big signs stay clear under the fingers, and the speed of the 3D ending
- Dungeon bosses in real play: difficulty, fight length, motion and sounds
- Titles and the story gate in real play: title strength, echo difficulty, and whether the hidden hints are clear enough
- Quests in real play: rewards, raid difficulty, how often twists come, and the new sounds
- Dungeon balance, enemy mix and blessings in real play
- Balance of the class upgrades, minor upgrades and ultimates in real play; Zephyr Draw is the strongest first upgrade against a single target
- Tuning pass on every value: stat gains, caps, exp curve, enemy and boss stats, windups, and the gold projectile size and slash range
- Whether difficulty 3 stays the final cap
- Playtest still to do: the bigger maps, biomes and weather, class looks, E casts and ultimates were checked in still frames, and the synthesized sounds were measured but not heard
- Leveling speed has not been tuned for the exp from camp chests
- Not confirmed yet: waypoints, the new Common and Elite deaths on Casual, and where the Apex biomes sit (they change looks only)
- The tutorial, glossary and guide texts have not been proofread
- Some drawing proportions (icon outlines, entities/Player.js) are still in code instead of data/config.js
- **Moonglass (§10.7):** the place and Master Pash, the first boss, are finished. Open: the next boss, whether old bosses join the list, and who built the place

## 16. Phone Version

Approved by the user on December 25, 2026, and started on December 26, 2026. It is the same game for computers, Android and iPhone, played from the Vercel link or installed from it; no app stores. Every new feature must follow the rules below.

**Parts**

1. Installable app, offline play and safe updates (§13, Saving and hosting): built, waiting for the user's test. The download page and the full-screen picture were added on December 28, 2026.
2. Touch controls in play and automatic aiming: built on December 27, 2026, waiting for the user's test on a real phone.
3. Every screen usable by finger: menus, the character screen, the Journal, the world map, saves and typing a name. Built on December 28, 2026, waiting for the user's test on a real phone. The user played it on a phone and found everything too small, so every screen was made bigger the same day.
4. Every text in touch words: lessons, the first-run guide, glossary, skill cards, Moon Scroll and Bandage Notes. Built on December 28, 2026, waiting for the same test.
5. Speed: built on December 28, 2026. Measured only in a slowed-down browser on a computer, not on a real phone yet.

**Rules for new features**

Everything new, whatever it is (class, skill, boss, screen, quest, scene, lesson, tool in the game), must work on a phone before it counts as done. A feature that only works with a mouse or keyboard is not finished.

- Everything can be done with taps, a held finger, a drag or the stick. Anything new that is pressed during play gets a touch button through touchButtons() of its state, and anything that can be left, skipped or closed has something to tap.
- Code in play reads input.play, never the mouse directly, so the attack button and a tap on the screen stay apart. A new skill that is aimed works when tapped and when dragged.
- Every text that names a key or the mouse also needs touch words. data/touchWords.js swaps the common ones by itself; a text that needs its own wording gets a touch entry with standard and simple beside the normal ones. node tools/check.mjs reports any data text that still names a key on a phone.
- Everything in a menu that can be tapped registers its area with TouchTargets while it is drawn. Buttons do it by themselves. A window that covers the screen clears the list first.
- Sizes on a phone: text at least 20 px and buttons at least 64 px high, better 80, because 720 px is only about 7 cm on a phone. The computer keeps its own sizes. A new page fits on one screen without scrolling, with tabs or arrows for what is left over, and follows the rules for pages and windows in §12; use ui/menu/MenuLayout.js for the places. For everything else pick the simplest way that fits:
  - A number that only needs to be bigger goes in PHONE_SIZES in data/phoneSizes.js. systems/PhoneSizes.js writes these over the normal settings once, before the game loads, on phones only.
  - A small window is drawn through Enlarged (ui/Enlarged.js) with a scale in PHONE_SCALE.
  - A layout that differs for every touch screen, not only phones, gets a touch block read through TouchMode.fit().
- Add every new screen to tools/scenes/phone.mjs. `LIST=9 node tools/shot.mjs tools/scenes/phone.mjs <folder> --phone=1280x720x0` reports each text and button that is too small and each text that names a key. A smaller button passes only when a finger landing anywhere in a 60 px square around it still picks it. Run it at 1560x720x90 too.
- New decoration that costs time to draw looks at Smoothness.look and is reduced or left out at the lower levels. Attack warnings, enemies, items and anything else the player must see are never reduced.
- Tests cover the touch way too (tests/touch.test.mjs), and the screenshots are checked at phone size, where 1280 × 720 is shown at about half size.
- Keep the skill icon layout (§12, skill display). It copies the touch controls of Zenless Zone Zero on purpose, so the icons can become the touch buttons.
- Buttons stay big enough for a finger, and text stays readable on a small screen.
- Nothing may work only by hovering, by right-clicking or with a second mouse button. Information shown on hover also needs a way to open it with a tap.
- Effects need a lower quality level for weak devices, and the 2D scenes stay as the backup (§12.1, Cinematics).

**Approved controls**

- **Tap a skill:** it aims by itself.
- **Hold and drag a skill:** the player aims by hand, sees the area, and releases to use it.
- **Who a tap picks:** the enemy the player is fighting, then a boss, then the nearest enemy.
- **Attack button:** one button for both attacks, as on a computer. A tap is a normal attack; holding charges the heavy attack. Holding while the heavy attack is on cooldown repeats normal attacks. Normal attacks aim by themselves.
- **App only:** a phone cannot play in the browser. The link shows a download page instead of the menu.
- **Movement stick:** appears where the left thumb lands and stays there, only on the left side of the screen, opposite the skills on the right.
- **Portrait:** a screen asks to turn the phone, because an iPhone cannot be locked to landscape.
- **Saves:** computer and phone saves stay separate; no transfer code.
- **Icons on the right:** they are the buttons, about twice as big on a phone as on a computer and without key names, with heal above the attack button.
- **Proposed, not decided:** a tap on an area ultimate picks the spot near that enemy that hits the most.

**How it works today**

- The first touch switches the game to touch controls, and moving a mouse switches back (systems/TouchMode.js). Phones start with them. systems/TouchControls.js turns fingers into the same presses the keys make, and ui/TouchHud.js draws the stick and the drag.
- **Download page** (ui/InstallPage.js, texts in data/installText.js): opens instead of the game on an Android phone or tablet and on an iPhone, unless the game was opened from the home screen. The game itself is not loaded behind it.
  - Android: Download opens the phone's own install window. Without one after 4 seconds, the page shows the steps for the browser's menu.
  - iPhone: the page shows the steps for Add to Home Screen, because Apple allows no install button.
  - Inside apps such as Messenger, which cannot install: Android gets an Open in Chrome button, iPhone gets the steps to open Safari.
  - Only a release (tools/release.mjs) shows it, so Live Server still opens the game on a phone for testing.
- **Full-screen picture** (systems/ScreenFit.js): in the installed app on a phone, the picture gets as wide as the screen, from 1280 up to 1600 (`canvas.widest`) at the same height of 720. The player sees more of the world to the sides; nothing is stretched. Browsers and computers keep 1280 × 720.
  - The size is chosen once, before the game loads, so it is safe to read CONFIG.canvas.width anywhere, but never write 1280 or 640 for the screen in code. Use ScreenFit.middle, ScreenFit.side (the extra width on each side) and ScreenFit.fill().
  - Buttons and readouts at the left and right edges stay clear of the camera notch: they start from ScreenFit.edge and ScreenFit.right.
  - Zen's room and the lesson rooms stay 1280 wide in the middle, with their scenery around them.
  - `node tools/shot.mjs <scenario> <folder> --phone=1560x720x90` takes pictures at a phone's width, height and notch.
- **Moonglass:** the fight timer stands at the top left beside the notch, the hand button looks into the water, a swipe or the arrows change the boss, and every button in the list, the result and the pause menu is at least 76 px high (the close button 64 px).
- **Closer camera** (systems/PlayView.js, numbers in PHONE_VIEW in data/phoneSizes.js): on phones only, characters and enemies are drawn 1.4 times bigger on the map and in dungeons, and up to 1.25 times in Zen's room.
  - The view steps back, to no less than 1.1 (1.0 in Zen's room), while the target being fought, an attacking enemy or a boss would be outside it, and comes closer again a moment after they are near. In Zen's room it also looks at the middle between the player and Zen, and shows the whole room during his skills and ultimate.
  - Lessons keep the normal distance, because their panel covers part of the screen.
  - Scenes and zoom effects start from and return to `camera.restZoom`; never set the zoom back to 1 in code.
  - Names and signs in the world are part of the enlarged picture, so their phone sizes are smaller than the text rule and end up readable.
- **Stick:** starts anywhere on the left half and stays where the thumb landed. Dragging moves only the knob, up to the edge of the ring. It walks in any direction at full speed.
- **Drag:** pulling a finger from the attack, E or Q button aims by hand, farther for a longer drag. Moving back to the middle of the button aims by itself again.
- **Heavy attack without a drag:** goes at the target for every class. With no target it goes where the player last walked.
- **Tap an enemy:** makes it the target. Tapping the ground never attacks.
- **Hand button:** appears when F would do something: talk, sit down, or put the weapon down.
- **Pause button:** the first of the three buttons at the top right (Pause, Character, Journal), which are bigger on a phone. In a lesson it leaves the lesson, as Esc does.
- **Scenes:** a tap in the bottom right corner skips. Against World's End a tap anywhere parries. In memories the stick walks and a tap acts.
- **Upright phone:** the game pauses, goes silent and asks to turn the phone.
- **Menus:** a tap counts when the finger lifts, and lands on the nearest button within 30 px. A swipe does what the arrow keys do: it turns pages, parts and lists. Nothing scrolls, except the Patch Notes, which follow the finger (`input.dragged`).
- **Zoom:** two fingers enlarge any menu page up to 3 times, drawn sharper while enlarged. On the world map they zoom the map, and one finger moves it.
- **Typing a name:** a tap on the field opens the phone's keyboard.
- **Bigger layouts:** every screen has its own phone size. A tap anywhere on a switch's row flips it.
  - **Character screen:** the same design as on a computer (§12), with bigger text and buttons that keep clear of the notch.
  - **Class Select, Saves, Save Book, Journal, lessons and glossary:** exactly the computer's design (§12), all on one screen without scrolling. The lists and buttons only move out to the edges on a wider phone and keep clear of the notch.
  - **Lessons:** the panel leaves out the key picture and shows the progress in its top corner, so the training targets stay visible.
- **Stick inside Nowhere to Run:** gray, like the dash and guard buttons, because the Assassin only moves there with their attacks. The attack and skill buttons light up when they continue a row.
- **Stick in scenes:** hidden together with the other readouts while an ultimate or story scene plays.
- **Lessons:** key pictures show the button's name instead, and the real button glows.
- **First-run tips:** the card is 500 px wide on a phone, so it always fits beside the player or the button it explains, even on a 16:9 screen.
- **Speed:** systems/Smoothness.js counts frames during play. Below 48 per second for 2.5 seconds it lowers the effects by one level; the levels are in data/smooth.js. It works on computers too. This is the Auto choice of Graphics quality (§12); High, Medium and Low hold one level.
  - **Medium:** no cloud shadows, floating leaves or water glitter, half the rain, snow and grass, 60% of the sparks, and a minimap that is redrawn 15 times per second.
  - **Low:** a quarter of the grass, a third of the rain, snow and sparks, a minimap redrawn 10 times per second, and a picture at 75% size.
  - After 60 smooth seconds it tries one level higher, once. If the lowest level does not help by at least 10%, such as on a phone that limits itself to 30 frames, all effects come back.
- **Less work at every quality level**, the way open world games do it:
  - Enemies within 850 px of the player think at the full rate. Up to 1200 px they take turns, a quarter of them each update, and beyond that they think twice per second. The skipped time is added, so their timers stay right (AI_LOD in data/enemies.js, systems/AiLodSystem.js).
  - On the map, calm enemies and ground items outside the view are not drawn. An attacking enemy is always drawn.
  - Items that lie close together join into one, checked 4 times per second.
  - At most 240 sparks exist at once; the oldest go first.
  - The minimap and the map's ground are painted once and reused.
- **Frame rate** (systems/FrameRate.js, §12): the picture has its own limit, apart from the 60 updates per second of the game. Below that, systems/StepClock.js evens out small timing errors of the browser, so each picture shows the same amount of movement.
- The game never draws the same picture twice, which saves battery. While another window is in front it draws 15 times per second, and nothing at all in a hidden tab.
- While the game is paused, the world behind the menu is painted once and refreshed 4 times per second (render/StillWorld.js).
- Anything that eases while it is drawn, instead of in an update, uses FrameRate.eased() or FrameRate.ticks, or it would run at a different speed at every frame rate.
- An entity with parts at places of their own in the world is drawn through Glide.rigid(), so its parts stay together between two updates.
- Seeing around rocks skips every rock outside the line's own box, and the grid lookups use plain numbers, so big fights cost about a third of what they did.
- 3D scenes that run too slowly switch to 2D by themselves (§12.1, Cinematics).
- Every class has a target lock that picks and keeps an enemy in the order above (§6.5). On a phone, dragging replaces the mouse.
- An ultimate locks in every enemy inside its area when Q is pressed and hits them all equally, with no priority. With nobody in the area it does not fire and keeps its charge.

| Ultimate | Area | A quick press with the cursor away from the enemies |
| --- | --- | --- |
| World Splitter | 360 px around the player | Still hits, because aim does not matter |
| Last Dawn | 330 px around the marked enemy, up to 350 px away | Hits the marked enemy; with nobody marked it follows the cursor |
| Eye of the Storm | 360 px around the marked enemy, up to 350 px away | Hits the marked enemy; with nobody marked it follows the cursor |
| Zero Star | 1100 × 150 px line toward the marked enemy | Hits the marked enemy; with nobody marked it follows the cursor |
| The Great Hunt | 900 × 260 px lane toward the marked enemy | Hits the marked enemy; with nobody marked it follows the cursor |
| Falling Mountain | 340 px around the marked enemy, 215 to 350 px away | Hits the marked enemy; with nobody marked it follows the cursor |
| Cinderfall | 340 px around the marked enemy, 215 to 350 px away | Hits the marked enemy; with nobody marked it follows the cursor |
| Stillwater | 760 × 340 px lane toward the marked enemy | Hits the marked enemy; with nobody marked it follows the cursor |
| One Heart | 340 px around the player | Still hits, because aim does not matter |
| Moonless Night | 420 px around the player | Still hits, because aim does not matter |
| Agony Divine | Himself, with an enemy within 700 px | Still works, because aim does not matter |
| Nowhere to Run | 420 px around the player, with an enemy within 340 px | Still works, because aim does not matter |

- **Summoner:** a quick press on Rush already picks its spot with the same order; Call lands on the target when tapped or held without a drag. Trade Places needs no aim.
- **Mage:** a quick press on Wildfire or Undertow already picks its spot with the same order; the heavy attack lands on the target when held without a drag. Blink needs no aim.
- **Reaper:** already aims by himself with his target lock, in the order above. Tapping an enemy switches it. Hook, Drink and Agony Divine need no aim.
- **Assassin:** aims by themselves with the target lock, like the Reaper; tapping an enemy switches it, and dragging the attack button picks a direction when nobody is marked. Chain Guard and Nowhere to Run need no aim.
- **Ronin:** holding the attack button chooses the phase, as on a computer, and dragging aims. Proposed, not built: a tap that charges to the highest phase the moon allows by itself. Flicker goes toward the chosen enemy. The Moon Scroll already works with taps only.

**Where to build it:** `aim()` in `entities/ultimates/Ultimate.js` and `aimPoint` and `aimAngle` in `entities/Player.js` decide where everything goes. entities/TouchAim.js gives them the point a finger aims at.

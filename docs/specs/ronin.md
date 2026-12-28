# Spec: Ronin

Status: approved by the user on 2026-12-25, including the 50% rule for groups, and built in full. Moon Scroll chapters belong to each save. Not played by hand yet; what to judge is in §17. If this spec and the game differ, `docs/GDD.md` §4 and §12.3 are right.

- **Agreed** marks what the user decided or approved. Everything else is proposed.
- Damage is counted in normal hits: ×1 is one plain hit of a class with the same damage stat.
- Comparisons with other classes are only for this spec, never for game texts.

## 1. The idea

A katana fighter who turns good timing into moonlight. Precise play fills a small moon, and one great draw spends it on everything in sight.

**Agreed**
- Katana, high mobility, inspired by how Miyabi plays, with a very high skill ceiling.
- One straight path: one class per step and one final class.
- Damage compared with a normal class: about 90% played badly, 100 to 110% played decently, 120 to 130% mastered.
- Only red and gold hits cost moon.
- Space cuts through the attacker.
- Moon theme in ink black, silver and pale violet.
- Very large attack areas.
- Space has a normal and a perfect parry, each with its own text and stun. The perfect one is the last 0.15s.
- Animations and sounds far above the current classes (§7, §9, §16).
- Outside a run, nothing shows what makes the class strong (§10). A hidden guide inside the game teaches it (§11).

## 2. The moon

The moon holds 6 points and shows three phases: **crescent** (2), **half** (4) and **full** (6). It hangs behind the player's shoulder and must stay readable without covering warnings or bars.

| Event | Moon |
| --- | --- |
| Fourth cut of the combo hits | +1, however many enemies it hits |
| Perfect dodge of a red or gold attack | +2 |
| Space against gold | +2 for a parry, +4 for a perfect parry (§3) |
| Hit by red | −2 (one phase) |
| Hit by gold | Emptied |
| Hit by a normal or blue attack | No change |

- The combo has to fill the moon as well, because Commons never use red or gold attacks and Elites never use gold.
- The moon does not fade with time. It is part of the saved moment and empties on death.

## 3. The base class

| Key | What it does |
| --- | --- |
| Left mouse | **Four cuts**, one every 0.5s: ×0.65, ×0.65, ×0.65, ×1. Each steps 18 px forward and stops at an enemy's edge. The combo restarts after a pause of 1.2s |
| Hold and release | **Moon Draw:** spends moon on one wide slash, see below |
| Space | **Parry:** cuts through a gold attacker and ends behind them |
| Right mouse | The normal dash. After a perfect dodge, the next attack within 1s is a **dash cut:** a lunge of up to 200 px for ×1 that keeps the combo going |

### Moon Draw

| Phase spent | Charge | Damage | Area |
| --- | --- | --- | --- |
| None | 0.5s | ×0.6 | 150 px, 120° |
| Crescent (2) | 0.5s | ×2.3 | 180 px, 180° |
| Half (4) | 0.75s | ×4.2 | 250 px, 200° |
| Full (6) | 1s | ×6 | 340 px, 240° |

- There is no cooldown; the moon is the limit. Holding climbs through the phases the player owns, and releasing spends the one reached.
- While charging, the player moves at 0.3× speed instead of the usual 0.6×. Dashing keeps the charge, as for every class, so a skilled player can dodge in the middle of a draw.
- 0.35s recovery after the slash, 0.4s after a half moon and 0.5s after a full one. It stops at nothing, but it is one slash and hits each enemy once.
- Any phase breaks a blue attack like a heavy does. A draw without moon counts as a normal hit.

### Parry and perfect parry

| | Parry | Perfect parry |
| --- | --- | --- |
| Space pressed before the hit | 0.35s to 0.15s | The last 0.15s |
| Text above the player | **Parry!** in gold | **Perfect parry!** larger, in silver, with a crescent |
| Stun | 0.6s | 1.0s |
| Moon | +2 | +4 |
| Damage | ×1 | ×1 |

- Only one of the two texts ever shows. Which one is decided by the time of the key press, measured on the attacker's clock like every parry. A press exactly 0.15s before the hit counts as perfect.
- Both stun bosses and Zen for their full time, like the Swordsman's parry. Both refund 1 dash charge and give 0.4s of invincibility.
- If a rock or the map edge is behind the attacker, the player ends beside them.
- Against a gold projectile, the player cuts it in two and steps 60 px forward. The one who fired it is stunned.

### Stats

| What | Value |
| --- | --- |
| Class id (saved, never changes) | `katana` |
| Range | 130 px, 140°; the fourth cut reaches 150 px all around |
| Damage, HP, defense | ×1, ×0.85, ×0.85 |
| Move speed | 215, the fastest class |

### Large areas, fair damage

The main target takes full damage from cuts and Moon Draw; **every other enemy takes 50%**. The main target is the one closest to the aim line. The class then reaches more enemies than any other without also dealing the most damage to groups. The ultimate hits everyone equally.

## 4. The path

| Level | Class | What it gives |
| --- | --- | --- |
| 20 | **Duelist** | **Unbroken (passive):** each perfect dodge, parry or perfect parry gives +3% damage, up to 5 times. Only a red or gold hit resets it, and it fades after 15s without a new one |
| 50 | **Blademaster** | **Flicker (E, 14s):** blinks up to 260 px toward the cursor and cuts everyone in a 120 px wide lane for ×2. 0.25s invincible. Slipping through a red or gold hit counts as a perfect dodge and resets the cooldown |
| 75 | **Kensei** | **Moonless Night (Q):** ×10 to everyone within 420 px. Afterwards the moon is full |

| Minor | Level | Change |
| --- | --- | --- |
| Calm Breath | 30 | Unbroken +3% → +4% each |
| Bright Moon | 40 | Full Moon Draw ×6 → ×6.6 |
| Long Shadow | 60 | Flicker 260 → 330 px |
| Clean Cut | 70 | Flicker ×2 → ×2.5 |

- **No path switching:** there is no other path, so the switch button and its text do not appear for this class.
- **Largest circle in the game:** the other round ultimates reach 330 to 360 px.
- E holds the fight still for 0.42s like every class skill. The blink comes right after, so the timing against a closing ring stays fair.

## 5. Balance

Measured in the real game with `node tools/balance.mjs levels`, as a percentage of the average of the other classes played equally well. A red or gold attack comes every 6s.

| Build | One enemy: badly | Decently | Mastered | Group of five: badly | Decently | Mastered |
| --- | --- | --- | --- | --- | --- | --- |
| Ronin | 96% | 108% | 120% | 106% | 120% | 135% |
| Duelist | 87% | 101% | 120% | 99% | 114% | 135% |
| Duelist, 2 minors | 84% | 99% | 124% | 96% | 112% | 142% |
| Blademaster | 89% | 102% | 122% | 97% | 110% | 132% |
| Blademaster, 4 minors | 87% | 101% | 128% | 94% | 109% | 139% |
| Kensei, 4 minors | 90% | 96% | 131% | 100% | 114% | 140% |

- Against one enemy the average is 89%, 101% and 124%, which meets the goal of 90%, 100 to 110% and 120 to 130%.
- Groups are above the goal. Lowering the share for other enemies from 50% to 45% would fix that, but 50% is what was approved.

### The first model

This came before the class was built, from a quick model and not the real game. It plays a red or gold attack every 6s. "Normal class" is about the average of the current builds in `tools/balance.mjs`.

| Build | Normal class | Played badly | Decently | Mastered |
| --- | --- | --- | --- | --- |
| Ronin | 1.66 | 1.57 (95%) | 1.80 (109%) | 1.99 (120%) |
| Duelist | 1.86 | 1.62 (87%) | 1.98 (106%) | 2.28 (122%) |
| Duelist, 2 minors | 1.94 | 1.63 (84%) | 2.08 (107%) | 2.46 (127%) |
| Blademaster, 2 minors | 2.09 | 1.76 (84%) | 2.22 (106%) | 2.65 (127%) |
| Kensei, 4 minors | 2.48 | 2.22 (89%) | 2.73 (110%) | 3.18 (128%) |

- **Badly:** often drops the combo, spends the moon early, answers 1 of 4 attacks. **Decently:** answers 6 of 10. **Mastered:** answers 95%, mostly perfectly, and always waits for a full moon.
- The middle steps are a little under 90% when played badly. This gets tuned in the real game.
- Five enemies standing together: about 5.4 for a decent Ronin and 9 for a Kensei. The Swordsman deals 4.9, and the current final classes 5.9 to 9.6.
- `tools/balance.mjs` stands still and never misses, so it needs these three skill levels before it can measure this class.
- **This breaks a blueprint rule on purpose:** a mastered Kensei goes above the 2.1 to 2.9 range.

## 6. Looks

**Weapon:** a slim, slightly curved katana with a sheath at the hip. It returns to the sheath when the player rests, and every Moon Draw starts from it. Swings leave thin silver crescents with a violet edge. Nothing on the class is red, gold or blue, so it cannot be mistaken for a warning.

| Step | Body color | Look |
| --- | --- | --- |
| Ronin | Violet `#6b5fb0` | Straw hat, short torn scarf |
| Duelist | Lavender `#a99be0` | High ponytail, long scarf, dark sheath |
| Blademaster | Ink `#241f3d` | Half cape, silver shoulder plate, crescent hairpin |
| Kensei | Pale lilac `#d9c8ff` | A broken moon ring behind the back, two long trailing ribbons, a blade of moonlight |

## 7. Animation

**Agreed:** the animations and sounds must be far above everything the game has now. Nothing is shown to the user until it passes §16.

### What makes it different

1. **Stillness, one cut, stillness.** The hero is calm, the cut takes almost no time, and the pose after it is held. Speed is felt through the contrast, not through more effects.
2. **The sheath leads.** As in real iaido, the draw pulls the sheath back while the blade leaves it, the blade is flicked clean after a finisher, and it slides home while the hero stays alert. The current weapons only swing.
3. **The whole body cuts.** Feet, hips, shoulders, hands and blade start one after the other. Hat, scarf, ribbons and sheath cord hang on springs, so they lag, overshoot and settle on their own.
4. **The world answers.** Grass bends away from a cut, water parts, snow and sand keep a thin line for a moment.
5. **Loud is rare.** Cuts happen twice a second and stay light. Only a full Moon Draw, a perfect parry and the ultimate get the big treatment.

### How a slash is built

| Layer | What it is | Lasts |
| --- | --- | --- |
| Smear | The blade stretched along its path, in one drawn frame | 1 to 2 ticks |
| Edge | A hair-thin white line, brightest at the tip | 0.05s |
| Body | A silver crescent with a violet rim that tears open from its tail | 0.18s |
| Thread | A fine line of light that stays hanging in the air | 0.3s |
| Dust | A few moon-colored flakes, thrown along the cut and never outward in a ring | 0.4s |
| Ground | Grass, water, snow or sand reacting under the path | up to 0.8s |

The shape of the tear comes from a seeded random, so it looks drawn by hand and never like a smooth gradient.

**Cut enemies:** a thin line crosses the body, the two halves slip 4 px apart, then close. On a kill they keep sliding and dissolve into moonlight. Bodies are simple shapes, so there is no blood. Bosses only show the line.

### Each action has its own motion

| Action | Motion | Key times |
| --- | --- | --- |
| **Rest** | Slow breathing, thumb on the guard, scarf moving with the weather. After 2s without a fight the blade goes home with a click | |
| **Cut 1** | Drawn from the sheath, low to high | Hits at 0.07s, holds 0.05s |
| **Cut 2** | Wrists turn over, level cut back | The same |
| **Cut 3** | Step through, falling diagonal, shoulder toward the enemy | The same |
| **Cut 4** | Low full turn with a ring that coils outward, scarf drawing a circle, then a flick of the blade | Hits at 0.1s, holds 0.1s |
| **Moon Draw, charging** | Blade home, body sinks, the moon slides behind the hero. Each phase is one push of the thumb and a sliver more blade. The ground around darkens slightly, warnings never do | 0.5 / 0.75 / 1s |
| **Moon Draw, release** | One tick: the hero is already in the end pose and a single line crosses the whole area. Freeze. Then the line opens into the crescent | Freeze 0.05 / 0.08 / 0.12s |
| **Perfect dodge** | A moonlit outline stays behind and takes the hit | |
| **Dash cut** | Body becomes a streak, blade trailing; ends in a low slide | 0.12s |
| **Parry** | Blade meets the attack, hero slides along it and past the enemy | Freeze 0.12s |
| **Perfect parry** | Sound and color drop away for a moment. The hero stands behind the enemy, back turned. The line on the enemy opens a beat later | Freeze 0.2s |
| **Unbroken** | One thread of light on the blade for each step, up to five. All snap at once when it is lost | |
| **Flicker** | The hero folds into a vertical line and unfolds at the end, with a few pale copies in between; a strip of night sky opens along the path. With an enemy at the cursor, it ends right behind them | 0.1s |
| **Moon lost** | The moon cracks and the lost phase falls as dust | |

- **The hit always lands on time.** Damage and controls follow the first contact. The delayed opening is only drawn, so nothing feels slow.
- **Interrupting:** dash and parry can break into every settling pose, and the pose blends out instead of jumping.
- **Comfort:** at most 3 full flashes in any second, camera shake under 0.2s, and Shake and Flashes in Settings apply to all of it.
- **Clarity:** effects are drawn below red, gold and blue warnings.

## 8. Moonless Night

2D in 3.45s and 3D at Morning grade, at most twice as long, both following the blueprint.

| Beat | What happens |
| --- | --- |
| Close-up | The hand rests on the sheathed blade, and the moon behind the hero goes dark |
| Mark in the impact frames | A thin crescent cut in two |
| Strikes | The hero vanishes; single cuts cross the ground one by one |
| Slow motion | The hero stands with their back to the enemies and slides the blade home. The cuts hang in the air as hairlines of light |
| The huge hit | The guard clicks against the sheath, and every cut opens at once |
| Scar on the ground | A wide crescent crossed by fine cuts |

## 9. Sounds

The class's material is **thin steel and silence**. Sound carries half of the feeling, so it is designed together with the motion and not added afterwards.

| Action | Sound |
| --- | --- |
| Cuts 1 to 3 | A short, dry air cut and a trace of steel. Each has at least 4 takes and never repeats the last one |
| Cut 4 | Longer and lower, then the soft flick of the blade |
| Hits | A clean slice, different on body, armor, stone and ice. No clang unless something is blocked |
| Moon | Soft glass in the game's own scale: crescent D, half A, full the D above, with a quiet shimmer while full |
| Charging | A wooden click of the thumb for each phase. The surroundings get quieter with every one |
| Moon Draw | Steel leaving the sheath, a gap of nothing during the freeze, then the cut opens with bass that grows with the phase |
| Parry | Steel sliding along steel |
| Perfect parry | The world is muffled, one pure ring, then the cut |
| Dash cut, Flicker | Air pulled in, then one thin cut |
| Unbroken | One string note higher for each step; all of them snap when lost |
| Moon lost | A dull crack and falling glass dust |
| Blade going home | A long soft slide and a wooden click, the class's signature |
| Moonless Night | Near-silence, the click, then deep bass and tearing steel |

- **Real recordings first:** drawing, sheathing and swinging of a real blade, free to use and listed in `CREDITS.md`. Synthesized sound only adds bass, glass and space.
- **Layers:** two for a cut, three for a parry, up to five for a full Moon Draw. Big moments win by contrast, not by being louder than red, gold and blue warnings.
- No drum-like sounds.

## 10. What the game does not say

**Agreed:** outside a run, nothing tells what makes this class strong, and nothing shows that something is left out.

| Place | What it shows |
| --- | --- |
| **Class Select** | The same card as every class: role, two sentences, weapon, range, Space skill, stats, names and looks of the path. All of it is true and ordinary. No moon, no "???", no lock, no "hard class" label |
| **Lessons in the menu** | The class button simply does not include the Ronin |
| **Lessons opened during a Ronin run** | The general lessons with plain wording. Lesson 9 is left out of the list |
| **Glossary, loading tips, menu scenes** | No entry or hint about the moon |
| **First-run guide** | Its normal cards with plain wording: attack, heavy attack, dash, red, gold |
| **Skills page in the book** | Short, plain cards with basic numbers. Damage by phase, moon points and the perfect window are only in the Moon Scroll |
| **Class page** | Each upgrade says in one sentence what it gives, so nobody spends crystals blindly |

- A test makes sure words such as moon, crescent and Unbroken never appear in any of the places outside a run.

## 11. The Moon Scroll

**Agreed:** a hidden guide inside the game that teaches this class slowly as skills unlock. It is separate from the normal guide, permanent, and can be read as often as the player likes.

### Finding it

The first time a fourth cut hits, a pale page drifts out of the sheath and settles. A new ribbon then appears in the character book, only in Ronin runs. Nothing before that moment hints at it. It cannot be missed or lost: the page goes into the book whether or not the player opens it.

### Chapters

| Chapter | Opens when | Teaches |
| --- | --- | --- |
| 1. Four Cuts | The first fourth cut hits | The combo, its rhythm, and that the last cut fills the moon |
| 2. The Moon | The first crescent | Phases, and spending them with Moon Draw |
| 3. Patience | The first full moon | When crescent, half and full are worth it; dashing while charging |
| 4. Red | The first red attack faced | Perfect dodge, +2, and the dash cut |
| 5. Gold | The first gold attack faced | Parry and perfect parry: 0.35s and 0.15s, what each gives |
| 6. Losing Light | The first time moon is lost | What costs moon and what does not |
| 7. Unbroken | Level 20 upgrade | Keeping the chain alive |
| 8. Flicker | Level 50 upgrade | Slipping through a hit to reset it |
| 9. Moonless Night | Level 75 upgrade | When to use it, and the full moon it leaves behind |
| 10. One Breath | A full Moon Draw, a perfect dodge and a perfect parry in one fight, as a Kensei | How everything links into one flow |

Minor upgrades add a line to the chapter they change.

### Reading it

- **One idea per page:** a small moving drawing of the technique, a timing bar where timing matters, and at most two sentences.
- **Practice:** each chapter has a small goal, for example three perfect dodges, that ticks itself off in normal fights. It gives no reward, only a silver mark on the page.
- **Training yard:** outside of combat, a button opens the practice room with a dummy that uses exactly the attack the chapter is about. Leaving returns to the same moment of the run.
- **Never in the way:** a new chapter shows only a soft glow on the book and one quiet note. It never pauses a fight and never opens by itself.
- **Unread chapters** keep a small dot on the ribbon. Chapters that are not open yet are not listed.
- Every text has a standard and a simple version.

### Rules

- It has its own texts, its own saved progress and its own look: dark indigo paper with silver ink, instead of the normal guide's parchment.
- Skipping the normal guide does not touch it.
- Progress belongs to the save slot. Falling, losing levels and beating Zen never remove a chapter.

## 12. Texts outside a run

| | Standard | Simple |
| --- | --- | --- |
| **Role** | Swift close-range fighter | Fast up close |
| **Class** | Stays close, moves fast and strikes in short chains. Low HP and defense. | Fight up close and keep moving. You get hurt easily. |
| **Path role** | Way of the blade | The sword path |
| **Path** | Grows quicker and sharper with every step. | You get faster and stronger. |
| **Space** | Parry: deals damage on success | |

## 13. Phone version

Follows GDD §16. A tap on Moon Draw charges to the highest phase owned and aims by itself; holding chooses the phase, and dragging aims. Flicker goes toward the chosen enemy. Moonless Night needs no aim. The Moon Scroll works with taps only.

## 14. What changes in the code

- **Class Select:** three cards fill the screen, so a fourth needs pages.
- **One path:** the Class page places one path on each side and always offers a switch. Both need a version for a single path in the middle, and so does the Class Select card.
- **Heavy attack:** `HeavyCharge` expects a cooldown and one charge time. It needs a version that is limited by the moon.
- **Body:** the player is drawn as a round body with a weapon. The Ronin needs poses, feet and hands, and spring-driven cloth, in files of its own.
- **Slashes:** `SlashTrail` draws smooth arcs only. The layered slash is a new effect.
- **Moon Scroll:** a book tab that only one class has, a data file for its chapters and a saved record separate from `GuideRecord`.
- **Hiding:** a class setting that keeps it out of the menu lessons.
- Everything else in blueprint §8. The blueprint also gets the one-path option and the hidden guide.

## 15. Order of work

The plan was one part at a time. The user then asked for all of them in one go, and all are done.

1. **Room for the class:** Class Select pages, the one-path layout and three skill levels in the balance tool. The current classes play exactly as before.
2. **Move lab:** a tool page that plays every base move at full, half and frame-by-frame speed, with sound, beside a current class. The four cuts, Moon Draw, parry and perfect parry are made here first. **The user judges the quality here, before the class exists in the game.**
3. **Base Ronin:** the moves in the real game, moon, plain texts and Zen fight. **Playable here.**
4. **Moon Scroll:** the tab, chapters 1 to 6 and the training yard.
5. **Duelist:** Unbroken, look, minors 1 and 2, chapter 7.
6. **Blademaster:** Flicker, cast animation, look, minors 3 and 4, chapter 8.
7. **Kensei:** look, rules, the 2D ultimate, chapters 9 and 10.
8. **3D ultimate:** Moonless Night.
9. **Balance and bug hunt.**

## 16. Before any animation or sound is shown to the user

- At least three clearly different versions of each big move were made, compared, and only the best one kept.
- Every tick was looked at as a strip of pictures. Each single picture has a readable pose and silhouette.
- It was compared side by side with the Swordsman's version of the same action. If it is not clearly better, it is redone.
- It reads with the sound off, and the sound alone tells which move it was.
- It was checked in real fights: many enemies, rocks, every biome, HUD, damage numbers and all warnings, with nothing important covered.
- It stays smooth with 20 enemies on screen, and flashes and loudness were measured.
- Every sound was measured for loudness, clicks and repetition. How it *feels* can only be judged by the user, and the reply says so.

## 17. To judge while playing

- Whether filling the moon with the combo alone feels too slow against Commons.
- Whether waiting for a full moon is always right, or crescent and half have their moments.
- Whether 0.15s for a perfect parry is hard but fair.
- Whether losing the moon stings without making the player give up the fight.
- Whether players find and open the Moon Scroll without being told.

## 18. Research

- Iaido's draw, blade flick and sheathing: [Iai](https://www.wikipedia.com/wiki/Iai), [The Collector](https://www.thecollector.com/iaijutsu-sword-drawing-art-samurai/), [Shibui Swords](https://shibuiswords.com/iaido-budo.htm)
- Smears, usually one frame: [Prolific Studio](https://prolificstudio.co/blog/smear-frames/), [Game Developer](https://www.gamedeveloper.com/game-platforms/12-principles-for-game-animation)
- Real blades recorded for games: [Ghost of Tsushima](https://www.gamespot.com/articles/ghost-of-tsushima-sound-team-breaks-down-the-games/1100-6480186/), [Onimusha](https://www.pcgamer.com/games/action/a-special-weapon-was-forged-to-create-onimusha-way-of-the-swords-brutal-blade-sound-effects-we-wanted-that-very-raw-kind-of-rough-feel/)
- Layering weapon sounds: [Splice](https://splice.com/blog/design-weapon-sound-video-games/)
- Miyabi's charged attack, which spends 2 points per level over three levels: [Prydwen](https://prydwen.gg/zenless/characters/miyabi), [Icy Veins](https://www.icy-veins.com/zenless-zone-zero/hoshimi-miyabi-guide-best-builds). No frame-by-frame breakdown was found, so part 2 starts with a closer study of footage and animator talks.

## 19. Second round: agreed and built on 2026-12-25

Where this section differs from the ones above, this section wins.

### Moon

| Source | Moon |
| --- | --- |
| The 3rd cut hits at least one enemy (new) | +1 |
| The 4th cut hits at least one enemy | +1 |
| Flicker hits at least one enemy (new), once per use | +2 |
| Perfect dodge of a red or gold attack, by dash or Flicker | +2 |
| Parry, perfect parry | +2, +4 |
| Moonless Night | Full |

Losses and costs stay the same.

### Unbroken
A red hit takes 1 stack and a gold hit takes 3, instead of all of them.

### New passives, all at level 20 with Unbroken
- **Zanshin:** 0.25s before the main enemy starts an attack, a glint in the attack's color crosses its face, a line of light runs from the sheath toward it, and the sword guard clicks softly. One enemy at a time: the one about to attack first, or the aimed one if two are close. Normal attacks glint faintly in white. **A feint shows no glint.** Bosses decide inside their pauses; other sensed enemies start 0.25s later but keep moving. Warnings and parry timing stay the same. It works on Zen's normal attacks and combos on every difficulty, not on his Apex skills or ultimate.
- **Unseen:** enemies other than bosses never notice the player until he attacks. The struck enemy and any within 300 px join the fight, and forget him after walking home. It also works in dungeons. Quest enemies that come in waves or attack someone else still attack.
- **Falling Petal:** a normal, red or gold hit that would land during a Moon Draw charge is dodged by itself, without damage, a dash charge or losing the charge. At most 2 for every charge. It gives no moon, no Unbroken stack and no Flicker reset, and does not work against Zen's ultimate.

Each one has its own Moon Scroll chapter: Zanshin opens with the first attack sensed, Unseen after Unbroken, Falling Petal with the first petal that falls. None is mentioned on Class Select.

### Flicker: a mini ultimate, 1.7s
The game clock stops throughout. Range, damage and the 14s cooldown stay the same.

| Time | Part |
| --- | --- |
| 0 to 0.4s | **Cast:** like the other skill casts but richer. The moon closes behind him, the cloth goes still, the thumb clicks the guard |
| 0.4 to 0.95s | **Slow motion, 0.55s:** the draw begins. The camera pushes in, and blade, cloth, dust and enemies creep forward while the sound sinks. Light runs along the blade, then everything snaps to full speed |
| 0.95 to 1.4s | **Cut:** the world turns to ink, he vanishes, and moonlit copies cross the lane, one cut each |
| 1.4 to 1.7s | **Silence:** he stands behind them, the blade slides home, and every cut opens at once with the damage |

**2D and 3D:** both have the same beats and timing, and the Cinematics setting chooses.
- **3D:** starts from the game's own view. The camera swoops down to behind his shoulder, the real enemies stand where they are, and in the silence the camera is back in the normal view before the cuts open. No impact frames and no breaking ground; those stay with Moonless Night.
- **2D:** also plays when 3D is missing, not ready or fails.
- **Used again within 5s:** a 0.8s version with 0.2s of slow motion, always in 2D.
- **If 3D gets tiring:** `solid: false` in FLICKER_SCENE (data/katana/flicker.js) makes it always 2D. The slow motion is `full.slow` in the same place.

### Parry sound
The Swordsman's parry sound on contact, then the Ronin's slice, instead of the Ronin's clash. A perfect parry keeps its quiet, ring and late slice after that hit.

### Class Select
A plain round body with only a katana, as simple as the other classes. The detailed look starts in the run. The card names only drawbacks, all of them true:
- **Role:** Close-range fighter
- **Text:** Has to stay close to deal damage. Low HP and defense leave little room for mistakes.
- **Path:** One path, with no other to switch to.

### Balance
More moon would have made the class too strong, so Moon Draw became weaker and other enemies take less:

| | Before | Now |
| --- | --- | --- |
| Crescent | ×2.3 | ×1.85 |
| Half | ×4.2 | ×2.75 |
| Full | ×6 | ×5.3 |
| Full with Bright Moon | ×6.6 | ×6 |
| Enemies other than the main target (cuts and Moon Draw) | 50% | 45% |

Measured in the finished game, as a share of the other classes' damage:

| | Badly | Decently | Mastered |
| --- | --- | --- | --- |
| Target, one enemy | 90% | 100 to 110% | 120 to 130% |
| One enemy | 86% | 109% | 129% |
| Five enemies | 94% | 116% | 138% |
| Kensei, one enemy | 89% | 115% | 136% |
| Kensei, five enemies | 102% | 120% | 147% |

The bots cannot measure Unseen, Zanshin or the second petal. If charging feels too safe, one petal per charge is the first thing to try.

## 20. Third round: agreed and built on 2026-12-27

- **Full moon cues:** a ring over the ground, a pool of light, a glowing blade, brighter cuts, a sword ring and a quiet bell on each cut.
- **Flicker:** ×2.2 (Clean Cut ×2.8), cooldown 10s, shown as five small cuts and one big one. Slipping through a red or gold hit gives 2 extra uses within 3s; another slip adds nothing. Every use keeps its +2 moon.
- **Balance:** a mastered Ronin now measures 178% against one enemy at Blademaster with all minors (137% before), above the 120 to 130% agreed in §1. Reined in the same day, see below.
- **Fourth round, agreed and built on 2026-12-27:** Moon Draw charges in 0.35 / 0.35 / 0.6 / 0.85s; a full one deals ×4.5 (×5 with Bright Moon). Flicker recovers in 14s, extra uses deal half damage, and enemies other than the one closest to the cursor take 45%. A mastered Blademaster with all minors now measures 138% against one enemy and 140% against five, a Kensei 139% and 130%.
- **Fifth round, agreed and built on 2026-12-28:** a normal Flicker deals half (×1.1, Clean Cut ×1.4). Slipping through a red or gold hit adds a second cut, so it keeps ×2.2 (×2.8). A Moon Draw that hits after the first extra use and before the second gives one use back and adds 1s, once, for 3 extra uses in all. The whole combo is on its own page of the Moon Scroll with a moving drawing.
  - **Why a second cut:** the damage lands before the game knows whether the dodge succeeded. Guessing beforehand could be wrong, and holding the damage back would make every Flicker feel late.
  - **Measured with all minors:** Blademaster 88% / 109% / 144% against one enemy and 91% / 112% / 145% against five; Kensei 91% / 105% / 140% and 95% / 111% / 140%.
- **Sixth round, asked for and built on 2026-12-28:** Moon Draw charges in 0.3s without a moon or with a crescent, 0.48s with a half moon and 0.66s with a full one, so the combo flows better. Damage is unchanged. Measured with all minors: Blademaster 91% / 103% / 149% against one enemy and 94% / 106% / 151% against five; Kensei 99% / 102% / 149% and 100% / 109% / 144%. The three moon clicks while charging are twice as loud.
- **Seventh round, asked for and built on 2026-12-28:** Flicker on a dungeon boss that collapsed from a full break bar counts the same as slipping through a red or gold hit: second cut, 2 extra uses, +2 moon and one Unbroken stack, so the full combo works. No other stun counts, and Zen has no break bar. The balance tool does not fight bosses, so this is not measured.

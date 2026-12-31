# Spec: Assassin

Status: **second version, 2026-12-30: calmer look and more reward for mastery, both asked for by the user. Approved by the user on 2026-12-30. Built in full on 2026-12-30; the numbers here are the real ones, and what changed on the way is listed at the end of §12.**

- **Agreed** marks what the user decided. Everything else is proposed, and so are all numbers unless they are marked themselves.
- Damage is counted in normal hits: ×1 is one plain hit of a class with the same damage stat.
- `L` is a click (the attack button), `E` the skill, `Q` the ultimate.
- Comparisons with other classes are only for this spec, never for game texts.

## 1. The idea

A masked killer made of shadow and lightning, with two daggers on one long chain. Once they have picked someone, that enemy cannot get away.

**In one sentence:** you stay on one enemy from every side so that you can trap them where only you can move.

**Agreed**
- Special class with one path, focused on a single target.
- Blue lightning, and shadow that trails like fire. Sounds of thunder and chains.
- Inspired by Killua's Godspeed and Kurapika's chain (Hunter x Hunter), Sung Jinwoo (Solo Leveling) and Rem's chain (Re:Zero).
- Two daggers and a chain. The shortest attack range of all classes, which hardly matters because the class moves so much.
- **Looks complicated, is easy to use.** Mastering it pays off (asked for on 2026-12-30).
- **Not flashy.** The look must be practical and no more distracting than the other special classes, with one or two bolts of lightning every few seconds (asked for on 2026-12-30).
- Clones, a bar like the Forte in Wuthering Waves, a heavy attack with three levels, and two ultimates that belong together.
- Names, looks and passives as below.

**Why it stays easy:** the attack button always does the right thing for the moment, aims by itself, and a mistake never empties the bar.

**Rules it bends**

| Rule | What this class does | |
| --- | --- | --- |
| Stuns count half on Zen | All its stuns and the domain hold him for their full time | Agreed |
| Enemies ignore helpers | They attack the clone instead of the player | Agreed |
| One ultimate, ×10 at once | The first deals no damage and opens the way for the second | Agreed |

The special class blueprint advises bending one rule. These three are the user's wishes, so §12 and §15 watch them closely.

## 2. Attacks

### The string (`L`, agreed: closes in, moves around, vanishes at the end)

| Click | What happens | Damage |
| --- | --- | --- |
| 1 | **Rush:** flashes up to 180 px to the target and cuts | ×0.4 |
| 2 | Slides around one side of the target, two quick cuts | ×0.4 together |
| 3 | Crosses to the other side, two quick cuts | ×0.4 together |
| 4 | **Gone for 0.12s** (about 7 frames), then strikes from behind | ×0.7 |

- One click every 0.36s, reach 90 px. A pause of 1.2s starts the string over; a dash does not.
- The target takes full damage, everyone else the blade touches 50%.
- Holding a direction picks the side they slide to. They never slide into a wall, into water or off the map, and stay where they are if there is no room.
- While gone they cannot be hurt. This does not count as a dodge.
- The string never turns the camera or moves it suddenly: it follows a point between player and target.

### Follow-ups (agreed)

The next two clicks change for 2s after a success, then the string goes on with click 3.

| After | Click 1 | Click 2 |
| --- | --- | --- |
| **A parry: Backstab** | Throws one dagger, ×0.3 | Teleports behind the enemy and strikes, ×0.6, or **×3 after a perfect parry** |
| **A dodge: Reel In** | Throws a dagger on the chain, up to 340 px, ×0.3 | Pulls themselves to the enemy and strikes, ×0.6, or **×3 after a perfect dodge** |

- A dodge is any attack that the dash avoids, also a normal one (agreed). Commons have no red or gold attacks, so the class would be missing half its moves against them otherwise.
- **Good timing is what pays.** A normal answer gives little damage, a fifth of the bar and a safe place behind the enemy. A perfect one gives ×3 and a whole link.
- Perfect means what it already means in the game: a parry in the last 0.15s, or a dash within the 0.25s before a red or gold hit. Commons have neither attack, so this never speeds up farming.
- The second click hits only the target.
- The chain always pulls the player, never the enemy, so both work on Zen and every boss.

### Chain Guard (Space)

Crosses both daggers and catches the gold attack in the chain. The usual window of 0.35s, 1 dash charge back, 0.4s invincible.

| | Parry | Perfect parry (last 0.15s) |
| --- | --- | --- |
| Stun | 0.6s | 1s |
| Current | none, but Backstab fills 20% | +13% at once, and Backstab fills a whole link |

### Shadows (agreed)

- Clicks 2, 3 and 4 leave a burning shadow where the player was. After 0.25s it repeats that strike for 15% of its damage, then burns out. Two at once at most.
- They are there from level 1, because they help to fill the bar.
- They are flat, dark and see-through (about 40%), drawn below enemies and warnings, and enemies ignore them.

## 3. Current, the bar (agreed: like a Forte bar)

Three small chain links float behind the character, always on the side away from the target, so they never cover the enemy. Each is one third of the bar and lights up when it is full.

| Event | Fills |
| --- | --- |
| Click 4 hits | 12% |
| A shadow hits | 1.5% |
| The second click of a follow-up hits | 20%, or a whole link after a perfect parry or dodge |
| Perfect parry | 13% |
| A cut in the domain, with its shadow | 7% |
| While the target is shackled | Everything above from attacks counts ×1.5 |

- **It is never lost** by being hit or by waiting. It empties only on death. It is part of the saved moment.
- **A full bar is noticed without looking at it:** the hair burns taller with a nearly white core, all three links turn white, and one clear strike of thunder is heard at the moment it fills. Nothing keeps flashing afterwards.

**The decision (agreed):** a big heavy attack now, or keep the bar for the second ultimate?

## 4. Heavy attack (agreed: three levels, camera zoom on the third)

Holding climbs through the levels the bar allows. Letting go spends only the level reached.

| Level | Cost | Charge | Damage | Reach | What it looks like |
| --- | --- | --- | --- | --- | --- |
| Empty | none | 0.3s | ×0.5 | 100 px | One plain cut |
| **Spark** | 1 link | 0.3s | ×1 | 180 px | Flashes through the target once |
| **Surge** | 2 links | 0.5s | ×2.1 | 260 px | Three crossings, each with its own bolt |
| **Black Bolt** | 3 links | 0.7s | ×3.4 | 360 px | The camera rushes in to the eyes, everything holds for 0.2s, then they fall on the target as one black bolt |

- **Saving pays off:** in the time of three Sparks (×3), one Black Bolt and a few clicks deal about ×4.5.
- **Each level is clearly heard and seen** (asked for by the user on 2026-12-30): a chain locks with a louder crackle, one or two bolts climb the daggers, and at the third level thunder cracks, the hair flares and a pale ring runs outward. As loud as the Reaper's levels or louder.
- No cooldown, because the bar limits it. Moving at 0.45× speed while charging; a dash keeps the charge.
- **Single target (agreed):** the target takes all of it, enemies in the way 50%.
- It breaks a blue attack like every heavy.
- The zoom follows the Screen Shake setting. Nothing can hurt the player from the zoom until they land.
- **A defence is never lost to the own attack:** dash, Space, heal and slipping with E work at once during Spark and Surge, and the cuts already paid for still land. During Black Bolt a dash comes right after the landing.

## 5. Shackle (E, level 50, agreed)

Chains the player to one enemy.

- **Throw:** up to 340 px, ×0.8. The chain holds for **6s**. Cooldown 14s.
- **While chained:** the first click reaches the enemy up to 420 px away, shadows strike twice, and Current fills 1.5× as fast. The enemy can still move and attack.
- **E again: Snap.** They shoot along the chain and break it from behind for ×1.3, or for **×2.6 in the chain's last second**. Waiting is a risk: when the time is over the chain is gone, and so is the hit. It hits only the target.
- **The last second can be seen and heard:** the chain pulls straight, turns white and creaks, and the E button shows a closing ring.
- **The usual pause of 0.42s** plays only for a normal throw. Slipping through an attack and Snap work at once.
- **During a red or gold attack:** they slip through it, the attack is cancelled, the enemy is stunned for 1s and the clone appears. This counts as a dodge, so Reel In is ready.
- **The slip is a mini ultimate** (asked for by the user on 2026-12-30): 1.56s in 3D with a 2D backup, every time, and only for a slip, never for a normal throw. Time stops and the attack cuts through smoke; a chain comes out of the dark and wraps the enemy; light runs along it and the Assassin stands behind them; silence, then it pulls tight.
- A second enemy cannot be chained at the same time.
- In the domain, E is the chain cut instead (§7).

## 6. The path

| Level | Class | What it gives |
| --- | --- | --- |
| 1 | **Assassin** | The string, follow-ups, Chain Guard, shadows, Current and all heavy levels |
| 20 | **Shadowbound** | Passives **Second Shadow** (the clone), Gone in a Flash and Never There |
| 50 | **Stormbound** | **Shackle**, and the passive Long Chain |
| 75 | **Umbra** | **Nowhere to Run** and **Last Link** |

| Minor | Level | Change |
| --- | --- | --- |
| Twins | 30 | One clone → two (agreed) |
| Heavier Sky | 40 | Black Bolt ×3.4 → ×4 |
| No Slack | 60 | Shackle 6s → 8s |
| Clean Break | 70 | Snap in the last second ×2.6 → ×3.6 |

### Second Shadow, label Decoy (agreed)

- Appears after a dodge or parry, at most every 10s, and always when Shackle slips through an attack.
- Fights for 4s, ×0.2 every 0.5s. It has no HP, and hits pass through it.
- **Enemies attack it instead of the player.** An attack that has already begun keeps its aim. Rings and warnings of attacks on the clone are drawn on the clone, and the player can still be hit by standing in them.
- **When it vanishes,** enemies within 140 px are stunned for 1s. The same enemy cannot be stunned this way again for 10s.
- **Double Black Bolt:** after the player's Black Bolt lands, the clones draw back for 0.2s, the game pauses for 0.2s with a close-up of their eyes, and they dash through the target to the far side (asked for by the user on 2026-12-30). Each deals 25% of the player's bolt, and nothing can hurt the player meanwhile. Others in its way take 40% of that. Not in Nowhere to Run.
- **With two clones** both leave at the same moment, so there is one stun and not two.
- **Bosses and Zen fall for it** with their normal, red and gold attacks. Zen keeps his six Apex skills and Worldfall for the player.
- Blue attacks, waves of quest enemies that attack someone else, and Kiyo's lake ring ignore it.

### More passives, level 50 (agreed)

- **Long Chain, label Carry over:** when the shackled enemy dies, its shadow drags the chain to the nearest enemy within 300 px and Shackle starts again with its full time. With nobody near, it waits 3s for someone.
- **Gone in a Flash, label Speed** (level 20, replaced on 2026-12-31 at the user's request, after Killua's Godspeed): outside a fight, holding dash for 0.5s calls lightning down on himself. It covers his body for 3s and adds 1000 px/s, with a trail while he moves, and enemies cannot see him, even while he stands still, and he runs through them. The camera pulls back meanwhile. When the time runs out he stays unseen for 1s more (bosses, quest attackers and a whistled legend still do). Giving or taking a hit, a stun, a heavy charge or the domain ends it early. After it, dash is used up and comes back after its usual 0.8s.
- **Never There, label Confusion** (level 20, asked for by the user on 2026-12-31): from the second cut in a row on, white attacks miss until 0.5s after the last cut. Red, gold and blue still hit, a boss falls for it at most every 3s, and a miss does not count as a dodge.

**Stats:** class id `dagger`; damage ×1, HP ×0.85, defense ×0.8, move speed 220.

- **Best at:** one enemy, reaching anyone, never being where the hit lands.
- **Hurts:** weak against groups, and few hits are needed to bring them down.

## 7. First ultimate: Nowhere to Run (agreed)

**In one sentence:** they put out the light, and nobody but them can move.

- **Needs** 42 normal hits of charge and a target within 340 px. It deals no damage itself.
- **Area:** 420 px around the player. It lasts **6s** on the game clock.
- **Everyone inside stops moving and attacking,** Zen too, for the full time. Attacks that had begun are cancelled, and a blue attack counts as broken.
- **They take 20% more damage,** also from Last Link. Zen takes the full 20% as well (proposed; the user only named stuns).
- **The player cannot walk, parry, dash or charge** (agreed; the heavy attack was taken out by the user on 2026-12-30, so that the bar is kept for Last Link). Nothing can hurt them meanwhile, because they could not avoid it (agreed). Enemies outside cannot enter, and their shots vanish at the edge.
- **Attacks are lightning dashes** through the target to its other side, one bright bolt each (made flashier, with heavier thunder, at the user's request after the first version), and **E is a chain** that wraps around the target and stays (agreed on 2026-12-30). They hit only the target. Pointing at another enemy, or tapping them, changes the target.
- **The place keeps what was done:** a line for every dash, a chain for every E, and brighter lines, more shadows and more lit chains with every finished combo (agreed on 2026-12-30).
- Dead enemies do not end it, but it closes when nobody is left inside.
- Damage dealt inside does not charge the next ultimate. The cooldown of 30s starts when it closes.

### The three combos

Every click or E is one cut for ×0.6, one every 0.24s. Four cuts make a row, shown as four marks above the target. A finisher takes only 0.2s, so a right row always beats plain clicking.

| Input | Name | Finisher |
| --- | --- | --- |
| `L L L E` | **Thousand Cuts** | ×1.6 in many small hits |
| `L E L E` | **Gallows** | ×1; chains lift the target, and the domain lasts 0.6s longer, once |
| `E E L L` | **Execution** | ×1.2, or ×2.4 below 30% HP |

- **The first finished combo fills Current completely** (agreed). Each further one gives one link.
- **Every finished combo makes Last Link stronger** (§8).
- **A finished combo is announced** the way the other special classes do it (asked for by the user on 2026-12-30): the four marks close, and its name flies in with a slash and leaves after less than a second: "Thousand Cuts!", "Gallows!", "Execution!". The second, third and fourth finished combo in the same domain add "×2", "×3" and "×4" and a higher sound. It stands above the damage numbers or beside the target, and never under a button, the map or over the target.
- Outside the domain the same sign names a perfect "Backstab!" and "Reel In!", because those pay the most.
- Any other order deals its normal cuts and starts a new row. **There is no failing and no stun** (agreed).
- Without any combo, steady cuts fill an empty bar in a bit more than half of the time.

### Its end

- The last 1.5s are a warning that can be seen and heard: the edge cracks and the chains tighten.
- When time runs out it closes quietly. Current stays, and Last Link is gone until the next domain (agreed).

### The best way to use it (agreed)

> Black Bolt to empty the bar → Nowhere to Run → cuts and shadows fill it again → Last Link just before the end

## 8. Second ultimate: Last Link (agreed)

**In one sentence:** every shadow they left behind comes back for the same enemy.

- **Only while the domain is open** and with all three links, which it uses up. `Q` changes its icon and pulses when it is ready.
- It cannot be used in the domain's first second, so pressing Q twice wastes nothing. A press during a cut is remembered.
- **Damage to the target** grows with the combos finished in this domain. All of it gets the domain's 20% on top:

| Finished combos | 0 | 1 | 2 | 3 | 4 or more |
| --- | --- | --- | --- | --- | --- |
| Last Link | ×6 | ×8 | ×10 | ×12 | ×15 |
| With the bonus | ×7.2 | ×9.6 | ×12 | ×14.4 | ×18 |

- Others inside take ×5, whatever the combos.
- After four combos the damage comes in two hits: 70% with the own cut, 30% with the second strike. The total stays the same.
- **The whole order at its best:** six combos and Last Link fit into one domain and deal about 47 normal hits when the last four are Execution below 30% HP. Only clicking and then pressing Q deals about 26.
- It ends the domain. Survivors are stunned for 1s.
- It counts as one ultimate everywhere: titles, blue attacks, boss rules.

## 9. The two scenes

| | Nowhere to Run | Last Link |
| --- | --- | --- |
| Length in 2D | 1.6s, and 0.8s when used again in the same fight | 2.8s with no combo to 3.45s with four |
| Length in 3D | 2.4s, and 0.8s in 2D when used again | At most 5.03s, like the other ultimates |
| Game clock | Stopped during the scene, runs in the domain | Stopped |

**Nowhere to Run**
1. They clap the daggers together. All color drains into their shadow.
2. The shadow runs outward over the ground like burning ink, and eight chains shoot up at its edge and close overhead.
3. One bolt. The enemies hang still, and only the player's eyes move.

**In the domain:** the ground is dark water-like shadow with slow blue flames, chains stand around the edge, the world outside is gray and far away. Enemies keep their colors and stay bright. The picture may not get darker than in the quiet beats of Moonless Night.

**Last Link**
1. Silence. The chains around the edge let go, one after another.
2. Shadows of the fight stand up in a circle around the target, each in the pose of the strike it was left by: 4, 6, 8, 10 or 12 after none to four combos.
3. Chains pull tight from all of them.
4. They strike one after another, faster and faster, each along its burning chain.
5. Silence. A close look at the player.
6. Their own cut: one black bolt with a white and blue edge, straight through the target. All damage lands here. After four combos a second, giant bolt falls.
7. They stand with the back to the enemy and pull the chain. The domain breaks like glass, and the fight is behind it.

(Changed with the user on 2026-12-30. Before, all twelve struck in the same moment and nothing grew with the combos.)

**Not to be copied:** the Ronin's ink pages and cuts that open late, and the Reaper's eye. Here the shadows are seen striking, and the damage comes with the player's own cut.

**Umbra's wings:** the six broken chains with blades open in the first scene, stay open around the domain and close with it. They are never seen in normal play.

**Must hold:** at most 3 full flashes in any second, Reduced Flashes respected, targets always visible, 2D takes over if 3D fails, five quality levels.

## 10. Look

The drawing is `docs/specs/assassin-looks.html`; it opens in any browser. **New** is the approved look, **Before** the first one, which was too flashy. It also shows a small fight and pictures of the Ronin and the Reaper from the game. It is not game code.

**Three words:** black flame, blue lightning, cold steel.

**Motion rule:** smoke, then a spark. Everything flows slowly and softly, and only an attack is sudden.

- **One thing to look at:** the hair. It is shadow burning like fire, nearly black outside and brighter toward the roots, in several blues, and it grows with the bar. Second come the bright edges of the daggers and the eyes. Everything else is dark and quiet.
- **Always:** half mask, blue eyes, one scarf, two daggers joined by one chain wrapped around the arm.

| Step | Body | Hair | What is new |
| --- | --- | --- | --- |
| Assassin | `#43506e` | 3 blues, short | Plain steel, short whole scarf |
| Shadowbound | `#28345c` | 3 blues, longer | The end of the scarf burns |
| Stormbound | `#1c2c66` | 4 blues | Shoulder plates, blue blades |
| Umbra | `#080d20`, edge `#35609f` | 4 blues, longest, nearly white core when the bar is full | Almost pure shadow with a thin cold edge. Wings only in the ultimates, then with the edge `#4db2ff` |

**Taken away from the first drawing:** the glow around the body, flames on body and feet, the second scarf, lightning that never stopped, blurred light on blades and links, and the wings in normal play.

### How much lightning

| Moment | Lightning |
| --- | --- |
| Standing and running | One small bolt on the chain, about every 5s as Assassin and every 3s as Umbra. From Stormbound on it is sometimes two in a row |
| Clicks 1 to 3, shadows, clone | None, only a thin pale cut |
| Click 4 | One bolt |
| Spark, Surge, Black Bolt | One, three, and one big one |
| The chain locks, Snap, a finished combo | One bolt |
| Last Link | The biggest of the class |

- **A bolt appears at once, keeps its shape and fades in about 0.3s.** It never jumps around. In the first drawing it jumped 14 times a second, and research found that jerky motion at 8 to 17 steps a second pulls attention by itself, while smooth motion does not (§20).
- Outside the ultimates no more than one bolt starts in the same moment. With Reduced Flashes on, the bolts while standing and running are left out.

### The limit, measured

Pixels that clearly change from one picture to the next while the character stands still with a full bar (260 × 260 px, 30 pictures a second):

| Ronin, final | Reaper, final | Umbra before | Umbra now |
| --- | --- | --- | --- |
| 309 | 309 | 2060 | 130 |

**No step may be above the Ronin and the Reaper.** The built class is measured the same way in part 2.

- Before building, the body colors are compared with every other class, because no two may share one.
- The hair needs a flame of its own as a 3D model, moved by a shader.

**Blue is also a warning.** Bosses announce blue attacks with a blue hexagon (`#1f7bff`). So that the two are never confused:
- Lightning on the ground and on enemies has a white core and a pale ice edge (`#8fd2ff` or lighter), never the warning's blue.
- The class never draws a closed ring, circle or hexagon around an enemy.
- While a blue attack charges, all its lightning and shadows drop to 35% strength.

## 11. Sound

- **Material:** a heavy iron chain and dry, close thunder. The chain clinks softly with every step, and electricity is heard only when a bolt is seen. No sound runs all the time.
- Clicks 1 to 3 are thin, dry steel. Click 4 is a gap, then a crack.
- Each link of Current that fills is one short note, each higher than the last. Full is one clear strike.
- Shackle: the throw rattles, the lock slams, the chain creaks with the enemy's steps, and in its last second it sings like a tight wire.
- The clone sounds like the player from behind a wall.
- In the domain all other sounds are far away, and the chains answer every cut. Last Link has its own score.
- Thunder must never sound like a drum: no steady beat, only cracks and long tails.
- Free recordings only, listed in `CREDITS.md`.

## 12. Damage

These are the real numbers of part 1, measured with bots on 2026-12-30. The notes at the end list what changed since the approved version.

### All multipliers

×1 is one normal hit. Damage in the domain gets another 20%, which is not included here.

| Move | Damage | At its best |
| --- | --- | --- |
| Clicks 1, 2, 3, 4 | ×0.4, ×0.4, ×0.4, ×0.7 | |
| Shadow of clicks 2 to 4 | 15% of that click | Twice while shackled |
| Backstab or Reel In, click 1 | ×0.3 | |
| Backstab or Reel In, click 2 | ×0.6 | **×3** after a perfect parry or dodge |
| Heavy without a link | ×0.5 | |
| Spark, 1 link | ×1 | |
| Surge, 2 links | ×2.1 | |
| Black Bolt, 3 links | ×3.4 | **×4** with Heavier Sky |
| Clone's answer to Black Bolt | ×0.85 | **×2** for two with Twins and Heavier Sky |
| Clone, 4s | ×0.2 every 0.5s, ×1.6 together | **×3.2** for two with Twins |
| Shackle, throw | ×0.8 | **×2** when it slips a red or gold attack |
| Snap | ×1.3 | **×2.6** in the last second, **×3.6** with Clean Break |
| Domain, each cut | ×0.6, and 15% from its shadow | |
| Thousand Cuts | ×1.6 | |
| Gallows | ×1 | and 0.6s more domain |
| Execution | ×1.2 | **×2.4** below 30% HP |
| Last Link | ×6 | **×8, ×10, ×12, ×15** after 1, 2, 3, 4 combos |
| Other enemies | 50% of clicks and heavies that touch them, ×5 from Last Link | |

### Reward for mastery (asked for by the user)

The extra damage sits in three moments that need skill, and missing them costs nothing:

1. **Perfect timing:** a perfect parry or dodge turns the follow-up from ×0.6 into ×3 and fills a whole link.
2. **Patience:** Snap is worth twice as much in the chain's last second.
3. **Knowing the domain:** right rows beat plain clicking, and four of them turn Last Link from ×6 into ×15.

### What it adds up to

| Against one enemy | Badly | Decently | Mastered |
| --- | --- | --- | --- |
| **Goal** | about 80 to 95% | about 105 to 115% | **about 130 to 145%** |
| Assassin | 89% | 109% | 122% |
| Shadowbound | 83% | 107% | 118% |
| Shadowbound, 2 minors | 84% | 116% | 127% |
| Stormbound | 86% | 113% | 132% |
| Stormbound, 4 minors | 86% | 121% | 148% |
| Umbra, 4 minors | 87% | 115% | 164% |
| Umbra, five enemies | 63% | 82% | 85% |
| *For comparison: finished Ronin* | 99% | 102% | 149% |
| *Finished Reaper* | 82% | 119% | 124% |

- 100% is the average of the Swordsman, Archer, Summoner and Mage played equally well: `node tools/balance.mjs levels dagger`.
- **The first steps stay below 130% when mastered.** What rewards mastery most, the chain and the domain, comes at levels 50 and 75. The Ronin is at 120% there too.
- **Against five enemies the class stays behind,** because most of the reward hits only the target.
- **Where the damage comes from** when mastered: string 23%, domain 19%, heavy 16%, follow-ups 12%, Last Link 11%, Shackle 7%, clone 7%, shadows 4%, rounded.
- The first domain opens after about 14s mastered, 20s decently and 37s badly.

### Boss fights

Seconds until the boss falls, all at level 85 with a finished class (rank S for the dungeon bosses). Each cell shows the Assassin and, in brackets, the average of the four normal classes.

| Boss | Badly | Decently | Mastered |
| --- | --- | --- | --- |
| Master Pash | 96 (103) | 68 (78) | 51 (70) |
| Kiyo | 110 (118) | 80 (98) | 57 (86) |
| Zen | 111 (108) | 74 (90) | 56 (81) |
| Frank | 39 (45) | 34 (37) | 18 (31) |
| Matt | 29 (43) | 20 (30) | 17 (25) |
| Qyrie | 51 (44) | 26 (37) | 15 (29) |
| Terence | 34 (37) | 25 (29) | 24 (27) |

- **One whole domain** with Last Link takes 22 to 26% of Pash, Kiyo or Zen when mastered, 8 to 11% decently and 8 to 14% badly. In a dungeon it takes about 25 to 30%, and at most 61% of the shortest fight (Qyrie, mastered).
- Mastered, a dungeon boss falls in 15 to 24s. The Ronin and the Reaper need 19 to 31s.

### Changed since the approved version

The real bots were stronger than the rough model of this spec: 112% badly, 133% decently and 164% mastered with the first numbers, and a dungeon boss could fall within one domain. Only what everybody does went down, and only perfect timing went up.

| | Before | Now |
| --- | --- | --- |
| Clicks 1 to 4 | ×0.55, ×0.55, ×0.55, ×1 | ×0.4, ×0.4, ×0.4, ×0.7 |
| Perfect Backstab and Reel In | ×2.5 | **×3** |
| Heavier Sky | ×4.4 | ×4 |
| Clone, each strike | ×0.15 | ×0.2 |
| Domain, each cut | ×0.7 | ×0.6 |
| Last Link | ×10, ×11, ×13, ×16 | ×9, ×10, ×12, ×14 |
| Other enemies, clicks and heavies | 30% | 50% |

## 13. Secret and guide

- **Class Select (Advanced)** shows the real look and says what the class does: a fast fighter who stays on one enemy.
- **Strengths shown there:** reaches its target from far away; leaves a double that enemies attack; heavy attack without a cooldown; can stop everyone nearby at the end.
- **What players find out:** that shadows fill the bar, that Snap is worth waiting for, that combos make Last Link stronger, the best order around the domain, and that the clone fools even Zen.
- **The guide: The Loose Link.** One link falls off the chain at the start of a run, and more join it with every class step until the chain is whole.
- **Chapters:** The String · Shadows · Current · Spark, Surge, Black Bolt · Backstab and Reel In · Second Shadow · Shackle · Long Chain · Gone in a Flash · Never There · Nowhere to Run · Last Link · the whole order in one fight.
- **Combo page:** the follow-ups and the three domain combos with their buttons.
- Outside a run, lessons, glossary and tips stay quiet, as for the other special classes.

## 14. Different enough?

| | Ronin | Reaper | Assassin |
| --- | --- | --- | --- |
| Focus | Heavy attack | Combos of clicks and E | Staying on one enemy |
| Resource | Moon, 6 points, lost by mistakes | His own HP | A bar in three links, never lost, with two uses |
| How it defends | Cuts through the attacker | Hooks and swings them | Catches them in the chain, and sends a double |
| Motion rule | Stillness, one cut, stillness | Loose, loose, vicious | Smoke, then a spark |
| Theme and colors | Moon, ink, silver, violet | Blood, bandages, bone | Black flame, blue lightning, steel |
| Material of the sound | Thin steel and silence | Rusty iron, cloth, a voice | Heavy chain and dry thunder |
| More passives | Reads attacks, unseen, auto-dodge | Tracking, fear, last stand | Decoy, carry over, speed |
| Ultimate's story | Takes the moon, gives it back | Hurts himself until the world is his eye | Puts out the light, and all shadows return |

**The closest points**
- **The three heavy levels** are like the Ronin's and the Reaper's (agreed). The difference is that the bar has a second use.
- **Vanishing** is like Drink. Here it lasts 7 frames in the normal attack, and a shadow keeps fighting in the empty place.
- **Slipping with E** is like Flicker. Both play a short scene. It gives a chained enemy and a clone, not extra cuts.

## 15. Special cases

| Case | What happens |
| --- | --- |
| Zen is preparing Worldfall | Nothing can hold him then, so the domain does not open and keeps its charge |
| Zen at 5% HP before Worldfall | His HP still cannot fall below it |
| A boss reaches its second phase inside the domain | The change waits until the domain closes |
| Break bar full inside the domain | The collapse starts when the domain closes |
| The safe stun in Moonglass | The domain can be used; it does not make the stun longer |
| Kiyo | Every cut goes to the head. The domain holds it above the water |
| Zen held again and again | The clone's stun rests 10s, and the domain 30s, so he is never held without a pause |
| Saving | Current, a chain, clones and an open domain are saved with their time left |
| Leaving, dying, laying the weapon down | Chain, shadows, clones and domain are gone at once |

## 16. Phone

- Everything needs only the attack, Space, dash, E and Q buttons. Both ultimates share the Q button.
- The string and follow-ups aim by themselves; dragging from the attack button aims by hand.
- In the domain the stick, Space and dash turn gray, and the attack and E buttons show the marks of the row.
- Texts have touch words: "Tap attack" and "Tap the skill" instead of keys.
- Shackle's last second is also shown as a ring around the E button, so nobody has to watch the chain.
- Tests in `tests/touch.test.mjs` for Shackle's second press, the domain's row and Last Link.

## 17. Approaches

| Question | Considered | Chosen |
| --- | --- | --- |
| What the domain is | A scene with buttons to press · a buff like Agony Divine · **a real part of the fight in which enemies stand still** | The third. The user wanted his attacks changed, and the class's own controls keep working |
| What pays for the second ultimate | A meter of its own · **the same bar as the heavy attack** | The bar (agreed). One thing to watch, and a real decision |
| When it can be used | For 6s after the domain · **only inside it** | Inside (agreed). The player chooses when to cash in |
| Wrong combos | A 2s stun · **no punishment** | None (agreed). Right ones make Last Link stronger instead |
| How mastery pays | Higher numbers everywhere · losing the bar on mistakes · **three moments that need skill** | The third. The first would lift careless play too, the second would break "easy to use" |
| Umbra's wings | Always · with a full bar · **only in the ultimates** | The third, so that they stay special and normal fights stay clear |
| E | Chain throw · trading places with a shadow · chains all around · **Shackle** | Shackle (agreed) |
| A passive that trades places with the clone | Space swaps with it · **left out** | Left out (agreed) |

**How it is built:** as its own class on the same base as the Ronin and the Reaper (`entities/dagger/`, `data/dagger/`, `cinematics/dagger/`), using the shared target lock, guide, combo page and signs. Two things are new for the game and are built first, with tests: enemies that choose a clone as their target, and a domain that holds enemies while the clock runs.

## 18. Order of work

One part at a time, with the user's approval in between.

1. **Damage model** with the real bots, and corrected numbers here.
2. **Assassin:** string, follow-ups, Chain Guard, shadows, Current, heavy, look, sounds, Class Select, phone. Judged in the move lab first, and measured against the limit in §10.
3. **Shadowbound:** the clone, Gone in a Flash, and how enemies and Zen react to it.
4. **Stormbound:** Shackle, Long Chain, all minor upgrades.
5. **Umbra:** the domain, its combos, Last Link's rules, and both scenes in 2D.
6. **Both scenes in 3D.**
7. **The Loose Link** and the combo page.
8. **Balance at three skill levels and a bug hunt,** above all: holding Zen, clones in crowds, and saving inside the domain.

The GDD (§4, §5, §6, §7.1, §12, §12.1, §12.3, §13, §15) and both class blueprints are updated with the parts that change them.

## 19. Decided by the user on 2026-12-30

1. **The calmer look** (§10), with Umbra's wings only in the ultimates.
2. **Inside the domain nothing can hurt the player** (§7).
3. **Any avoided attack counts as a dodge** (§2), not only red and gold ones. The ×3 still needs a perfect one.
4. **A wrong order in the domain costs nothing** (§7).
5. **Mastery pays more** than in the first version, with the numbers in §12.
6. **The three domain combos** are good as they are, and finishing one shows its name like the other special classes do (§7).

## 20. Sources

- Forte and heavy attack: [Changli](https://sportskeeda.com/esports/how-play-changli-wuthering-waves), [Forte Circuits explained](https://charlieintel.com/games/wuthering-waves-forte-circuits-explained-329044)
- Second ultimate with its own resource: [Yixuan](https://www.prydwen.gg/zenless/characters/yixuan)

- Calm effects: [ten tips from Riot's effects guide](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) (one main element, everything else darker, softer and slower; the brightest moment only for the hit itself), [Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) (the most important thing draws the most attention)
- Attention: [jerky and smooth motion](https://link.springer.com/content/pdf/10.3758/s13414-014-0802-4.pdf)

The Forte and Yixuan pages and the attention study were read as search summaries; the two effects articles were read in full. No footage was watched. The anime references come from general knowledge and the user's description.

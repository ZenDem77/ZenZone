# Moonglass, the boss arena

**Status:** second draft, 2026-12-29, with stun time and stun method chosen per boss since the same day. It replaces the first draft, which was built around timers, five levels and rewards. The place is finished, and so is its first boss, Master Pash (`docs/specs/master-pash.md`). Matt and Frank, the first stand-ins, were removed from the game on 2026-12-29 and live on only in the tests.

- **Agreed** marks what the user decided. **Proposed** marks a suggestion that still needs a yes. Everything without a mark is proposed.
- All numbers are first values, to be measured and played.

## 1. What it is

**Agreed**

- It is called **Moonglass**: a ruin with a round pool so still that it holds the moon. The pool remembers every great fight and shows it again. The player fights a reflection, so nobody dies, a boss can always return, and new ones can always appear.
- One place on Apex where the player picks a boss and fights it, as often as they like.
- It is purely for fun. There is nothing to farm.
- It can hold any number of bosses, and new ones can be added at any time.
- Losing costs nothing.
- Each boss has 3 stars, each with its own condition. The conditions are discussed after that boss is made.
- The first time all 3 stars of a boss are earned gives a reward, also discussed after that boss is made.
- When a boss is stunned, the player can enjoy full combos without worrying about getting hit.
- Each boss has its own stun time and its own way to be stunned: a stun bar or a mechanic of its own. Both are decided when the boss is created.

**It would fail if** it felt like a chore, if a player felt they had to come here to get stronger, or if a stun ended in the middle of a good combo.

**No longer part of it:** levels I to V, medals, a new rule each round, three bosses at a time, and rewards for repeated wins.

## 2. How a visit goes

1. The player walks up to the pool. **F: Look into the water** appears (agreed: an interact button). On a phone it is the hand button that already appears for talking. It opens the **boss list**. Touching the water alone does nothing.
2. Each boss has a full screen of still water with its picture before a moon, its best time as the largest thing, its best stun, and 3 stars with their conditions (approved 2026-12-31). The best time also gives a moon rank: Crescent, Half, Full or Golden. The player picks one and presses Fight. Its standing stone glows, its shape appears in the pool, and the player sinks through.
3. A short intro plays, then the fight starts. Enter or a tap skips the intro.
4. **After a win:** the time and whether it is a new best, the moon rank, the best stun, the stars earned now and before, and the buttons Again, Other boss and Leave.
5. **After a defeat:** the same buttons. Again starts over with the intro, like Retry (user, 2026-12-29).

- **When it opens:** as soon as the player reaches Apex. It is for fun, so nobody should have to earn it.
- **Boss strength (agreed):** each boss has its own fixed level, chosen when it is created. Its card shows it as the recommended level. There is no difficulty to choose. **Agreed (changed 2026-12-29):** levels count as everywhere else, so a player above that level hits harder and takes less damage. An old boss gets easier as the player levels up.
- **Leaving** is possible at any time from the pause menu and counts as nothing.
- **More bosses than fit on the screen:** the cards turn like those on Class Select, with arrows, keys or a swipe.

### 2.1 Where it is

**Agreed:** far from the towns, in a part of the map that feels empty today.

**Agreed:** the far northeast of Moonreach Highlands, around 7800, 1100. No town, camp, lake, waterfall, ruin or waypoint is within about 960 px, which makes it one of the emptiest parts of the map. It is always night there, and still highland, not snow or desert.

- **The way there:** the east road ends near the sleepy camp at 7980, 2300. An old, broken path goes on north from there, with fallen moon stones that get more frequent.
- **Seen from afar:** a pale light stands over the pool, so the player gets curious before knowing what it is.
- **A waypoint of its own** at the pool, so the long walk is only needed once.
- **Kept clear:** no gates, camps or trees at the pool. The Legend of the northeast corner stays where it is.

### 2.2 What it looks like

**Outside**
- A round pool, broken steps, and one standing stone per boss around it, with the boss's sign and 3 star marks that light up when earned.
- It rains often on the highlands, but no drop ever touches the pool.
- The player's reflection moves a moment too late.
- Now and then the shape of a boss passes below the surface, like Kiyo's glimpses. Only bosses that are on the list appear.

**Inside, on the other side of the water**
- The floor is a wide, dark mirror showing the player, the boss and a huge moon below. It does not slow anyone.
- Each boss changes the sky, colors and edges.
- During a stun the ripples stop and the floor turns bright, so the player sees that they are safe.
- After a fall the player sinks and wakes at the edge of the pool.

### 2.3 First sight

**Agreed:** a scene of its own the first time the place comes into view, like Kiyo's.

**Agreed:** about 9s, once per world, not skippable, with the world frozen, by the same rules as Kiyo's (GDD §9.5). Kiyo's feeling is fear. This one is wonder, with something wrong in it.

| Time | What happens |
|---|---|
| 0s | The rain falls silent. The camera glides to the pool |
| 2s | The moon lies in the water, perfectly still. The sky above it has clouds and no moon |
| 4s | One drop falls. As the ring spreads, huge shapes stand in the reflection around the pool, where only stones stand in the real world |
| 6s | The player's own reflection steps to the edge, alone, and looks up |
| 7.5s | The ring closes, the shapes are gone, and the name **Moonglass** appears |
| 9s | The camera returns, and the rain comes back |

## 3. Nothing lost, nothing farmed

| | In the arena |
|---|---|
| Falling | No lost level, no End Screen, no return to a checkpoint |
| Start of every fight | Full HP, dashes and skills ready, ultimate empty. Always the same, so times can be compared |
| After the fight | HP, cooldowns and ultimate charge are what they were before the player went in |
| Totems and usable items | Do not work and are never used up |
| Titles | Worn bonuses work. Rescues such as Last One Standing do not |
| Exp, materials, crystals, keys, bond points | None |
| Titles and quests that count wins or kills | Arena fights do not count, so nothing can be farmed here |
| Closing the game during a fight | The player is back at the pool with nothing lost |

## 4. Stars

- Star conditions are visible on the boss card and in the pause menu before and during the fight.
- Every star needs a win. All three belong to that boss and teach or celebrate its fight (decided with Master Pash, 2026-12-29; a plain "win" star is possible but not required).
- **Proposed:** a star is kept for good once it is earned, and the three do not have to come from the same fight.
- A condition must be possible for every class, on a computer and on a phone, without luck.
- A failed condition is shown at once, small and quiet, so the player can decide whether to go on.
- **Learned from the stand-ins:** measure every number with bots first (`node tools/balance/arena.mjs`). In a 6s stun the Swordsman lands at most 9 hits and the Reaper 31, so a hit count is only fair as a low number.
- Good kinds of conditions: a time, answering a special attack a number of times, never being hit by one attack, or something done during a stun.
- Stars, best times and rewards already given are saved with the run and are never lost, also not after a fall elsewhere.
- **The 3-star reward** is given once per boss. It should fit "just for fun". The user chose 1 Totem for Master Pash: a single gift, never repeated.

## 5. How the bosses fight

Every arena boss moves back and forth between two moods:

| | Duel | Stun |
|---|---|---|
| Who is in charge | The boss attacks, the player reads and answers | The player, completely |
| The feeling | Tense | Free |
| What the player does | Dash, parry, evade, strike back, hit in the openings | The longest and most beautiful combo they know |

### 5.1 What the game has today

The dungeon bosses already have a break bar. When it is full, the boss collapses for **4s** and takes 30% more damage. That is not enough here, for three reasons:

1. **It is too short.** The Reaper's combo list, played at the speed of its own videos:

| Combo | Length | Fits in 4s |
|---|---|---|
| Butchery | 2.4s | Yes |
| Wound, then Butchery | 4.0s | Only just |
| The Long Way | 9.4s | No |
| All of It | 11.4s | No |

2. **It is not fully safe.** Attacks on the ground that have not landed yet are removed, but shots already in the air keep flying, and things already lying on the ground stay.
3. **Some combos need a boss that attacks.** The Ronin's full Flicker combo starts by slipping through a red or gold attack, and the Reaper's Payback needs a perfect dodge. A stunned boss offers neither.

### 5.2 Chosen for each boss

**Agreed:** no two bosses have to be stunned the same way. The user decides two things for every boss before it is built.

**1. How is it stunned?** With a stun bar, or with a mechanic of its own, as every boss in Stygian Onslaught has its own. The examples are only there to start the talk:

| Method | What the player does | Note |
|---|---|---|
| Stun bar | Fills it with parries, evades, perfect dodges, heavy attacks and broken blue attacks | Exists today |
| Break its protection | Hits off a shield, armor or bark | Matt's bark is close to this |
| Turn its attack against it | Lures a charge into a pillar, or sends a shot back | Matt hitting a pillar and Zen's Return are close to this |
| Solve its trick | Finds the real one among copies, or destroys what gives it power | Qyrie's copies are close to this |
| Answer its big attack | Survives or answers the signature attack the right way | The stun comes at a known moment |
| Fixed moments | Brings it to a set share of its HP | Easy to direct like a film |

A boss may also combine two, such as a stun bar that only fills while its shield is down, or change its method in the second phase.

**2. How long is it stunned?** Any time the user likes. This table helps to choose, using the Reaper's combos, the longest in the game:

| Stun time | What fits |
|---|---|
| 5s | One strong combo, such as Wound, then Butchery (4.0s) |
| 10s | The Long Way (9.4s) |
| 12s | Every combo, also All of It (11.4s) |

- **Proposed starting value:** 12s, if nothing else is chosen.
- A boss may have different times, such as a short stun for a small success and a long one for a big one.

**What every method must do (proposed)**

- The player always sees how close the stun is, by a bar, a count or something on the boss's body.
- It works for all six classes, on a computer and on a phone, and never depends on luck.
- It can be understood within the first fight. The boss card has one line about it.
- It can be done again and again, and a failed try is never the only chance.

### 5.3 The stun, rule by rule (proposed)

These rules are the same for every boss, whatever its method and time.

1. **Getting there:** by the boss's own method (§5.2). If it is a stun bar, normal hits also fill it a little, so every player gets there, and playing well gets there sooner.
2. **The break:** a short freeze, a loud crack, and every shot and ground attack of the boss disappears at once.
3. **Safe:** until the stun ends, nothing can hurt or push the player.
4. **In reach:** the boss falls in open ground, never against a wall or in water, and does not slide away from hits.
5. **Ready:** the E skill is ready at once when the stun starts. It is never swapped for another version of itself: the first Flicker that hits the stunned boss gives the Ronin the second cut and the extra uses, and the Reaper opens a wound with swings, as always. What was earned before the stun stays.
6. **Length:** the boss's own stun time. Ultimates stop the clock, so they take no time away from it.
7. **Damage:** 30% more, as today. A counter shows the hits and total damage of this stun, and the best total is kept per boss.
8. **The end is announced:** for the last 2s the boss trembles, and a bar under its HP shows the time left during every stun, also for a boss without a stun bar. Then it gets up and pushes the player back gently, without damage, and waits 1.5s before its first attack.
9. **A combo is never cut off:** a combo that is already swinging when time runs out may finish, up to 1s longer.
10. **The second phase waits.** If the boss reaches half HP during a stun, it changes only after the stun has ended.
11. **It may die in a stun.** That is the best ending a fight can have.

### 5.4 Length of a fight

- Goal: a fight of 90 to 120s for a decent player, with about 36s of it in stuns. That is 3 stuns of 12s, or more of them if they are shorter.
- For comparison, test bots need about 34s for Frank at rank S, 90s for Zen and 95s for Kiyo.
- First value for HP: 200 normal hits, the same as Kiyo, for a boss with 3 stuns of 12s. A boss with more stun time needs more HP, one with less needs less.
- The first stun should come within about 25s. Nobody should win before the second one.

### 5.5 What must not change

- Red is dashed, gold is parried or evaded, blue is broken by hitting it. Warnings and timing are the same as everywhere.
- Attacks are never unfair to make up for the long stun.

## 6. Before a boss can be added

A boss stays out of the list until **every** line is done.

**Idea**
- [ ] One sentence that says what makes this fight different from all others
- [ ] Name, title, level, look and colors, approved by the user
- [ ] What it tests (for example: patience, parry chains, positioning)

**Stun, decided by the user before anything is built**
- [ ] Stun method: a stun bar, or which mechanic of its own
- [ ] What fills, breaks or triggers it, and how the player sees the progress
- [ ] Stun time in seconds, and which combos fit into it (§5.2)
- [ ] About how many stuns in one fight
- [ ] Whether method or time change in the second phase
- [ ] An info page (`info` in its entry): how to stun it, what its red, gold and blue attacks ask, its special attacks and its ultimate, without giving the scene away

**Fight**
- [ ] A set of moves, each with its own first sign, so no two look alike. The user decides how many are normal, red, gold and blue
- [ ] One signature attack
- [ ] A second phase at 50% HP that brings something new, not only speed
- [ ] The stun follows every rule in §5.3 and its method follows §5.2, with its own fall, lying pose and way of getting up
- [ ] Melee and ranged classes can reach it at all times, or get a fair moment soon after

**Picture and sound**
- [ ] Body, faces and every attack drawn with canvas shapes
- [ ] **An arena of its own (required by the user, 2026-12-29):** its own place with its own ground, surroundings and edge, not the shared mirror floor in other colors. It is only for looks, so nothing gets in the way of combos
- [ ] A name for every move, shown when it starts (`MoveSign`)
- [ ] Intro, defeat scene, portrait for its card, and a square icon in `data/bossIcons.js`
- [ ] It looks right in all 2D and 3D ultimates and in Flicker. A body that is not one round shape needs its own 3D model, as Kiyo did
- [ ] Its own sounds for every attack, the break, the stun, getting up and the defeat, with free recordings listed in `CREDITS.md`

**Every class**
- [ ] All six classes can win, measured with the balance tool, and no class needs more than 1.5 times as long as the fastest
- [ ] Every class can stun it with its method, about equally often
- [ ] Every combo meant to fit into its stun time does fit, for every class, without being hit or losing the target
- [ ] The first stun, the number of stuns and the HP match §5.4 and the stun time

**Phone and texts**
- [ ] Everything works with fingers only, and warnings stay clear under the thumbs
- [ ] Checked with the phone screenshots, at both phone sizes
- [ ] Texts in standard and simple, with touch words

**Quality**
- [ ] Tests for its moves, the stun rules, leaving, falling and saving
- [ ] Bug hunt with random bots, without errors
- [ ] `node tools/check.mjs` passes, and screenshots of every attack have been looked at
- [ ] GDD updated

**Together with the user, after the boss is made**
- [ ] The user has played it and is happy with the fight
- [ ] 3 star conditions, each earned at least once in real play or by a bot, for every class
- [ ] The reward for the first 3 stars, built and tested

## 7. Order of work for each boss

1. **Talk:** the user brings the idea, the stun method and the stun time, and open points are asked one at a time.
2. **Short spec** in `docs/specs/`, then approval.
3. **Fight** with a simple look, so the user can play it early.
4. **Look, sound and scenes**.
5. **Playtest** by the user, then changes.
6. **Stars and reward** are discussed and built.
7. **Checklist** in §6, then the boss joins the list.

## 8. How it would be built

- **Own state** (`states/ArenaState.js`), next to the dungeon and Zen's room. It uses the shared fight code, the boss brain and the break bar of the dungeon bosses.
- **The stun rules** are written once for all arena bosses. Each method is a small class of its own that says how close the stun is and when it starts, so a new mechanic never touches the others. Dungeon bosses, Kiyo and Zen stay exactly as they are.
- **Data:** `data/arena.js` for the shared rules and texts, and one file per boss in `data/arenaBosses/`, with its stun method, stun time and HP, so they can be changed in one place. The list is built from these files, so adding a boss changes nothing else.
- **A boss that is not finished** is marked as such in its file and shows only in the test tools.
- **Saved** through `SaveSystem`: stars, best times, best stun damage and rewards given. Older saves start empty.
- **Also needed:** a sign on the map, a tip on the first visit, glossary entries, sounds, touch tests and a bot plan in `tools/qa`.

| Part | What can be tried when it is done |
|---|---|
| 1. The place | Pool, stones, path, waypoint, first sight, F, boss list, a fight, falling, leaving and Again, with Matt as a stand-in |
| 2. The stun | All rules of §5.3 on the stand-in, with every class, a stun bar, one other method, and different stun times. The feel is decided here, before any new boss exists |
| 3. Stars and records | Conditions, best times and saving, with test conditions |
| 4 and on. Each boss | One at a time, following §7 |

## 9. Open questions

1. **Stars:** may the three be earned in different fights, or all in one?
2. **Old bosses:** should Matt, Qyrie, Terence, Frank, Zen or Kiyo also be on the list one day, or only new ones?
3. **Story:** who built Moonglass, and does anyone in the towns talk about it?

The first boss is Master Pash: `docs/specs/master-pash.md`.

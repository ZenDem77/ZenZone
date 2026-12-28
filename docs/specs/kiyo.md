# Spec: Kiyo, the thing in Lake Stillwater

Status: **approved by the user and built on 2026-12-28.** The user played it the same day and asked for a better snake; §14 is that second round, §15 the third and §16 the fourth, each built after they played the one before. Later rounds win wherever they differ from the sections before them. Waiting for the next playtest. GDD §9.5 has the numbers as they are now.

- **Agreed** marks what the user decided or approved. **My call** marks a detail filled in while writing; change any of them.
- Every number is a starting value to tune while playing, unless it is marked agreed.

## 1. The idea

A hidden boss on the Apex map: a giant black python that lives in Lake Stillwater and never leaves it.

**In one sentence:** you see something huge moving in the lake, and you decide to step in anyway.

**The feeling is fear.** The player sees it long before they fight it, never sees all of it, and never kills it.

**Goals (agreed)**
- The world feels older and more dangerous than the player knew.
- The attacks are things a snake really does: ambush, strike, wrap, squeeze, drag under.
- Water is heard through the whole fight.
- Kiyo is still there after losing.

**Not part of this**
- No quest, map mark, waypoint or hint text points to Kiyo.
- No keepsake for Snow.
- The Lucky Clover, Meat Bait and Gate Keys came as the next update (§11).

**It would fail if** Kiyo felt like a big enemy with a health bar, ambushed someone who only walked past, spoiled Qyrie's campfire, or could be shot safely from the shore.

## 2. The lake today

- Lake Stillwater is centered at 2600, 3080. Its shore is 396 to 480 px from the middle.
- In water everyone moves at 0.7× speed and dashes cover 0.7× the distance.
- A river enters from the north and another leaves to the south.
- Qyrie's old campfire is 194 px from the water, so a shore reach of 150 px stops 44 px short of it.

## 3. Ways to build it

| Way | Trade-off |
|---|---|
| **A. One boss with a trailing body (picked)** | Combos, break bar, blue attacks and the second phase already exist for dungeon bosses. The body needs its own hit rule |
| B. A chain of separate parts | Area skills would hit many parts at once, auto-aim would jump between coils, slowest on phones |
| C. A separate arena | Easiest, but there would be no shore, which breaks the territory rule |

The user picked A on 2026-12-28.

## 4. Before the fight

### 4.1 First sight (agreed)

- Plays the first time the lake comes on screen on Apex, once per world. It cannot be skipped.
- Worlds already on Apex get it too, even if the player has been to the lake: it plays the next time the lake is on screen, or right after loading beside it.
- Drawn in the normal world, about 7s:

| Time | What happens |
|---|---|
| 0s | Sound drains away. The camera glides to the still lake |
| 2s | One black coil breaks the surface, slides on and on, and sinks |
| 4s | The full shadow swims slowly in a circle below, nearly as long as the lake |
| 6s | It goes still. Two eyes open under the water, then nothing |
| 7s | The camera returns and the sound comes back |

- The world is frozen while it plays, so nobody gets hurt. If the player is fighting, or another scene is playing, it waits.
- No name and no text.
- **My call:** "on screen" means a point at least 120 px inside the water is in view, so a sliver of shore doesn't start it. The view steps back enough to show the whole lake.
- **My call:** it is saved as seen when it ends. Closing the game halfway plays it again.

### 4.2 Glimpses (agreed)

- While the lake is on screen, a part of Kiyo shows every 6 to 14s: a coil rolling over, a tail sliding under, a long shadow, or a line of bubbles. Never the whole body.
- **My call:** fish stop leaping in this lake for 5s around each glimpse.
- **My call:** glimpses start only after the first sight has played.

### 4.3 Waking (agreed)

| Time in the lake | What happens |
|---|---|
| 0s | Water sounds fade |
| 1s | A shadow circles the player |
| 2s | Kiyo attacks and the fight begins |

- Only the lake counts, not the rivers. Getting out starts the count again.
- After a win Kiyo rests for **3 minutes**, counted in play time, saved with the run. The shadow still moves, but stepping in does nothing.
- **My call:** the count stands still during scenes, talks and menus, and while the player sits at a fire.

## 5. The fight

### 5.1 Territory (agreed)

- Kiyo's head never leaves the lake by more than 150 px, and only during an attack.
- When the player is more than 150 px from the water, Kiyo sinks and heals to full. **My call:** this takes 1.5s, so one bad dash doesn't end the fight.
- Kiyo attacks only the player. Enemies, residents, Snow and beasts are never hit or targeted. Beasts can hurt Kiyo.
- **My call:** other enemies behave as always, but none respawn within 900 px of the lake during the fight.

### 5.2 Body

- The head is the boss: auto-aim, brackets, elements, wounds and stuns all use it.
- The body follows the path the head swam, about 1100 px long, thickest in the middle. Black scales with a faint cold sheen, pale eyes.
- Hits on the body deal half damage, at most once per swing, shot or skill, and never together with a head hit from the same attack. They don't fill the break bar or put out blue marks.
- The body never hurts by touch and never blocks the player.
- Parts under water are drawn as a shadow. While the head is under water nothing can hit Kiyo.

### 5.3 Attacks

Variations are agreed. Each has its own first sign, so no two look alike.

| Type | Attack | First sign | What happens |
|---|---|---|---|
| Red | Strike | Head pulls back into an S | One fast lunge |
| Red, phase 2 | False Strike | The same S, but the head sways | Stops short, waits 0.4s, then lunges |
| Red | From Below | A shadow slides under the player | Jaws burst up where the shadow stopped |
| Red | Tail Sweep | The tail lifts out of the water | A wide sweep across half the lake |
| Gold | Coil | The body rings the player and closes | Holds and squeezes |
| Gold, phase 2 | Double Coil | Two rings, one inside the other | Two parries, 0.6s apart |
| Gold | Drag Under | The tail tip curls up behind the player | Pulls the player to the middle of the lake |
| Blue | The Lake Tightens | Kiyo circles the whole lake | Closes in; venom floods the water |
| Blue, phase 2 | Venom Breath | Head rises high, throat swells | Poison mist over the lake and shore |
| Normal | Tail Flick | A small ripple | A quick slap |
| Normal | Snap | A short hiss | A short bite up close |

- **Answers stay the same as everywhere:** dash red, parry or evade gold, hit blue. A perfect dodge, a parry and the class versions of it all work.
- **Few normal attacks (agreed):** about 1 in 7.
- **Coil** replaces the usual gold knockback: the player is held for the normal 1.4s gold stun and squeezed in time with a heartbeat. The damage is one gold hit, split over the squeezes. **My call:** 0.5s of safety after any hold, so it can't chain.
- **Drag Under** uses the same stun and ends in the middle of the lake.
- **Blue:** the usual rules (1.75s, 2 normal hits or 1 heavy, E or ultimate, first after 12s, then every 15s at most). It reaches the lake and 150 px of shore. The head stays within reach of melee classes the whole time.
- **From Below** may only follow the player into water or onto the shore strip.
- **Openings:** combos of 1 to 3 attacks, then 1.4s of rest with the head low and close.
- **Break bar:** as for dungeon bosses. When it fills, the head falls on the nearest shore for 4s and takes 30% more damage.

### 5.4 Second phase (my call, from the approved list)

At half HP Kiyo roars, the water darkens and the marked attacks join. Warnings are never darkened.

### 5.5 Poison

- **Agreed:** red, gold and blue hits poison the player. Normal hits don't. A dodged or parried hit adds nothing.
- One dose per hit, 3 at most. Each new dose starts the time again: 6s.
- Each dose drains 0.7% of max HP per second.
- **Agreed:** it doesn't cancel Heal, and it can't take the last HP.
- **My call:** it ignores defense and shields, doesn't set off Untouchable, Totems or other rescues, and doesn't count as being hit. It ends when Kiyo is beaten, not when the player runs.
- Shown with an icon and dose count beside the other status effects, a green tint on the drained part of the HP bar and small bubbles on the player.

### 5.6 Strength

- **Always level 85 (agreed).**
- Harder than every dungeon boss, a little easier than Zen, about 2 minutes at level 85.
- Start values: 75 player hits of HP, 6 enemy hits to defeat the player, damage ×0.6. Zen's are 81 with 10% less HP and ×0.8.
- Losing costs the usual levels. Kiyo heals and the 3 minutes do not start.
- **My call:** Kiyo counts as a boss for titles that name bosses and for Totems, but not for dungeon titles, and drops no Penta Crystal.

## 6. The ending (agreed)

At 0 HP the player and the world stop, and the screen goes dark. Kiyo is never killed.

| Time | What happens |
|---|---|
| 0s | Black. Only water dripping |
| 1.5s | The head rises out of the dark, far too large, without a wound |
| 3.5s | It looks at the player for a long moment. One slow breath |
| 5.5s | It lowers and slides under. The body keeps following, and following |
| 8s | The water is flat. The world comes back |

- 3D, with a 2D version for the Cinematics switch and weak devices, like the ultimates.
- Plays on every win. **My call:** full length the first time; later wins use a 3s version. Neither can be skipped.
- **My call:** poison is gone, the player stands on the nearest shore, and the rewards wait there.

## 7. Rewards (agreed)

- **First win:** the hidden title **What the Lake Let Go**. While worn, water no longer slows the player or shortens dashes, rivers included.
- Hint while hidden, standard: "Some water is still because something in it is waiting." Simple: "Do not swim in the big lake."
- **Every win:** exp worth 10% more than a Legend of level 85 on the same map, dropped on the shore. Since 2026-12-29 also at most one item (docs/specs/items.md §3).

## 8. Sound

- Follows "Big-moment sound" in GDD §12.1. No drums except the heartbeat in Coil.
- **Beds:** a quiet underwater hum near the lake after the first sight; moving water under the whole fight, louder with Kiyo's speed.
- **Every attack** gets its own water sound for its first sign and its hit: a slow drain for the S, rising bubbles for From Below, a long tearing splash for Tail Sweep, wet rope and heartbeat for Coil, a deep gulp for Drag Under.
- **Hiss:** real snake, slowed down for size.

| Recording | License | State |
|---|---|---|
| [Underwater loop, DCSFX](https://freesound.org/s/366159) | CC0 | Checked |
| [Underwater with large bubbles, Sclolex](https://freesound.org/s/261002) | CC0 | Checked |
| [Hissing snake, Garuda1982](https://freesound.org/people/Garuda1982/sounds/541656/) | CC BY 4.0, needs credit | Checked |
| 40 water, splash and slime sounds, rubberduck | CC0 according to our own CREDITS.md | Already in the game |

- Sources go in a `CREDITS.md` next to the clips. The hiss also needs its author, license and a note that it was changed.
- Nobody has listened to these yet. The user listens before any sound is final.

## 9. Saving

- Saved per run: first sight seen, first win, time left of the 3 minutes. Older saves start with none of them.
- Closing the game during the fight puts Kiyo back to sleep at full HP. The player loads on the nearest shore. **My call:** poison is not saved.
- Damaged values fall back to the defaults.

## 10. Phone and speed

- No new button: everything uses the buttons that exist.
- The closer phone camera steps back while Kiyo attacks, and shows the whole body ring during Coil and the lake during blue attacks.
- Glimpses, sheen and bubbles are reduced on weak devices. First signs never are.
- The poison icon and name banner follow the phone sizes. Both scenes and the fight are added to tools/scenes/phone.mjs.

## 11. Next update: three items (agreed)

Built on 2026-12-29. Their full design is in docs/specs/items.md, which wins wherever it differs from this list.

- **Lucky Clover:** the next Legend surely drops a Penta Crystal. 50% from every dungeon boss chest, carry 1, not usable on Casual.
- **Meat Bait:** up to 5 awake commons or elites come and eat for about 6s; the first hit on them counts as a sneak attack. Used at Lake Stillwater it wakes Kiyo at once, even while resting, and its text says so. Carry 5.
- **Gate Keys (B, A, S):** open an extra gate where the player stands, on Apex only. S from level 70. Carry 2.

Part 2 leaves one way in for the bait: waking Kiyo without the 2s and the rest.

## 12. Parts

Each part has its sounds, both text versions, tests, phone check, screenshots and GDD updates, and waits for approval.

| Part | Contents |
|---|---|
| 1 | The lake's bed, glimpses, the first sight, its save flag |
| 2 | Body and hit rule, waking, territory, poison, red and normal attacks |
| 3 | Gold and blue attacks, break bar on the shore, second phase |
| 4 | The ending in 3D and 2D, title, exp, 3-minute rest, balance |

**Tests to write**
- The first sight plays once, also on an older Apex save, and never in a fight.
- 1.9s in the lake is safe, 2s is not; rivers and leaving reset it; no waking during the 3 minutes.
- Kiyo never hits anyone but the player, and nothing reaches Qyrie's campfire.
- An area skill of every class hits the body once at most, and not together with the head.
- Poison: 3 doses at most, leaves 1 HP, keeps Heal going, never spends a Totem.
- At 0 HP Kiyo is alive, and the exp is 1.1 Legends.
- The title removes the slowdown only while worn.
- A save during the fight loads on the shore with Kiyo asleep.
- Random bots with all six classes, looking for ways to hit Kiyo without being reached.

## 13. Left to the builder

File layout, how the body stores its path, exact combos and weights, and the shapes and colors, within the rules in CLAUDE.md. Numbers go in a data file of their own for Kiyo.

## 14. Second round: a snake to be afraid of (2026-12-28)

**What the user said (agreed):** the round eyes looked goofy. Movement must be smooth and flowing, with better attacks. The snake is enormous, so it must never be seen from head to tail; head and tail come out of the water separately. The lake itself may change for this boss.

| What films and animals do | What Kiyo does now |
|---|---|
| Fear grows while the animal stays hidden (Jaws) | Only parts break the surface. The rest is shadow, wake and sound |
| Stillness, then one very fast strike (rattlesnakes) | The neck folds into an S and holds; only the strike is fast |
| Swimming snakes push a wave back along the body, wider toward the tail | The same wave runs through neck, humps and ring, and grows with speed |
| Weight comes from slow, heavy coils that slide over each other (Anaconda) | Coils roll and squeeze in pulses; a second coil rolls behind the head in the ending |
| Rattlesnake Jake frightens with his eyes (Rango) | Narrow, slanted ember eyes with slits under a heavy brow, lit from inside |

**My calls**
- The head and neck are one part, about 750 px at most. Ring, sweep, slap, tail curl and rim are parts of their own that rise and sink. No body follows the head's path any more (replaces §5.2).
- The first sight is 9s: wake, back, long shadow, eyes (replaces the table in §4.1).
- The first sight never plays while a story campfire or Ebba on her way home is on screen, so it can't break into Qyrie's memory. It plays the next time the lake is in view without them.
- New glimpses: a row of humps, and two eyes that blink (adds to §4.2).
- Red eyes open in the circling shadow just before the first strike.
- The lake grew to the west, to 396 to 615 px. It has ledges, a dark middle, drowned trees, ribs and a shed skin. Qyrie's campfire is still out of reach.
- The ending starts and ends with two eyes far away in the dark, and the jaws open once (replaces the table in §6). Lengths and beats stay.
- The head is bigger, so it is a little easier to hit (48 px instead of 40) and rests a little farther from the player. Damage, the timing of the signs and rewards did not change, and bots need as long as before to win.

## 15. Third round: heavier, and still there (2026-12-28)

**What the user said (agreed):**
- The ending was underwhelming: the eyes did not match where the snake came up or went down, the background was plain, and the open mouth looked bad. New ending: the head barely above the water, staring at the player, then sinking very slowly until it is gone.
- No snake sounds were heard. The water sounds are fine and stay.
- After a break the neck lay on land, cut off from the body. A tree stood on the shed skin.
- Other enemies must fear the lake and not follow the player in, with a scared face.
- From ten ideas they chose eight: the coil that wraps the player, the whirlpool, heavier strikes, the changing lake in phase 2, Snow senses it, it watches you, the world reacts, and signs that it is still there. Not chosen: marks left by the fight, and variations of the ending.

This replaces the ending in §6 and §14. Lengths (8s and 3s), dark start, 3D with a 2D backup, no skipping and waking on the shore stay.

**My calls**
- The ending shows the far shore at night: moon, clouds, four rows of snowy forest, bank and reeds, with their reflection. The 2D version uses the same shore and the same movement as the 3D one.
- The snake sounds are real recordings (CC0), slowed down, because it is far bigger than any real snake.
- After a break the head slides back along its own neck before it swims on.
- Enemies stop 70 px from the water, or 210 px while Kiyo is awake. Hitting them there makes them run off, so the shore is no safe spot to shoot from. Bosses are not afraid.
- Drowned trees and torn lily pads are only for the eye: they block nothing. The trees turn see-through while a warning is on, and stand again the next time the player comes to the map.
- The fresh skin appears once, after the first win. The slow wake follows after every win.
- Damage, timing of the signs, rewards and the 3 minutes did not change.
## 16. Fourth round: what breaks the spell (2026-12-28)

**What the user said (agreed):**
- Outside the lake, tails came up out of the ground instead of the water.
- When the player left its range, Kiyo vanished out of thin air. It must withdraw where they can see it.
- In 3D ultimates it became two, a head and a piece of its body, with the head turned sideways and flat.
- The player's HP bar covered enemies. It should be more like the one in Genshin Impact, not too big and not too small.
- The poison on the HP bar must look like the amount it will take.
- They left the answers to me ("your own ideas and research findings").

**My calls**
- Nothing comes up out of the ground. Tails and coils rise in the lake, slide over the shore and slide back. The head bursts out of the water at a player on land instead of coming up under them.
- The shore stays in reach (150 px), so standing outside is still no safe spot.
- Leaving is a small copy of the ending: back along its own neck, a stare, eyes last, then a shadow that swims off. Coming back in time turns it around with the HP it had. After that it heals in full, as before.
- The 3D ultimates got their own model of Kiyo, because turning the flat drawing into a figure only works for round bodies. Head and body are one target there, so an ultimate no longer hits it a second time through the body.
- The HP bar is 250 × 12 px instead of 360 × 22 px, lower on the screen, and the level lost its box. Genshin's bar is taken from general knowledge, not from measured numbers.
- The poison is drawn as the last piece of the HP itself, striped, up to the HP it will leave.
- The damage Kiyo deals, the timing of its signs, its rewards and the 3 minutes did not change.

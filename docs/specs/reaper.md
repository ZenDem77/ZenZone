# Spec: Reaper

Status: **built in full on 2026-12-27, waiting for the user to play it.** The user approved the 3D pictures and asked for the whole class at once. Two wishes changed the scene: 3D instead of drawn art, and nothing but the eye in a pitch black void during the eye shots. Where this spec and the game differ, the game and GDD §4 are right.

- **Agreed** marks what the user decided. Everything else is proposed.
- Damage is counted in normal hits: ×1 is one plain hit of a class with the same damage stat.
- The numbers below are the built ones. The first guesses were too strong once E was there (up to 166% mastered) and were lowered with the damage model.
- Comparisons with other classes are only for this spec, never for game texts.

## 1. The idea

A laughing, blood-loving maniac with a scythe, whose fighting is far more precise than he looks.

**In one sentence:** you spill your own blood in the right combos so that you can tear enemies open and drink it back.

**Agreed**
- A crazy, laughing psycho who loves blood. Two-handed scythe, never thrown.
- Built around combos, following Danjin (Wuthering Waves) closely.
- One path. The E skill comes at level 20 instead of 50.
- The same damage targets as the Ronin: about 90% played badly, 100 to 110% decently, 120 to 130% mastered.
- Dark crimson blood; heavy sprays, wounds and stains, but no organs and no severed limbs.
- Self-damage stops around 30% HP, and he has heals built in.
- Automatic targeting in the style of Mobile Legends.
- The heavy makes him vanish for a moment and hits many times, with shakes and one damage number per hit.
- Good combos make him laugh like a maniac. Bad ones make him furious at the player.
- An 8s ultimate in **3D**, cinematic with anime impact frames, that opens on his closed eye and ends with the world as his eye. It deals no damage: he bleeds, takes much less damage, and his attacks get stronger, larger and wilder for a while.
- The ultimate charges at least twice as fast as others and has a 24s cooldown that starts when it is used.
- In the ultimate he has human proportions but no visible face: a dark hooded figure with **one** glowing red eye. Everything else about him stays dark.

**The rule he bends:** E costs blood instead of having a cooldown, comes at level 20, and skips the 0.42s cast pause, which would break every combo.

## 2. Spilled blood

HP he spends stays on his HP bar as a dark section, up to 18% of max HP. It has two marks: **half** (9%) and **full** (18%). Drops of blood circling him and stains on the blade show the same thing beside him, and each mark has its own sound.

| Event | What happens |
| --- | --- |
| Third click of a combo hits | Spends 3% of max HP |
| Each E cut hits | Spends 3% of max HP. A miss costs nothing |
| Heavy attack | Drinks the spilled blood back as HP |
| Hit by a normal attack | Loses nothing |
| Hit by red or gold | Loses one step (6% of max HP) |
| Hit by blue | Loses two steps (12%) |

- **30% floor:** his own attacks and bleeding never take him below 30% of max HP.
- **At or below the floor** his attacks are free and take blood from the enemy instead, filling the dark section at half speed. Without this he could never heal again once he was low.
- It never fades with time, is part of the saved moment and empties on death.
- Spending HP does not cancel Heal (Z), does not count as being hit and cannot kill him.

## Second round (approved 2026-12-27, replaces the older text below where they differ)

Built numbers are in GDD §4.

1. **Built:** weaker spam, E alone never advances, Carve (`L E`), Open Wound leads into the second click, Encore only after a finished combo, three Drink levels (Sip, Gulp, Drain) with 0.35s, 0.6s and 0.85s, laughing only in the ultimate.
2. **Built:** charge feel with three heartbeats, level names, a short freeze and zoom to his eye when Drain is released, full blood shown on the target's brackets, signs for each combo step, for finished combos with a counter and for dropped ones.
3. **Built:** the scythe redrawn like Shinoa's, black with a dark red edge and a spine-like shaft, growing with each class; the user approved the pictures.
4. **Built:** a combo page in the Bandage Notes with every combo visible from the start, its buttons, effect, total damage and the level it needs.

## 3. Combos

`L` is a click and `E` is the skill. What E does depends on when it is pressed.

| Level | Input | Name | Damage | What it does |
| --- | --- | --- | --- | --- |
| 1 | `L L L` | Swings | ×0.5, ×0.5, ×1 | Three different swings; the third reaches all around him |
| 1 | Hold `L` | **Drink** | see §4 | Spends spilled blood |
| 20 | `E` | Pounce | ×0.65 | Lunges up to 180 px to the target. Enters a combo as if two clicks were done |
| 20 | `L L E E` | **Open Wound** | ×0.65, ×0.65 | The second cut wounds: the enemy takes 20% more damage from him for 12s |
| 20 | `L L L E E E` | **Butchery** | ×0.75, ×0.75, ×0.8 | The most damage and the most blood |
| 20 | Perfect dodge or parry, then `E E` | **Payback** | as Open Wound | Skips the clicks |
| 50 | After a full Drink, `E E E` | **Encore** | as Butchery | Skips the clicks |

- **The loop:** Open Wound (6%) and Butchery (12%) fill the blood exactly once, then Drink.
- **The decision:** wound a new enemy or finish the old one; drink half now or risk everything for a full one.
- A click comes every 0.42s and an E cut every 0.45s. The combo restarts after 1.2s without an attack.
- **Agreed: dashing never resets a combo.** The combo timer stops during a dash or parry, and afterwards he has a grace period of 2.5s (1.5s at first) to go on from the same step. Later agreed too: a perfect dodge or hook counts as a step, a cut cancelled by a dash is not lost, a red hit takes one step and a gold hit two (GDD §4). `L L`, dash, `E E` is still Open Wound.
- Range 150 px and 160°; the third swing 160 px all around. The target takes full damage, everyone else 40%, and 35% from Drink.
- Every cut of a skill is a real hit with its own damage number.

## 4. Drink, the heavy attack

He vanishes, cuts from every side at once, and appears again behind the target.

| | Half blood | Full blood |
| --- | --- | --- |
| Charge | 0.35s | 0.6s |
| Gone for | 0.3s | 0.5s |
| Hits | 5 of ×0.35 | 9 of ×0.32 |
| Area | 170 px around the target | 230 px around the target |
| From level 50 | | A last burst for ×1.2 to everyone in the area |
| HP drunk back | All of it | All of it |
| Extra heal | 3% of max HP if a wounded enemy is hit, once per Drink | the same |

**How it looks (agreed: vanishing, many hits, shakes, many numbers)**
1. **Vanish:** one stretched drawing toward the target, then only a dark smear and his laugh stay behind.
2. **Cuts:** a thin dark slash for every hit, each at its own angle. Every hit gives a small shake along the direction of its cut, about 0.02s of hit-stop, and pushes the enemy's picture a little.
3. **Numbers:** one per hit, fanned out so that none covers another, the name or the HP bar. The last one is larger.
4. **Return:** he lands crouched with his back to them, everything holds for a moment, then the blood bursts from all cuts at once with the largest shake.

- He cannot be hurt while gone, but this does not count as a perfect dodge.
- With less than half blood the heavy is one plain swing for ×0.6.
- Drink breaks a blue attack once, like any heavy. Its hits do not count as separate hits there.
- The screen shake setting also controls all of this.

## 5. Space: Hook

He catches the gold attack with the crook of the scythe and swings the attacker around him. It stuns for 0.6s, or 1s for a press in the last 0.15s, refunds one dash charge and gives 0.4s of invincibility. Bosses and Zen are not moved; he swings himself around them instead. `E E` right after is Payback.

## 6. Target lock

**Agreed:** automatic targeting like Mobile Legends, so that his aim is ready for phones.

- **Who:** the enemy he is fighting, then a boss, then the nearest. This is the order approved in GDD §16.
- **Lock:** stays until the enemy dies or is more than 420 px away.
- **Switching:** pointing at another enemy on a computer, tapping them on a phone.
- **Attacking:** swings, E and Drink turn to the target, with a step of up to 40 px to stay in reach. Swings still hit everyone they touch. Without a target he attacks toward the mouse.
- **Dash** never aims by itself.
- **Marker:** four bone-white brackets around the target, below warnings.
- Built in `aimPoint` and `aimAngle` so that the phone version can use it for every class later.
- **Not included:** the movement stick and touch buttons, which are part 2 of the phone plan. Until then he cannot be played on a phone.

## 7. His temper

**Agreed:** he laughs in good combos and is angry in bad ones.

| Play | What he does |
| --- | --- |
| One finished combo | A grin |
| Two in a row | Laughing; wide eyes, shoulders shaking |
| Three or more | Zack-like, screaming laughter that runs through the attacks; head thrown back in every pause |
| Combo dropped after spending blood | The laugh stops dead. He clicks his tongue and glares at the screen |
| Hit by red or gold in a combo, or three drops in a row | He yells at the player |

Lines appear as text above him with a growl, in the style of the game's other spoken lines:

- "This bitch fucking sucks."
- "Who the fuck is holding the controls?"
- "I bled for THAT?"
- "Press the damn button!"
- "My blood. MY blood. And you wasted it."
- After a good combo that follows: "...Okay. Again. AGAIN!"

- At most one line every 12s, never the same twice in a row, never during another character's line, and never covering a warning.
- **Strong language** is a switch in the comfort settings. On is the original; off uses milder lines such as "This one sucks."

## 8. The path

| Level | Class | What it gives |
| --- | --- | --- |
| 1 | **Reaper** | Swings, Drink, Hook, target lock, spilled blood |
| 20 | **Laughing Reaper** | **E and its combos.** Passive **Hysterics:** each finished combo makes him 4% faster at attacking, up to 3 times. A dropped combo resets it |
| 50 | **Crimson Psycho** | Full Drink ends in a burst; Encore; the passives Scent, Dread and Not Done Yet |
| 75 | **Death** | **Agony Divine (Q)**, §9 |

The name Death is the user's choice. Laughing Reaper and Crimson Psycho are proposed.

| Minor | Level | Change |
| --- | --- | --- |
| Louder | 30 | Hysterics 4% → 5% each |
| Deeper | 40 | Full Drink 9 → 11 hits |
| It Won't Close | 60 | Wound 12s → 16s |
| Seconds | 70 | Last cut of Butchery ×0.8 → ×1.2 |

**More passives from level 50 (agreed; Scent moved here from level 20 on 2026-12-29; labels Tracking, Fear and Last stand)**
- **Scent:** wounded enemies leave a faint dark trail and stay marked at the edge of the screen. **Agreed: they cannot heal** while the wound is open, neither by themselves nor through a Mender.
- **Worse and Worse (label Combo streak, agreed 2026-12-31):** each finished combo makes the last cut of the next one 10% stronger, up to ×10. A red, gold or blue hit, a dropped combo or 9s without one ends it. Chosen over a flat damage bonus, because it rewards clean play most.
- **Dread:** enemies that notice him tremble and stare instead of attacking. Only the ones he hits fight back; the others keep trembling until they are hit too.
  - Bosses, Zen, quest enemies that come in waves or attack someone else, and the Legend a whistle calls are not afraid.
  - An enemy he has hit is afraid again once it has walked home.
  - Unlike the Ronin's Unseen, they see him and show their fear: wide eyes, shaking, small steps back. Hitting one does not wake the others nearby.
  - Trembling must never look like an attack windup.
- **Not Done Yet (label Last stand):** a hit that would kill him uses up his spilled blood instead and leaves him at 10% HP. It needs at least half blood. Once per boss fight; everywhere else once every 90s.

**Stats:** class id `scythe`; damage ×1, HP ×1, defense ×0.8, move speed 200.

- **Best at:** long fights, wounded groups, recovering in the middle of a fight.
- **Hurts:** often low on HP by choice, and a dropped combo leaves him hurt with nothing for it.

## 9. Ultimate: Agony Divine

**The story in one sentence:** he hurts himself so badly, and enjoys it so much, that the whole world becomes small.

For 12s afterwards:
- He takes **70% less damage**. At the 30% floor he then survives about as much as he would at full HP. Red and gold hits still stagger him, but only half as long. A red hit takes no combo step and a gold hit only one.
- He bleeds 2% of max HP per second into spilled blood, down to the floor.
- His attacks deal 20% more damage and are **enhanced** (below). The ultimate itself deals none.

It needs no target in an area, only a fight.

**Charge and cooldown (agreed)**
- **Charge:** about 22 normal hits instead of the usual 41 to 57, so roughly 10s of steady fighting. It also charges while the effect is active.
- **Cooldown:** 24s from the moment it is used (20s at first). The effect takes the first 12s, which leaves 12s without it. The scene does not count, because the game clock is stopped.
- **What this means:** in steady fighting the effect is active up to 50% of the time. Its damage bonus is therefore 20% and not the 35% first planned. The damage model decides the final number, counting the larger range too.

### Enhanced attacks (agreed: animation, range and shakes, not only numbers)

| Attack | Normally | During Agony Divine | How it changes |
| --- | --- | --- | --- |
| First two swings | 150 px | 210 px | He throws his whole body into them; a second blade of blood follows each cut |
| Third swing | 160 px around | 240 px around | Two full turns, and the ground is scored in a circle |
| Pounce | 180 px | 260 px | He tears forward on all fours, dragging the scythe |
| Open Wound | 150 px | 210 px | The two cuts cross, and the wound sprays |
| Butchery | 150 px | 230 px | Three new moves: a rising hook, an overhead chop, and a leap that drives the blade into the ground |
| Drink, half | 170 px | 240 px | Several blood shadows of him cut at the same time |
| Drink, full | 230 px | 320 px | The same, and the last burst throws up spikes of blood |

- **Shakes:** about 1.6 times as strong, with a short zoom on the last hit of every combo. The strongest stay within the game's limit and follow the screen shake setting.
- **Sound:** every enhanced attack gets a deeper, wetter layer, and he laughs through all of it.
- **Himself:** blood runs up the blade instead of down, his eyes leave streaks, and his outline trembles. The last 2s flicker as a warning that it is ending.
- The timing of the combos stays the same, so nothing has to be learned again.
- Enhanced effects still stay below warnings.

### The scene, 8s (agreed: 3D, from his eye to the world as his eye)

**In one sentence:** he hurts himself until the whole world becomes his eye, with him as its pupil.

One shot without a cut. The game clock is stopped.

| Time | Picture | Camera |
| --- | --- | --- |
| 0–1.0s | The fight goes black. His **closed eye** alone in a pitch black void, the lid trembling: no skin, no brow (agreed). One heartbeat | Very close, drifting in slowly |
| 1.0–1.8s | **It snaps open.** The iris is gray, and in it the reflected blade comes closer | Holds its breath |
| 1.8–2.6s | **The blade goes in, unseen.** Only the eye shows it: the pupil shrinks to a dot, veins swell, and red bleeds through the iris until it glows. The scream breaks into laughter | Trembles, and the space behind stretches (dolly zoom) |
| 2.6–3.2s | Ink-style impact frames, then all of him: arched backward, the scythe through him, black against red light, one eye burning | Shoots backward out of the eye |
| 3.2–5.4s | **The pull-out:** past the enemies, trees and kingdoms, through three layers of cloud, to the curve of the world | Keeps racing backward |
| 5.4–6.8s | Silence. From that tiny dot, red spreads over the land in fibers like an iris. **The whole world is his eye, and he is its pupil** | Almost still |
| 6.8–8.0s | **The world blinks.** Two lids of dark cloud close, and behind them is the exact fight again, him bleeding | Falls through the closing lids |

- The world as his eye replaces the blood giant.
- The glowing eye is his left one. The other stays under the hood's shadow.
- His pain and laughter are told by the eye, the arched body and the sound, never by a face.

### When the full scene plays (agreed)

There is the full 8s scene and a **3s version**. Both give exactly the same effect.

| Where | Full scene | 3s version |
| --- | --- | --- |
| **Boss fights** (dungeon bosses and Zen) | The 1st use, then again after two short ones: 1st, 4th, 7th and so on | Every use in between |
| **Everywhere else** (the map and normal dungeon rooms) | The first use, then again once its own 40s cooldown is over | Every use during those 40s |

- The 40s start when the full scene is used and run on the game clock. After **5s out of combat** they end at once, so the next fight opens with the full scene.
- This only decides which scene plays. The ultimate's own 24s cooldown does not change.
- Every boss fight starts counting from the beginning, also after a defeat. The count and the 40s are part of the saved moment.

**The 3s version**

| Time | Picture |
| --- | --- |
| 0–0.6s | The closed eye snaps open |
| 0.6–1.1s | It turns red, and the scream breaks into laughter |
| 1.1–2.2s | One fast pull-out through the clouds until the world is tiny |
| 2.2–3.0s | A blink, and back in the fight |

It has no impact frames, and the world does not become his eye, so those stay special to the full scene.

### Why it will feel huge

| Technique | How it is used |
| --- | --- |
| **Things pass the camera** | On the way out, clouds, wind streaks and birds enter at the edges of the picture and rush toward the middle; on the way back they fly outward. This movement against the camera is what shows speed |
| **Layers at different speeds** | Three cloud layers, the nearest fastest and the farthest almost still |
| **Known sizes in steps** | Each stage has something the player knows: his eye, him, an enemy, a tree, a kingdom |
| **Even growth** | The view grows by the same factor each moment, with a slow start and a hard stop, so the distance feels endless |
| **Haze** | Far things turn pale and lose their outlines |
| **Big things move slowly** | The red fibers and the lids of cloud cross the world slowly, with shadows moving over the land |
| **Late sound** | The clouds closing are heard about 0.3s after they are seen |
| **Contrast** | One still, silent moment before the blade and one at the farthest point |

**From the AI anime fights that went viral:** extreme close-up straight to very wide, sudden speed changes, and things flying past the lens. Only the techniques are used; everything is drawn by the game's own code.

### Look of the scene

- **Agreed:** cinematic like Moonless Night, with anime impact frames when the blade goes in and hard shadows on his body.
- **The eye must carry the scene:** wet shine, iris fibers with depth and veins. Agreed: everything around the eye is black. If it does not impress, the rest will not either, so it comes first.
- He is seen only against the light, so no part of the scene depends on a face.
- It uses the game's own 3D code, with a class of its own like Moonless Night, so that the other ultimates stay as they are.
- A simple 2D version is the backup and the choice under Cinematics, like for every ultimate.
- At most 3 full flashes per second, also counting the impact frames. Reduced Flashes is respected.
- The red light exists only while the clock is stopped, and is gone before the fight continues.
- Five quality levels, with fewer clouds and simpler light on weak devices.

## 10. Look

**Three words:** feral, filthy, gleeful.

- **Motion rule:** "loose, loose, vicious". He sways and drags the scythe, then every cut is sudden and exact.
- **Colors:** ash gray, black and dirty bandage white. Blood is almost black crimson with an ink outline, always below warnings, never a ring or a filled area.
- **Reaper:** hood, loose bandages, worn, chipped black scythe that drags on the ground.
- **Laughing Reaper:** torn long coat, wrapped arms, longer scythe with small thorns.
- **Crimson Psycho:** red cracks in the blade and a second small one, chains on the coat, one eye glowing through the bandages.
- **Death:** a broken halo of scythe blades, bandages floating as if under water, the largest scythe, with a red eye in its joint.
- No skull mask and no black reaper robe, so that he is no copy of the usual Grim Reaper or of any of the characters that inspired him.

## 11. Sound

- **Material:** rusty iron dragged over stone, and wet cloth. His voice is the second instrument.
- The laugh rises with each finished combo. Dropping one cuts it off in the middle.
- Half and full blood each have a heavy drop falling into water, full with a low tone below it.
- Every cut of Drink has its own thin scrape, and they get faster.
- The ultimate has one score of its own: heartbeat, breath, scream into laughter, wind of the pull-out, near-silence at the top.
- Only free recordings, listed in `CREDITS.md`. **A fitting maniac laugh may be hard to find for free.** If none is good enough, the user is asked before anything weaker is used.

## 12. Secret and guide

- Class Select says only: a scythe fighter who hits in sequences and pays for his skills with health.
- **What players find out:** that he notices how they play and talks to them. Nothing outside a run mentions it.
- **The guide:** a strip of bandage that comes loose at the start of a run, with notes scratched on it by himself. All chapters of a class step open together (changed on 2026-12-29).
- **Chapters:** Swings · Blood · Drink · Hook · Open Wound · Butchery · Payback · The Floor · Encore · Dread (added while building) · Agony Divine · Again, the whole loop in one fight.
- The Moon Scroll's guide code now works for any class (`data/scrollBooks.js`).

## 13. Different enough?

| | Ronin | Reaper |
| --- | --- | --- |
| Focus | Heavy attack | Combos of clicks and E |
| Resource | Moon, 6 points earned by good play | His own HP, spent and drunk back |
| How he defends | Cuts through the attacker | Hooks them and swings them around |
| Motion rule | Stillness, one cut, stillness | Loose, loose, vicious |
| Theme and colors | Moon, ink, silver, violet | Blood, bandages, ash gray, bone |
| Material of the sound | Thin steel and silence | Rusty iron, cloth and a voice |
| More passives | Reads attacks, unseen, slips while charging | Follows wounds, frightens enemies, survives a deadly hit |
| Ultimate's story | Takes the moon, gives it back | Hurts himself until the world is his eye |

**The closest point:** both fill something and spend it with the heavy attack. For the Reaper most damage must come from the combos: Drink should stay below about 40% of it. Measured: 20% to 40%.

## 14. Order of work

The user asked for all of it at once on 2026-12-27, so parts 2 to 8 were built without waiting in between.

1. Still pictures of the 3D scene, **only after the user's signal**: the closed eye, the open gray eye, the red eye, the dark figure, and the world as his eye. Then a short moving test of the eye opening and turning red.
2. Damage model at three skill levels, with corrected numbers here, and still pictures of the four looks.
3. Base class: swings, blood, Drink, Hook, target lock, temper, sounds.
4. Laughing Reaper: E, its combos, Hysterics.
5. Crimson Psycho: burst, Encore, Scent, Dread, Not Done Yet, and all minor upgrades.
6. Agony Divine: the rules, then the 8s scene in 3D, the 3s version and the 2D backup.
7. The guide.
8. Balance and bug hunt.

`docs/SPECIAL_CLASS_BLUEPRINT.md`, `docs/CLASS_BLUEPRINT.md` and the GDD are updated with the parts that change them: E at level 20, a second ultimate of 8s, an ultimate without damage and with its own charge and cooldown.

## 15. Sources

- Danjin: [Prydwen](https://www.prydwen.gg/wuthering-waves/characters/danjin), [GameWith](https://gamewith.net/wutheringwaves/article/show/45434), [gacha.gg](https://www.gacha.gg/wuthering-waves/characters/danjin). They disagree on small details.
- Zack: [Giant Bomb](https://giantbomb.com/wiki/Characters/Zack_38923). Arlecchino: [Icy Veins](https://www.icy-veins.com/genshin-impact/arlecchino-profile-talents-constellations).
- Target lock: [ONE Esports](https://www.oneesports.gg/mobile-legends/how-to-turn-on-hero-lock-mode/).
- Layers and depth: [Multiplane camera](https://en.wikipedia.org/wiki/Multiplane_camera). Stretching world: [Dolly zoom](https://en.wikipedia.org/wiki/Dolly_zoom).
- Smears and held drawings: [Smear frame](https://en.wikipedia.org/wiki/Smear_frame), [Guilty Gear Xrd](https://game.watch.impress.co.jp/docs/news/20150307_691725.html).
- AI anime fights: [the Gojo and Sukuna clip](https://www.primetimer.com/features/seedance-2-0-uses-ai-to-reimagine-gojo-and-sukuna-s-epic-fight-dividing-anime-fans), [a fight scene guide](https://seeddance2.app/blog/seedance-2-fight-scene-guide).

These were read through search results as text; no footage was watched. Even growth, late sound and slow giants are general film knowledge, not taken from these pages.

# Spec: Yori, the second boss of Moonglass

**Status:** approved by the user on 2027-01-01. Part 1 (the fight), part 2 (look and sounds), part 3 (The Old Star), part 4 (the ultimate in 2D), part 5 (the ultimate in 3D) and part 6 (balance and bug hunt, §11) and part 7 (stars and reward, §12) were done the same day, so he is finished; the playtest of parts 4 to 7 is open. The rules for every Moonglass boss are in `docs/specs/boss-arena.md`.

- **Agreed** marks what the user decided. Everything else is a proposal.
- All numbers are first values, to be measured and played, also the agreed ones if measuring shows a problem (then the user is asked).

## 1. The idea

**Agreed:** a masked weapon master with four great blades on his back. Everything he throws comes back. His ultimate joins the four blades into one giant shuriken.

**In one sentence:** the blade that misses you is not finished with you.

- **What it tests:** knowing where the blades are, and standing in the way of one on purpose.
- **The one rule of the fight:** **out is red, back is gold.** A blade flying away from him must be dodged. The same blade coming home can be parried or evaded, and then it breaks.
- **How he differs from Pash:** Pash is about telling red from gold. With Yori the color is known in advance; the question is from where and when.
- **It would fail if** the player lost track of the blades, if a hit came from behind without a warning, or if the giant shuriken looked big but felt like any other gold attack.

## 2. Who he is

- **Name (agreed):** Yori. **Title (agreed):** The Homeward Blade.
- **Nature:** silent and patient. He never chases and never hurries, because nothing he throws is ever lost. He holds out an open hand and waits for the blade to land in it.
- **Look:** a broad figure in layered dark cloth with a smooth iron mask and one thin slit for the eyes. Four curved blades stand on his back like a folded star. Hands are drawn apart from the body, so every throw can be read.
- **Colors (agreed: black iron, white-hot edges, deep crimson):** iron `#1b1a20`, cloth and inner glow `#8f1f2e`, edges `#fff3e6`.
  - **Crimson is never used on a flying blade's edge.** There it would look like a red attack. In flight the edge shows only the color of the attack: red on the way out, gold on the way back.
- **Second phase:** his mask cracks at the first ultimate, and one half falls off after the second. Behind it is a calm, ordinary face.
- **Stunned:** he sinks to both knees, his hands search the floor for his blades.
- **Beaten:** he holds out his hand one last time. A blade comes back, slows down and lies in it. He nods and sinks through the floor.

### 2.1 The thread

Every blade hangs on a thin thread of white light that runs to his hand. This is the main warning of the fight:

- A slack, faint thread: the blade is resting.
- A tight, bright thread: it is about to come home. The thread lies **exactly on the path** the blade will take, at least 0.6s before it moves.
- The path never changes after the thread is tight, like all red and gold attacks.

## 3. Numbers

| | Value |
|---|---|
| Level | **80 (agreed)** |
| Stun | **Four broken blades, 10s (agreed)** |
| Stun after answering the ultimate | **12s (agreed)** |
| HP | 260 normal hits |
| Stuns in one fight | 3 to 4, including the one from the ultimate |
| Length | 90 to 120s for a decent player |
| Damage | Red 100%, gold 150%, as with Pash, because most attacks are red or gold |
| Player stunned by his hits | Half as long as usual, as with Pash |
| Moon ranks | Half 150s, Full 100s, Golden 70s, set by measuring |

Level 80, because Pash is already at 75. Levels count as everywhere:

| Player's level | His hits | The player's hits |
|---|---|---|
| 75 | 115% | 85% |
| 80 | 100% | 100% |
| 90 | 70% | 130% |
| 100 | 40% | 130% |

## 4. How he is stunned: the four blades

- He carries four blades. **Each one can be seen and counted** on his back, in his hand or in the floor. Four small blade signs under his HP bar show the same.
- **An answered blade breaks:** parrying or evading a blade on its way home shatters it. Every class can do this with its Space skill, because all of them answer gold.
- **Damage helps too:** every 40 normal hits' worth of damage cracks and breaks one more blade, so a player who cannot parry well still gets there, only later. Damage during a stun does not count for this.
- **No blade left:** he is stunned for 10s.
- **After the stun** he pulls four new ones out of the floor. The first attack comes 1.5s later at the earliest.
- **10s fit** every combo up to The Long Way (9.4s). The 12s after the ultimate fit everything, also All of It (11.4s).
- **The line on his card:** "What he throws comes back. Parry or evade it on the way home and the blade breaks." Simple: "Stop his blades when they fly back."

## 5. Attacks

| Type | Attack | First sign | What happens | Answer |
|---|---|---|---|---|
| Normal | Needles | Two fingers raised beside the mask | Three small knives in a fan. They do not come back | Walk between them |
| Normal | Short Cut | A short pull of the elbow | One quick cut in front of him, only when the player is close | Step away |
| Red, then gold | Straight Throw | One blade drawn back over the shoulder | A blade flies through the player's place to the edge and sticks there. 0.8s later it comes home through the place where the player now stands | Dodge, then parry or evade |
| Red, then gold | Wide Moon | The blade held far out to the side | The same in a great arc, shown on the floor | Dodge inward, then parry or evade |
| Red, then gold | Anchor | A blade lifted straight up | It falls on the player's place (circle of 110 px) and stays in the floor. 1.2s later it is pulled home | Dash, then parry or evade |
| Red | Iron Wheel | Both arms crossed, blades unfold | The blades spin once around him, 200 px, only when the player is close | Dash |
| Gold | Reach | An open hand stretched toward the player | He steps in once and cuts with the blade in his hand | Parry or evade. This breaks the blade too |
| Blue | Mending | He kneels and lays his hand on the floor | Only when a blade is missing. An ordinary blue attack (1.75s). Broken: one more blade breaks. Not broken: he gets one back, and a ring pushes the player away | Hit him |

**Signature, Four Roads Home:** he throws every blade he still has to different sides, as red lanes that are all shown first. They stand in the edge around the player. Then they come home **one after another, 0.7s apart**, each on its thread. Whoever answers all of them stuns him at once. It comes about every 26s and only while he has at least two blades.

**Normal attacks are very rare (agreed):** Needles and Short Cut only fill a quiet moment now and then, at most one every 20s, and are never part of a normal combo.

**Fair:**

- Two attacks that need an answer are never closer than 0.45s.
- A combo has 2 to 3 attacks (4 in the second phase), then an opening of at least 1.4s.
- A blade that comes from outside the screen shows an arrow at the edge of the screen, in gold, together with the tight thread.
- **Gold blades are big (agreed 2027-01-01):** before a blade flies home it opens into a star with three arms, 98 px around its middle. (First built at 150 px, 75% of Iron Wheel, then made 35% smaller on the user's wish.) It opens during the last 0.4s before it moves, and the lane on the floor shows its full width from the start. Measured with a player who walks aside 0.25s after the thread tightens: single blades hit 2 of 36 times with the first small blades, 26 of 36 at 150 px and 12 of 36 at 98 px (all of them Anchor). Walking away or dashing breaks no blade.
- Blades on the way out stay small, with two arms. So the shape also says: small and red is out, big and gold is back.
- With blades away he stands still, so close-range classes can hit him while they wait. Standing beside him is risky for a reason: every thread ends there.

### 5.1 Second phase, after the first ultimate

- **Crossing:** two blades come home together on **curved** paths from two sides, 0.6s apart. The curved threads show both.
- Single blades may come home curved as well.
- Combos may have 4 attacks. Four Roads Home comes home in curves.
- With only one blade left, he uses the single throws.

### 5.2 The look of his attacks

Built on 2027-01-01 after the user asked for stronger attacks. These eight changes left colors, hit areas and timing alone; the bigger gold blades came right after them.

- **Answer:** the star is cut apart during the usual short stop. Its arms keep their full size and spin past the player, with splinters, cut and ring as large as the star, the thread whips back and jerks his arm. The fourth blade gets a bigger cut and a shake.
- **Throws:** Straight Throw is thin and leaves dust, Wide Moon leaves a glowing crescent, Anchor throws stone into the air.
- **Return:** he leans back and pulls, light runs along the thread, the blade unfolds into a star with its own sound and tears loose. In his hand it folds up again, with a tiny shake.
- **Four Roads Home:** the floor goes dark, the threads form a web, and the next blade glows.
- **Crossing and Four Roads Home:** the first path is bright, later ones are dimmer until 0.6s before they arrive.
- **Iron Wheel:** a ring of steel, wind and a cut in the floor that fades. **Reach and Short Cut:** one broad stroke, with afterimages on Reach. **Mending:** light runs through the floor into the rising blade.

What other games taught us:

- [God of War's axe](https://gamedeveloper.com/design/recalling-the-leviathan-axe): it wiggles for about 0.1s before it tears loose, the launch and the catch are hard snaps, the camera shakes a little, and the sound travels with the axe.
- [Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/): effects must match the hit area, and the most important moment gets the most attention.
- [Telegraph shapes for top-down bosses](https://gamineai.com/blog/enemy-telegraph-shape-language-top-down-boss-fights-fast-visual-consistency-audit-2026): colors keep their meaning, and side effects step back while a warning shows.

## 6. The ultimate: All Roads Home

**Agreed:** twice per fight, at 75% and at 25% HP (changed by the user on 2027-01-01, before: once at half HP). He joins the four blades into a giant shuriken and throws it as a gold attack. The player gets control back at the throw and can answer it. Answered, it turns around, hits him and shatters, and he is stunned for 12s. Missed, it is a heavy hit, but never deadly from above half HP. It plays in 3D with a 2D backup.

**The feeling:** standing under something that is bigger than the place itself.

### 6.1 When it comes

- At 75% and at 25% HP, once the running attack is over.
- **His HP waits:** it cannot fall below 75%, and later 25%, until he has thrown the star. Both places are marked on his HP bar.
- **A stun ends at once** when his HP reaches one of them: he gets up and starts the ultimate. If his last blade breaks at that moment, the ultimate comes instead of the stun.
- **Immune!** Every hit that does nothing because of this shows "Immune!" over him with a soft sound, also while the star grows. Once it is thrown, he can be hurt again.
- **The player's ultimate comes first:** a running one always ends normally, also the Assassin's whole place with its Last Link, and his own starts right after. An ultimate pressed while he is immune is refused with "Immune!" and keeps its charge.
- **A running ultimate may push his HP below the mark (agreed 2027-01-01):** the hit of any ultimate, and everything inside the Assassin's place. It never goes below the next mark, and never under 1% before his last star. He starts his own right after. Lasting boosts from ultimates, such as Agony Divine, do not count, so normal hits with them stop at the mark.
- Every other stun (ice, World Splitter, Last Link) ends for it too, and nothing can push him during it.
- He always has four blades for it; missing ones rise out of the floor.
- It never starts during an ultimate, a scene or a cut of the player.

### 6.2 The size

The size comes from three things together, not from scaling alone:

| | Start | Widest moment |
|---|---|---|
| Camera | Close, 1.5 times the normal view | Far, 0.45 times |
| A character on the screen | About 10% of the height | **About 3%** |
| The shuriken in the world | 90 px | **1300 px, a little wider than the whole floor (1280 px)** |
| The shuriken on the screen | Small, above his hand | About 80% of the height |

Characters already fill about 7% of the height in normal play. That is why the picture starts closer and ends much farther away than usual.

- Its shadow covers the floor and passes over both characters. This tells the eye more than light does.
- The blades leave the screen for a moment before the camera catches up, as in the reference.
- Both characters get a thin light outline while they are tiny, also on a phone.

### 6.3 The weapon

- Four curved blades around a hub. **It must be recognizable as a plain black shape with all light switched off.** This is tested with a picture.
- Dark iron bodies with flat, ground faces, a white-hot cutting edge, and crimson light running from the hub to the tips.
- It spins flat above him, like a ceiling.
- Each layer turns at its own speed: the blades, a smaller ring in the hub the other way around, and the trails behind the edges.
- The blades do not just get bigger: they first get longer, then wider, and the tips curve last.
- Blur lies only behind the edges. The dark bodies stay sharp enough to count four.

### 6.4 The scene, second by second

| Time | Picture | Camera | Sound |
|---|---|---|---|
| 0.0s | He stops in the middle of a movement. He leaps back to the far side, at least 420 px from the player, and lowers his head | Glides close to him | Everything else fades. One low, quiet tone |
| 0.5s | The four blades leave his back and circle above his raised hand. Sand runs toward him over the floor in spirals | Slowly closer | Air is drawn in, sand hisses |
| 1.3s | First blade locks into the hub, with a spark at its tip | Tiny push | First iron tone |
| 1.55s, 1.75s, 1.9s | Second, third and fourth blade, each faster than the last | Tiny push each | Three tones, each higher |
| 2.1s | The star turns, slowly and heavily. Crimson light fills the blades | Holds | A deep, slow whir |
| 2.5s | It begins to grow. Its light falls on his mask, its wind pulls his cloth | Starts to pull back, gently at first | The whir gets faster and wider |
| 3.2s | The blades pass beyond the screen. The shadow runs across the floor and over the player | Pulls back fast | Each passing edge cuts the air, from left to right |
| 4.1s | The full size. Two tiny figures, the floor, the sand sea, and the star above all of it | Widest point, holds still | The loudest point |
| 4.6s | It draws together a little. His mask cracks | Still | The sound drops away |
| 4.8s | For 0.1s nothing moves | Still | **Silence**, then the crack of the mask |
| 4.9s | He throws. The star tips forward, its edges turn **gold** | Short kick backward | A cutting crack, then deep air |
| **5.0s** | **The player has control** | Starts to come closer | The gold warning |
| 5.0 to 5.9s | It comes, tearing a groove into the floor and pushing a wall of sand ahead | Follows gently, the player always in view | The sound comes nearer and rises |
| **5.9s** | **The moment to answer** | | |

### 6.5 The answer

- **Flight time is always 0.9s**, however far away the player stands, so it can be learned.
- It is as wide as the floor, so nobody can run or dash out of it. The gold ring and the usual gold sound appear 0.5s before it arrives, as everywhere. The ring is never smaller than 90 px on the screen, also while the camera is far away.
- Space is ready when the flight begins, and nothing holds or stuns the player. Everything that answers a gold attack elsewhere works here. A dash at the exact moment lets the star pass without damage, as with every gold attack, but only a parry or evade sends it back and stuns him. Q waits until the star has passed.
- It has **one** moment of contact and can hit only once.

**Answered, about 1.8s:**

1. The star stops dead against the player. Both stand still for 0.35s, tiny against huge, with sparks running along the edge. Only a high, thin ringing.
2. The player pushes. The star turns the other way, and for the first time Yori does not hold out his hand.
3. It crosses the floor in 0.35s, hits him and bursts into four blades that fall around the arena and stand in the sand.
4. He is on his knees and the 12s stun begins. After the second ultimate, half of the mask falls.

**Missed, about 1.4s:**

1. The star passes through the player in one single cut. The picture stops for a moment: a thin white line from edge to edge.
2. The line opens, sand shoots up along it, and the player is thrown over the floor.
3. Behind them it falls apart into four blades that return to Yori one by one. After the second ultimate, half of the mask falls.
4. **Damage:** 3 normal hits. From above half HP the player keeps at least 1 HP; below that it can end the fight. Afterwards nobody can hurt the player for 1s, and he waits 1.5s.

### 6.6 Rules

- The game clock stands still during the scene (0 to 5.0s) and the two endings. It runs during the flight.
- If he dies during the flight, for example by a burn, the star falls apart harmlessly and the fight is won.
- The scene starts and ends exactly in the view of the fight, with the player's real class, look and weapon, like Pash's scenes.
- **3D:** our own 3D code (`cinematics/worldEnd/solid/`), no outside libraries. It is built while the fight loads, has the same quality levels as Pash's, and falls back to 2D at any moment. The flight itself is always drawn in the normal view of the game, so its picture and its hit cannot drift apart.
- **2D:** the same beats and times, seen from above: the shadow and the star lie over the whole floor, and the camera pulls back the same way.
- It cannot be skipped. Pausing holds it. Leaving ends it cleanly.
- **Comfort:** Reduced Flashes removes the flashes at the locks, the throw and the cut. The pull back always stays, because the size depends on it; pushes, kicks and shaking follow the shake setting. Never more than 3 flashes per second.
- **Weak devices** lose sand, sparks and trails first. The four blades, the growth, the pull back, the shadow and the gold ring are never reduced.

**As built in 2D (part 4):** he always leaps into the upper half of the floor, so the star hangs above him against the evening sky and never covers a fighter. It hangs tilted, like a ceiling, and grows to 2480 px, because it is high above the floor and close to the camera; coming down it has the 1300 px of the hit. The camera goes as far as it must to show the star and both fighters (about 0.36 times). The name of the move shows once while the blades gather. The game has no setting for camera motion: the pull back is always smooth, and pushes, kicks and shaking follow the shake setting.

**As built in 3D (part 5):** the same beats as the 2D. The gathering is one dive to his feet, the four locks, and one unbroken pull back of 1.6s to about 90 m, in which the star only ever gets larger on the screen. At the widest moment both fighters are 2.5 to 3% of the screen high. Sent back, the star comes at Yori from in front like a wheel; a hit starts as a still, dark picture with one white line. The flight stays in the normal view. Checked with pictures of every beat, at phone size, without any light, with the 3D stopped at ten different moments, and with every class.

## 7. His place: The Old Star

- A shuriken of black iron, older than anyone knows, lies in an endless sea of dark sand. The fight takes place on its round hub. **The player stands on the same weapon that is thrown at them later.**
- Four blades as long as streets reach out from the floor into the sand. One is broken off and stands upright in the distance.
- **Sky:** the last red light of a day that does not end, and a huge pale moon. Pash has the clouds and a warm night, so nothing looks alike.
- **Floor:** worn iron with old grooves and a dull reflection. It brightens during a stun, as everywhere.
- **Second phase:** a ring of sand wind circles around the star, and the groove of the ultimate stays in the floor.
- Only for looks: the floor is round, 640 px from the middle, and nothing stands on it. The stuck blades block nobody.

## 8. Sounds

- **Blades out:** a short cut of air and cloth. **Blades home:** the thread hums first and gets higher until the blade moves, so a player who does not see it can hear it. The hum comes from the blade's side.
- **Catch:** a dull, soft iron sound in his hand. **Break:** iron and glass. Every broken blade sounds one step higher, and the fourth opens into the sound of the stun.
- **Ultimate:** as in §6.4. The whir is made of air and the edges passing by, never of an even beat, so it does not sound like a machine.
- **Yori himself** never speaks. Only breath behind the mask, and after the mask has fallen, without it.
- No drum-like sounds. Only free recordings. All of them (iron, blades, cloth, wind, sand, breath) were already in the game and are credited in their own folders, so part 2 needed no new files.

## 9. Ways to build it

| Way | Trade-off |
|---|---|
| **A. On the dungeon boss code, like Pash (proposed)** | Combos, blue attacks, second phase, names of moves, the safe stun and attacks that turn or are sent back already work. New: the blades with threads, a stun method of its own, and the ultimate |
| B. Copy Pash and change him | Faster at first, but two copies to repair later |

- The stun is a third method beside the bar and the HP marks in `entities/arena/`.
- His numbers go to `data/yori/`, his entry to `data/arenaBosses/yori.js`. He stays `finished: false` until the end, so a release never shows him early.
- The Assassin can hold bosses and leave a double: both must work with blades that are still away.

## 10. Parts

Each part waits for approval before the next one.

| Part | What can be tried when it is done |
|---|---|
| 1. The fight | All attacks, threads, four blades, stun and second phase, with a simple look. The ultimate is only the throw and its answer |
| 2. Look and sounds | Body, poses, mask, blades, intro, defeat and all sounds |
| 3. The Old Star | His place, in both phases |
| 4. The ultimate in 2D | The full scene with both endings, plus a test page like `tools/pash/` to watch it without fighting |
| 5. The ultimate in 3D | The same, at Morning grade |
| 6. Balance and bug hunt | All classes, computer and phone |
| 7. Stars and reward | Discussed with the user after playing him |

**Checks for the ultimate:** pictures of every beat at 1280 × 720 and at both phone sizes, compared with the reference; a picture without any light; measured size of the characters and the star at the widest moment; hit, answer, pause, leaving, a 3D failure, a death on either side, and many runs in a row without anything left behind.

## 11. Measured

Part 6, 2027-01-01, with bots: 20 fights for each class and each kind of player at level 80 (`node tools/balance/arena.mjs 20 decently arenaYori 80`). Every one of these fights was won.

| Class | Decent player | First stun | Stuns | Mastered | Beginner |
|---|---|---|---|---|---|
| Swordsman | 120s | 21s | 4.5 | 103s | 157s |
| Archer | 99s | 22s | 3.8 | 87s | 133s |
| Summoner | 102s | 23s | 3.8 | 91s | 120s |
| Mage | 118s | 22s | 4.2 | 99s | 154s |
| Ronin | 87s | 19s | 3.6 | 76s | 141s |
| Reaper | 92s | 22s | 3.6 | 76s | 173s |
| Assassin | 96s | 26s | 3.5 | 60s | 152s |

- **Goals:** the slowest class needs 1.38 times as long as the fastest (goal: at most 1.5), the first stun comes after about 25s or sooner, and no decent fight ended before the second stun. The Ronin is 3s below the 90s goal, and the Swordsman and Mage have slightly more stuns than planned.
- **No number was changed.**
- **Level 90 (8 fights):** 70 to 91s for a decent player, 52 to 77s mastered.
- **Level 70, ten below him (8 fights):** 202 to 284s, and one Ronin fight was not won within 300s.
- **A mastered Assassin is fast** against Master Pash at level 80 too (54s), so this comes from the class and not from Yori.
- **Star idea "without a touch from Four Roads Home":** only about 1 in 20 decent fights managed it.

### Bug hunt

Random bots fight him with every class (`node tools/qa/hunt.mjs --plans=yori --coverage=1`), and `tools/qa/YoriWatch.mjs` watches his blades, HP marks, ultimate and the camera. After the last fix: 360 runs, 537 minutes of play, no failure.

Found and fixed, each with a test that fails without the fix:
1. Breaking his fourth blade while the giant shuriken was flying stopped the game. The stun now waits until the shuriken is gone.
2. He could have five blades for a moment while the Anchor was falling.
3. A falling blade stayed when his blades broke just before his ultimate.

## 12. Stars and reward

Decided by the user on 2027-01-01:

1. **Beat Yori.**
2. **Parry or evade both giant shurikens** in one fight and win. A hit or a plain dodge loses it. Evading counts, because not every class can parry.
3. **Win within 150s.**

**Reward:** 1 Totem for all three stars, once per run. He shows in the released game from version 1.1.1 on.

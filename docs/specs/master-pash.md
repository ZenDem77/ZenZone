# Spec: Master Pash, the first boss of Moonglass

**Status:** finished 2026-12-29: all parts are built and approved by the user, and he shows in released games. The rules for every Moonglass boss are in `docs/specs/boss-arena.md`.

- **Agreed** marks what the user decided. Everything else is a proposal.
- All numbers without that mark are first values, to be measured and played.

## 1. The idea

**Agreed:** an old human martial artist who fights with his fists, but from far away: his punches throw air in the shape of his fists, like Badang's in Mobile Legends.

**In one sentence:** he never comes to you, his punches do.

- **What it tests:** telling red from gold under pressure, and keeping a dash for when it is needed.
- **It would fail if** he felt like someone who only shoots, if red and gold fists were hard to tell apart, or if there was never a moment to breathe.

## 2. Who he is

- **Name (agreed):** Master Pash. Title: The Far Fist.
- **Look:** a thin old man, drawn as a circle like the residents, with a white beard, a topknot, an open robe and wrapped hands. His hands are drawn apart from the body, so every punch can be read.
- **Nature:** calm and kind, a teacher testing a student. He bows before the fight. When stunned he drops to one knee and laughs. When beaten he bows again and sinks into the mirror.
- **The place:** the Stone Palm, the open palm of a giant stone hand high above the clouds, with old fist marks in the stone and thin water on it. In his second phase the fingers slowly close, never over the floor. It has pale gold light and slow drifting mist that his punches tear open.

## 3. Numbers

| | Value |
|---|---|
| Level | **75 (agreed)** |
| Stun | **Stun bar, 9s (agreed)** |
| HP | 262 normal hits (measured, started at 200) |
| Stuns in one fight | About 4, one every 20 to 25s |
| Length | 90 to 120s for a decent player |
| Attack types | **Only red, gold and blue. No normal attacks (agreed)** |

### 3.1 What a fixed level 75 means

Stats stop growing at 75, so above it only the level gap counts:

| Player's level | His hits | The player's hits |
|---|---|---|
| 75 | 100% | 100% |
| 90 | 55% | 130% |
| 100 | 30% | 130% |

At level 100 he is easy. Below 75 he quickly becomes too strong, because the player's stats are much lower.

**Agreed (changed 2026-12-29):** the table counts. A player above his level hits harder and takes less damage; the first rule, fighting as if at the same level, was removed. A player below 75 may try, and the card says "Recommended: level 75". Worn titles still work.

## 4. Attacks

Air fists are drawn as fists of wind with a clear outline in the color of the attack. Each attack has its own first sign.

| Type | Attack | First sign | What happens | Answer |
|---|---|---|---|---|
| Red | Long Fist | One fist drawn back to the hip | One big fist crosses the room, at 450 px/s (halved by the user) | Dash or sidestep |
| Red | Close Door | Both fists crossed on the chest | A short blast all around him, only when the player is close | Dash |
| Red | Falling Palm | One open hand raised | A giant palm slams down where the player stands | Dash |
| Red | Closing Hands | Arms spread wide | Two fists rush in from the left and the right | Dash |
| Gold | Mountain Fist | A slow turn of the whole body | A slow, giant fist | Parry or evade. A parry sends it back at him |
| Gold | Twin Mountains | Both fists at the hips | Two giant fists, 0.6s apart | Two parries or evades |
| Gold | Returning Fist | He punches past the player | The fist flies past, turns and comes from behind | Parry or evade when it returns |
| Gold | One Step | He lifts one foot | The only time he moves: one step, one real punch | Parry or evade |
| Blue | Deep Breath | He breathes in with open arms | See §5 | 5 hits in 3s |

**Signature, Hundred Fists (red):** a storm of air fists in a wide lane for about 4s. He turns slowly after the player, who circles around him. Each touch is a small part of a red hit, at most one every 0.6s. It ends with one Mountain Fist.

**Damage:** his red hits deal 100% and his gold hits 150%, instead of the usual 150% and 300%, because nearly all his attacks are red or gold (user, 2026-12-29).

**The edge of the arena:** Long Fist, Mountain Fist and Hundred Fists burst when they reach the edge, 120 px wide, so standing with the back to the edge is a bad place. The burst is shown on the ground before it comes.

### 4.1 Fair without normal attacks

Every attack needs an answer now, so the rhythm has to leave room:

- The player has 2 dashes, which come back after 0.8s. A combo never has more than 2 red attacks in a row; then comes a gold attack or an opening.
- Combos are 2 to 4 attacks, followed by an opening of at least 1.4s.
- Two attacks that need different answers never land at the same moment.
- Red and gold fists also differ in shape and sound: red ones are clenched and sharp, gold ones are big, round and slow.

### 4.2 Stun bar

- Filled by parries, evades, perfect dodges, heavy attacks, a broken Deep Breath, and a little by every normal hit.
- He is answered far more often than other bosses. With today's values 5 parries would be enough, so his values are lower and are set by measuring: one stun every 20 to 25s.
- A Mountain Fist that is sent back and hits him fills it more than a normal parry.
- 9s fit every combo up to Wound, then Butchery with much time to spare. The Long Way (9.4s) fits because a combo that has started may finish. All of It (11.4s) does not.

## 5. Deep Breath, the blue attack

**Agreed:** 3s of charging, 5 hits to break it, and a heavy attack counts as 3.

- **What counts:** a normal hit 1, a heavy 3, an E skill 3, each of the Reaper's quick E cuts 1. An ultimate breaks it at once.
- **Only for him.** Today a heavy, E or ultimate breaks any blue attack at once, and the other bosses keep that.
- **The pull:** all air streams toward him and slowly draws the player in, so close-range classes reach him.
- **Shown** by five marks below him that go out one by one.
- **Possible for every class:** the Summoner hits every 0.9s and the Swordsman every 0.8s, so five normal hits do not fit into 3s. The heavy attack is therefore ready at once when Deep Breath begins. One heavy and two normal hits are enough.
- **Broken in time:** he coughs, is stunned for 1s, and the stun bar fills a good part.
- **How often:** first after about 15s, then every 25s at most. Never during a combo, a signature or a stun.

## 6. The mini ultimates

**Agreed:** if Deep Breath is not broken in time, a mini ultimate plays, in 3D with a 2D backup. It involves the player's own character. One Finger in the first phase, Through the Mirror in the second.

### 6.1 One Finger

| Time | What happens |
|---|---|
| 0s | He breathes out nothing. The air drags the player across the mirror to him, feet sliding, weapon lowered |
| 1.1s | Everything stops. No sound at all |
| 1.5s | He lays one finger on the player's chest and smiles |
| 2.1s | One small tap |
| 2.2s | A fist as big as the room bursts out behind the player. This is the hit |
| 2.4s | The player skips across the mirror like a stone on water: three touches, three rings |
| 3.6s | The player slides to a stop and the camera is back in the fight |

### 6.2 Through the Mirror

| Time | What happens |
|---|---|
| 0s | The air lifts the player off the floor. In the mirror below, his reflection does not copy him: it looks up |
| 0.9s | A giant fist comes down from above and punches the player through the floor |
| 1.3s | On the other side everything is upside down and quiet. The reflection is waiting with its fist drawn back |
| 1.9s | It punches the player back up. This is the hit |
| 2.2s | The mirror breaks open, the player flies out in front of the moon |
| 3.6s | They land, the floor closes, and the fight goes on |

### 6.3 Rules for both

- **Length:** 3.6s the first time in a fight, about 2s when the same one comes again.
- **Damage:** 3 normal hits. With more than half their HP the player keeps at least 1 HP. Below that it can end the fight.
- The game clock stands still, so no cooldown and no time for a star is lost.
- Afterwards nobody can be hurt for 1s, and he waits 1.5s. All dashes are ready again.
- Both scenes stand on the Stone Palm, in 2D and in 3D, with the fingers as far closed as in the fight (user, 2026-12-29: "update the two 3D scenes").
- 2D and 3D have the same beats, damage and end positions. If the 3D fails at any moment, the 2D goes on from there.
- They start and end on the exact view of the fight, with the player's real class, look and weapon.
- At most 3 full flashes in a second, also with Reduced Flashes. Nothing covers the player at the hit.
- They cannot be skipped.
- **A last chance is not planned:** the answer is to break the breath. This keeps it different from Zen's ultimate.

## 7. Second phase, at 50% HP

- He takes off his robe, bows once more, and his reflection in the floor stops copying him.
- **Rising Fist (red):** the reflection punches up through the floor. A dark ring on the mirror shows where, 1s before. It is added to his combos and never lands at the same moment as another attack.
- Combos may have 4 attacks, and Hundred Fists ends with Twin Mountains.
- A failed Deep Breath now plays Through the Mirror.

## 8. Sounds

- Cloth snap and a short breath before each punch, wind with deep bass for the fists, a stone tone for gold, a high whistle for Returning Fist.
- Deep Breath: all other sounds are drawn away with the air.
- One Finger: true silence, the small tap, then the biggest sound of the fight. The three skips are water touches, each softer.
- His laugh when stunned: warm, short, not mocking.
- No drum-like sounds. Free recordings go in `CREDITS.md`.

## 9. Ways to build it

| Way | Trade-off |
|---|---|
| **A. On the dungeon boss code (proposed)** | Combos, break bar, blue attacks, second phase, cues and echoes in ultimates already work. New: air fists, the counted blue attack and the two scenes |
| B. On Zen's code | Grabbing the player and big scenes exist there, but it is tied to his room, story and ultimate |
| C. A boss of his own from scratch | Full freedom, but everything that works today would be built and tested again |

For the scenes, the grab rules of Zen (`entities/zen/`) and the scene rules of Flicker (short version, 2D backup, start and end on the real view) are the examples.

## 10. Parts

| Part | What can be tried when it is done |
|---|---|
| 1. The place | Moonglass itself, as in `boss-arena.md` part 1 |
| 2. The stun | The rules for every boss, tried with 9s |
| 3. His fight | All attacks, combos, stun bar and Deep Breath, with a simple look |
| 4. His look and sounds | Body, poses, air fists, intro, defeat, second phase |
| 5. The scenes in 2D | One Finger and Through the Mirror |
| 6. The scenes in 3D | The same two, at Morning grade |
| 7. Balance and bug hunt | All classes, computer and phone |
| 8. Stars and reward | Discussed with the user after playing him |
| 9. The Stone Palm | His own arena, in both phases |

## 11. Measured

Bots, 2026-12-29, `node tools/balance/arena.mjs 20 <skill> arenaPash`. Seconds are means of 20 fights per class.

| Class | Badly | Decently | Mastered | First stun | Between stuns | Stuns |
|---|---|---|---|---|---|---|
| Swordsman | 153s | 116s | 102s | 17s | 24s | 4.8 |
| Archer | 120s | 100s | 88s | 19s | 25s | 3.8 |
| Summoner | 114s | 98s | 93s | 21s | 26s | 3.5 |
| Mage | 140s | 116s | 101s | 20s | 24s | 4.2 |
| Ronin | 121s | 82s | 77s | 17s | 23s | 3.2 |
| Reaper | 151s | 95s | 80s | 21s | 24s | 3.9 |

The last three columns are for decent play. The table is for a player of level 75.

- **Goals:** the slowest class needs 1.41 times the fastest (at most 1.5), the first stun comes within 25s, and nobody won before the third stun. The Ronin ends 8s under the 90s goal: more HP would push the Swordsman and the Mage over 120s.
- **Deep Breath:** decent bots break 86 to 94% of them with every class (10 fights each), bad ones 56 to 95% (6 fights each).
- **Above 75** (8 fights per class): from level 85 decent bots need 90s with the Swordsman, 87s Mage, 79s Archer, 77s Summoner, 76s Reaper and 65s Ronin, with 2.4 to 3.6 stuns. The Ronin and the Summoner sometimes win after only two stuns. At level 100 one Long Fist takes 2 to 3% of the HP.
- **Below 75** one Long Fist takes 13 to 20% of the HP at level 70, 25 to 37% at 65 and 42 to 61% at 60, instead of 7 to 10%. Before his damage was lowered no bot won at 60, and nothing broke.

## 12. The list of boss-arena.md §6

| Line | Proof |
|---|---|
| Idea, name, level, colors, stun method and time | Decided by the user, §1 to §3 |
| Own first sign for every move, signature, second phase | `tests/pashLook.test.mjs`, screenshots of every attack (`tools/scenes/pash.mjs`) |
| Stun rules, own fall and getting up | `tests/arenaStun.test.mjs`, `tests/pashLook.test.mjs` |
| An arena of his own | The Stone Palm: `tests/stonePalm.test.mjs`, `tools/scenes/pashPlace.mjs` |
| Every class reaches him | He never walks and pulls players in; `tests/pashStun.test.mjs` |
| Body, floor, intro, defeat, ultimates, sounds, credits | Parts 4 to 6, looked at in screenshots |
| All classes win and stun him about equally often | §11 |
| Every combo fits into 9s, unhurt, target in reach | `tests/pashStun.test.mjs`; The Long Way in `tests/arenaStun.test.mjs` |
| Phone sizes | `tools/scenes/phone.mjs`: 0 texts and buttons too small; every attack seen at 667x375 |
| Bug hunt | 297 bot fights in a row without a problem, with both scenes in 2D and 3D, leaving, pausing, resizing and 3D failures |
| Stars and reward | `tests/pashStars.test.mjs`: every class earns every star with a bot at level 90; the Totem is given once, saved, and waits when the bag is full |
| Approved by the user | 2026-12-29, after the Stone Palm and the lower damage |

## 13. Open

Nothing. Decided by the user on 2026-12-29:

1. **Stars:** never let him finish a Deep Breath; no touch from the Hundred Fists; win within 150s (first 90s, raised by the user the same day). All three need a win and may come from different fights. A finished breath fails its star even when it hits nothing.
2. **Reward for all three:** 1 Totem, once per run.

Bots, 10 fights per class while keeping out of the storm, breath / Hundred Fists / 90s:

| Skill and level | Swordsman | Archer | Summoner | Mage | Ronin | Reaper |
|---|---|---|---|---|---|---|
| Decent, 75 | 8 / 7 / 0 | 10 / 3 / 0 | 6 / 10 / 0 | 10 / 10 / 0 | 10 / 10 / 0 | 7 / 10 / 0 |
| Very good, 75 | 10 / 9 / 0 | 10 / 4 / 0 | 10 / 10 / 3 | 10 / 10 / 0 | 10 / 9 / 5 | 10 / 10 / 0 |
| Decent, 90 | 9 / 8 / 0 | 10 / 3 / 8 | 8 / 10 / 5 | 10 / 10 / 0 | 10 / 10 / 10 | 9 / 10 / 5 |
| Very good, 90 | 10 / 9 / 8 | 10 / 1 / 10 | 10 / 10 / 10 | 10 / 10 / 8 | 10 / 9 / 10 | 10 / 10 / 10 |

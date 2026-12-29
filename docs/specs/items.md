# Spec: Lucky Clover, Meat Bait and Gate Keys

Status: **approved by the user on 2026-12-29 with new chances for camp chests and Kiyo (§3), and built the same day.** Playtest open.

- **Agreed** marks what the user decided or approved on 2026-12-28. **My call** marks a detail filled in while writing; change any of them.
- Every number is a starting value to tune while playing, unless it is marked agreed.
- This replaces §11 of `docs/specs/kiyo.md`.

## 1. The idea

Three items that let the player plan the next fight: what a Legend gives, who comes to them, and which dungeon opens where.

**Goals**
- Each one is worth using soon. Small carry limits and steady sources keep them from being hoarded.
- All three are used from the paused bag, like the items that exist. No new button, key or quick slot.
- A blocked item is never spent, and says why it is blocked.

**It would fail if** the clover made Penta Crystals feel cheap, the bait emptied camps without any risk, or a key could close or replace a gate the player already had.

## 2. At a glance

| Item | Rarity | What it does | Where it works | Carry |
|---|---|---|---|---|
| Lucky Clover | Epic | The next Legend surely drops a Penta Crystal | Challenger and Apex maps | 1 |
| Meat Bait | Common | Up to 5 commons and elites come and eat | All maps; special at Lake Stillwater | 5 |
| Gate Key B | Rare | Opens an extra rank B gate | Apex map | 2 |
| Gate Key A | Epic | Opens an extra rank A gate | Apex map | 2 |
| Gate Key S | Legendary | Opens an extra rank S gate, from level 70 | Apex map | 2 |

Agreed: effects, carry limits, S from level 70, Apex only for the keys. My call: the rarities, and that 2 is the limit for each rank, not for all keys together.

None of them works in a town, in a dungeon, in the boss room or while an enemy is fighting the player, as with the items that exist.

## 3. Sources

| Source | Lucky Clover | Meat Bait | Key B | Key A | Key S |
|---|---|---|---|---|---|
| Kiyo, every win, at most one item | **25% (agreed)** | **20% (agreed)** | **15% (agreed)** | **10% (agreed)** | **5% (agreed)** |
| Dungeon boss chest, every rank | **50% (agreed)** | | | | |
| Camp chest | | 35% | **15% (agreed)** | **10% (agreed)** | **5% (agreed)** |
| Elite defeated outside dungeons | | 3% | | | |
| Dungeon quest "Records" (Ysolde) | | | 1, always | | |
| Dungeon quest "Temple" (Zahra) | | | | 1, always | |
| Defend quests (three, need Trusted) | | | | 70% | 30% |
| Gather quest "Better Bait" (Eskil) | | 2, always | | | |

- Agreed: the clover's 50%; bait from camp chests and elites; keys from quests and camp chests, S the rarest.
- **My reading** of "only 1 at a time" for Kiyo: one roll per win, so 25% of wins give no item.
- **Agreed 2026-12-29:** a camp chest also gives one key or none, so 70% of them hold no key. Its other items are rolled separately.
- **My call:** all other chances, and which quests give what. Dungeon and defend quests give no item today. Eskil's bait comes on top of his Waystone Shard.
- Keys only drop on Apex. Below level 70, a Key S becomes a Key A, so nobody carries a key they can't use.
- One round of all eight Apex camps, which refill after 4 minutes, gives on average 2.8 baits, 1.2 Key B, 0.8 Key A and 0.4 Key S. If dungeons come too often, lower these first.
- An item that doesn't fit stays on the ground with "Full", as today.

## 4. Lucky Clover

- Using it makes the player lucky until the next Legend falls. A status icon with a clover shows it, with a tooltip.
- **Any Legend that can drop a Penta Crystal today counts:** in the world, in a dungeon, from a quest or from a whistle. Kiyo, Zen and dungeon bosses do not.
- It gives exactly one Penta Crystal, never two. If the normal roll would have dropped one anyway, the clover is still used up.
- It does not touch the count toward the guaranteed Legend (agreed). A clover kill neither adds to that count nor resets it.
- Luck has no time limit and is saved with the run. It survives falling, sleeping and moving on to the next world.
- With luck already on, a second clover is blocked: "You're lucky already."
- Not usable on Casual (agreed): "Legends here carry no Penta Crystals."

**What it does to upgrades:** a dungeon gives half a Penta Crystal more on average. A rank S run goes from 1 to 1.5, any other from 0 to 0.5. Switching paths costs 8. If upgrades come too fast, the 50% is the number to lower.

## 5. Meat Bait

**How it plays**
1. The meat lands 80 px in front of the player, with a soft wet thud and a smell drifting off it.
2. After 0.6s, up to 5 awake commons and elites within 650 px notice, sniff, and walk over. The nearest go first.
3. They stand around it and eat for 6s, counted from the first bite. If nobody comes within 12s, it is gone.
4. While eating they notice the player from 0.4 times the usual distance, like a sleeping enemy, and the first hit on each one is a sneak attack.
5. When it is finished they look up, pleased, and walk home.

**Rules**
- **Who comes:** only calm ones. Sleeping enemies, Legends, bosses, quest enemies and a whistled Legend ignore it (agreed for sleepers and Legends; quest enemies are my call).
- **Hitting one** wakes that enemy and everyone else at the meat. That is the risk.
- **Camps:** an enemy fighting more than 400 px from its camp does not raise the camp's alarm if it left for the meat. Closer than that, the alarm works as today. Without this rule, one hit at the meat would wake the whole camp.
- **Lake fear stays:** nobody walks into Lake Stillwater to eat.
- One bait at a time. It can't be put down in water, except below. It is not saved: loading the game finds it eaten.

**A sneak attack is only 10% more damage today.** So the real worth of the bait is choosing who you fight and getting a free opening, not the damage. **My call:** leave the 10% alone, because it also belongs to every sleeping camp and to a title.

**At Lake Stillwater (agreed)**
- Used in the lake or within 150 px of its shore on Apex, the meat flies into the water and Kiyo wakes at once, even while resting.
- The surface goes still, the meat is pulled under, and Kiyo rises. About 1s, with its own sounds.
- It is blocked while Kiyo is already awake or leaving, and before the first sight has played.
- A win pays as always and starts the 3-minute rest again.
- The description says: "Something in Lake Stillwater would like this too." (agreed that it is mentioned)

## 6. Gate Keys

**How it plays**
1. Pressing Use changes the button to a question, like the second Waystone Shard does. It names what will open: "Open the Frozen Reliquary here? Rank A, level 88."
2. After the second press, the key turns in the air, the ground cracks with light in the rank's color, and the gate opens 120 px in front of the player. It opens ahead, not underfoot, so nobody is pulled in by accident.

**Rules**
- **The place decides the dungeon,** as with every gate: snow leads to Terence, desert to Frank, highland to Qyrie.
- **It is extra (agreed).** It takes none of Apex's five places, delays no other gate, does not count as the rank A gate that is always open, and no new gate follows when it is cleared.
- **One key gate at a time (my call).** With one open: "Your last gate is still open."
- It stays until its boss falls, also after falling in it or closing the game, and it is saved with the run.
- In every other way it is a normal gate: same levels, rooms, chest, crystals and quests. A dungeon quest accepts it.
- **Not** in water, within 420 px of a town, 320 px of a camp, 300 px of another gate or Zen's entrance, 380 px of a quest's place, or 200 px of Lake Stillwater's shore. Each has its own short reason.
- Key S below level 70: "This key is too heavy for you. Come back at level 70."

## 7. Ways to build it

| Item | Picked | Not picked |
|---|---|---|
| Lucky Clover | A saved flag on the run, read where a Legend's crystal is rolled | A higher chance: often feels like nothing happened. A timer: punishes players who stop to rest |
| Meat Bait | A new "eat" activity beside sleeping, chatting and dancing, plus a walk to the meat and back | Making enemies chase the meat like a player: they would count as fighting, wake camps and block items and saving |
| Gate Keys | The existing gates with an "extra" mark | Swapping out one of the five gates: could take away a gate the player was walking to |

## 8. Things that would go wrong without care

- The board of gates is cut back to five whenever the player returns to Apex, and drops marks it doesn't know. Extra gates must be left out of that cut and keep their mark in the save.
- An eating enemy must stay calm for everything that asks whether the player is in a fight: items, travel, talking, saving, the first sight of Kiyo.
- A Legend can fall in ways that pay nothing (an explosion). That must not use up the clover.
- Older saves have none of this and start without luck, meat or key gates.

## 9. Look, sound and text

- **Bag icons,** drawn with shapes: a four-leaf clover, a piece of meat on a bone, and one key in three rank colors with its letter, so color is never the only sign.
- **In the world:** luck shows as a small leaf that circles the player now and then. The meat gets smaller with every bite. A key gate wears a thin ring of key teeth, so it is easy to tell from the others.
- **Sounds,** each with its own: clover used, clover paid; meat thrown, sniffing, chewing, meat pulled under; key turning, ground opening. No drums. Any recording is free to use and credited.
- **Texts** in both versions, and touch words wherever a key or the mouse is named.
- **Glossary:** one entry per item. The map's legend gets the key gate's mark.

## 10. On the phone

- Everything runs through the bag and its Use button, which already fits a finger.
- The gate question must fit in the bag's panel at phone size in both text versions.
- Meat and key gate land in front of the player, clear of the thumbs, and the closer phone camera must still show whoever walks to the meat.

## 11. Parts

Each part has its sounds, both text versions, tests, phone check, screenshots and GDD updates (§10.5, plus §9.5, §10.1 and §10.3 where they change), and waits for approval. The user asked for all four at once.

| Part | Contents |
|---|---|
| 1 | Lucky Clover: item, luck, status icon, boss chests |
| 2 | Gate Keys: three items, extra gates, the question, quests and camp chests |
| 3 | Meat Bait: item, eating, camp rule, its sources |
| 4 | Meat Bait at Lake Stillwater, and a full balance and phone check of all three |

**Tests to write**
- The next Legend always pays one crystal, the count toward the guaranteed one stays, and luck survives saving, falling and the trip to the next world.
- A Legend that pays nothing leaves the luck on.
- A key gate leaves the five others and their countdowns alone, survives saving and leaving the map, and is gone after its boss falls.
- The player is never pulled into a gate they just opened.
- Every blocked place has its reason, and a blocked item is not spent.
- No more than five come to the meat; Legends, sleepers and quest enemies never do; saving and items still work while they eat.
- A fight at the meat far from the camp leaves the camp asleep, and one close by does not.
- The meat wakes Kiyo during the rest, and never twice at once.
- Touch: each item can be used with fingers only, and the gate question is answered with two taps.

# Spec: Summoner

Status: approved and built 2026-12-25, not played by the user yet. Numbers that changed while building are updated here. The rules of the finished game are in `docs/GDD.md`.

- **Agreed** marks what the user decided or approved. Everything else is proposed.
- Damage is counted in normal hits: ×1 is one plain hit of a class with the same damage stat.
- Comparisons with other classes are only for this spec, never for game texts.

## 1. The idea

You carry a bell, and beasts answer it. You choose the target, the place and the moment; they do the biting. Enemies still hunt only you, so you keep moving and evading while your beasts fight.

**Agreed**
- The summons are beasts.
- Range between the Swordsman and the Archer, and the Archer's Evade on Space.
- Two paths: the Pack (many small beasts) and the Pact (one strong guardian). The Pact has two final classes.
- Enemies ignore the beasts.
- You do a real share of the fighting yourself.
- The dungeon enemy now called Summoner is renamed to Caller.

## 2. The early game

This is the whole class from level 1 to 20, before any passive or skill. **Summoning is the heavy attack, so you have it from the first second.**

| Key | What it does |
| --- | --- |
| Left mouse | **Bell bolt:** a ringing bolt. The enemy it hits becomes the target of all your beasts |
| Hold and release | **Call:** a wolf pounces on the cursor, then stays and fights for 12s |
| Space | **Evade:** slip aside and slow time. Your wolves are not slowed, so they get free bites |
| Shift, Heal | The same as every class |

**How a fight goes**

| Time | What happens |
| --- | --- |
| Before | Hold for 0.7s and release on an enemy. The first wolf pounces and hits everyone where it lands |
| 0–5s | Shoot what you want dead; the wolf follows your bolts. Move, dash and evade |
| About 6s | Call again. Two wolves now fight at once, the most you can have |
| After that | Each new call replaces the oldest wolf. Calling on time keeps two wolves out |

**What to expect**
- **Common (3 hits):** falls about 2s after the first pounce.
- **Elite (8 hits):** takes about 6s if you start with no wolves, and about 5s with two already out.
- **The weak spot:** without wolves you do only about a third of your damage. Calling late is the mistake to learn from.
- **What levels add:** wolves use your damage stat, so they grow with you. Calling works the same at every level.

## 3. Base class

| What | Value |
| --- | --- |
| Class id (saved, never changes) | `summon` |
| Range | 210 px |
| Bolt | ×0.6 every 0.9s, no pierce |
| Stats | Damage ×1, HP ×1, defense ×0.95, move speed 200 |
| Call | 0.5s charge, 5s cooldown, up to 300 px away |
| Pounce | ×0.2 to ×1 with charge, to every enemy within 100 px |
| Wolf | Bites for ×0.45 every 1s, stays 4s to 12s with charge |
| Most wolves | 2 |
| Evade | The Archer's numbers: 120 px slide, time at half speed for 1.5s |

**Expected damage per second, one target:** bolts 0.6 + wolves 0.9 + pounces 0.17 = **about 1.7**. The current classes measure 1.63 and 1.72.

## 4. Rules for all beasts

- **Untouchable:** enemies and their attacks pass through beasts. Beasts never block, distract, push or interrupt an enemy unless a skill says so.
- **Who they attack:** the enemy your last bolt hit, then a boss, then the nearest enemy already fighting you. They never wake sleeping enemies on their own.
- **They need you:** if you have not attacked for 4s, they stop and return to you, so waiting never wins a fight.
- **Leash:** 500 px from you. A beast that is too far away or stuck fades and reappears beside you.
- **Damage:** goes through the damage function with your stats, and fills the ultimate charge. Bites are a new attack type, `beast`; pounces and slams from the heavy attack count as `heavy`.
- **Clever enemies** may sidestep a pounce, as they do with other heavy attacks. The wolf still stays.
- **Leaving:** beasts fade when you die, change area, or put your weapon down in the true ending. Beasts and their time left are part of the saved moment.
- **Limit:** never more than 6 at once (2 wolves and 4 hounds), for speed and a readable screen.
- **Story:** Snow stays out of combat, and beasts are never mentioned as someone who walked out.

## 5. Path 1: the Pack

Many small beasts. You keep the pack growing and then spend it on one spot.

| Step | Class | What it gives |
| --- | --- | --- |
| Level 20 | **Houndmaster** | **Blood Scent (passive):** every defeated enemy, and every 8th bolt that hits, calls a hound for 10s. Hounds bite for ×0.15 every 1s, 4 at most |
| Level 50 | **Pack Alpha** | **Rush (E, 14s):** calls 2 hounds, then the whole pack charges the cursor, up to 400 px away. ×1 plus ×0.3 for each beast, within 130 px |
| Level 75 | **Wild Sovereign** | **The Great Hunt (Q):** a stampede, ×10 in a 900 × 260 px lane toward the cursor. Afterwards the pack is full and bites 40% faster for 8s |

The 8th-bolt rule is there for bosses, where nothing dies to feed the pack.

| Minor | Level | Change |
| --- | --- | --- |
| Keen Noses | 30 | A hound every 8 → 6 bolts |
| Hard Landing | 40 | Full pounce ×1 → ×1.4 |
| Wide Hunt | 60 | Rush radius 130 → 160 px |
| Louder Bell | 70 | Rush calls 2 → 3 hounds |

## 6. Path 2: the Pact

One great bear. You fight as a pair and use where it stands.

| Step | Class | What it gives |
| --- | --- | --- |
| Level 20 | **Warden** | **Guardian (passive):** a bear replaces the wolves and never leaves. It swipes every 1.2s within 110 px, for ×1.1 to its target and ×0.66 to others in a 100° arc. **The heavy attack now sends the bear** to slam the cursor for up to ×1.8 within 120 px |
| Level 50 | **Beastbound** | **Trade Places (E, 12s):** you and the bear swap. It slams where you stood for ×2.5 within 140 px and stuns for 0.5s. You cannot be hurt for 0.25s |
| Level 75 | **Titan Warden** or **Wildheart** | The fork, below |

- The first idea was that the bear copies your heavy attack. Since the heavy attack is the call itself, it now commands the bear instead.
- **Trade Places always gets you out:** if the bear is too close, you slide on past it until you are 200 px from where you stood, stopping at rocks.

| Minor | Level | Change |
| --- | --- | --- |
| Restless Claws | 30 | A swipe every 1.2s → 1.05s |
| Heavy Paws | 40 | Heavy slam radius 120 → 150 px |
| Close Bond | 60 | Trade Places cooldown 12s → 10s |
| Shaken Ground | 70 | Trade Places stun 0.5s → 0.9s |

### The fork at level 75

| | **Titan Warden** (command) | **Wildheart** (merge) |
| --- | --- | --- |
| How it plays | Stay back and direct a giant | Step in and fight as the beast |
| Ultimate | **Falling Mountain:** the bear grows as tall as the sky and comes down | **One Heart:** the bear leaps into you, and you strike together |
| Damage and area | ×10 within 340 px of the cursor, 215 to 350 px away, so it never lands on you | ×10 within 340 px of you |
| Afterwards, 8s | The bear stays giant: ×1.3 damage and 50% more reach | You are one: bolts become claw waves of ×1.5 every 0.75s that hit everyone in their path |

- While merged, the bear does not fight on its own. The heavy attack slams with its spirit, and Trade Places becomes a 200 px leap in the move direction with the same slam, damage and stun.
- **Cost:** either one costs 3 Octa Crystals the first time. Changing between them costs 8 Penta Crystals, like switching paths. A Wild Sovereign who switches to the Pact picks one of the two.
- Minor upgrades are shared by both.

## 7. Balance targets

Measured with `node tools/balance.mjs summon` against targets that stand still, in normal hits per second:

| Build | Target, one enemy | Measured, one enemy | Measured, five enemies |
| --- | --- | --- | --- |
| Summoner | 1.7 | 1.63 | 2.32 |
| Houndmaster | 1.8 to 1.9 | 1.79 | 2.48 |
| Warden | 1.8 to 1.9 | 1.82 | 5.23 |
| Pack Alpha, with minors | 2.0 to 2.3 | 2.39 | 4.15 |
| Beastbound, with minors | 2.0 to 2.3 | 1.92 | 5.06 |
| Wild Sovereign, with minors | 2.4 to 2.8 | 2.89 | 6.10 |
| Titan Warden, with minors | 2.4 to 2.8 | 2.29 | 6.71 |
| Wildheart, with minors | 2.4 to 2.8 | 2.33 | 7.33 |

The Pact stays a little below its target against one enemy because it hits groups so well.

- **Your share (agreed as about 40%):** what you aim or trigger (bolts, calls, E and Q) should do 40 to 60% of the damage, and the beasts on their own the rest.
- **Groups:** the base class should reach about 2.4 against five enemies standing together. The Pack gains most from many weak enemies, the bear from enemies close together.
- **Ultimates:** cooldown 30s, first one after 25 to 26s of steady attacks against one target, or 19 to 20s with a perfect dodge every 6s. `chargeHits`: 57 for the Pack, 50 for both Pact classes.
- **On Zen:** stuns count half, as for every class.

## 8. Looks

**Weapon:** a staff with a bell hanging from its hooked top. It swings with every bolt and rings on every call.

**Beasts:** animal shapes made of dark wine-red smoke with a cream edge and pale eyes. They are slightly see-through and drawn below enemies and attack rings, so they never hide a warning. They never flash gold or red.

| Step | Body color | Look |
| --- | --- | --- |
| Summoner | Wine red `#8e2f4c` | Short hood, brass bell |
| Houndmaster | Rose `#c2476b` | Fur collar, small bone charms |
| Pack Alpha | Dark berry `#641c3c` | Wolf-ear hood, ragged cape, two bells |
| Wild Sovereign | Bone white `#eadfce` | Antler crown, long fur cape, circling hound spirits |
| Warden | Ochre `#b8923f` | Heavy mantle, iron bell |
| Beastbound | Deep olive `#55592a` | Bear-hide cape, claw marks that glow |
| Titan Warden | Stone grey `#8b8d86` | Stone crown, floating rocks, a great bronze bell |
| Wildheart | Blush `#f2a9b4` | Bear-ear crown, a glowing heart mark, claw-shaped wings |

The wolf, hound and bear also need a 2D and a 3D model. The bear grows richer at each step, like the player.

## 9. Ultimate scenes

All three follow the blueprint: 2D in 3.45s and 3D at Morning grade, at most twice as long.

| | The Great Hunt | Falling Mountain | One Heart |
| --- | --- | --- | --- |
| **Close-up** | The bell rings once, and eyes open in the dark behind you | You raise the bell, and a shadow covers the ground | The bear lowers its head to yours |
| **Mark in the impact frames** | A running wolf | A bear's paw | A heart split by claws |
| **Strikes** | Waves of wolves tear past | Bolts pin the targets as the paw rises | Claw cuts, you and the bear in turn |
| **Slow motion** | Every paw in the air at once, dust hanging | The bell's ring bends the air under the falling paw | The bear turns to light and flows into you |
| **The huge hit** | The great alpha lands at the front of the herd | The paw comes down | One double claw through everything |
| **Scar on the ground** | A torn lane of tracks | One giant paw print | Five crossing claw marks |

## 10. Sounds

The class's material is the **bell**. Each beast has its own voice.

| Action | Sound |
| --- | --- |
| Bolt, bolt hit | A small clear chime; a dull ring |
| Call | The bell held back while charging, one full ring, then a howl |
| Pounce, bite | Rushing fur and a landing; a short snap |
| Hound joins | A quick yip, higher for each hound in the pack |
| Bear swipe, slam | A low growl; earth and a deep bell |
| Rush, Trade Places | Many paws growing louder; two rings, the second one reversed |
| Ultimates | Recorded wolves, bear and large bells over deep bass, with silence before the hit |

- Bites are quiet and get their own `voices` limit, so six beasts never drown out attack warnings.
- The bell must not sound like a drum. Recordings are free ones, listed in `CREDITS.md`.

## 11. Texts

| | Standard | Simple |
| --- | --- | --- |
| **Summoner** | Beast caller. Calls wolves with a bell, points them at a target and keeps moving while they fight. | Call wolves to fight for you. Shoot an enemy to send them there. |
| **The Pack** | Pack hunter. Every fallen enemy brings another hound, and the whole pack can rush one spot. | Get more and more hounds, then send them all at once. |
| **The Pact** | Bonded pair. A great bear stays at your side, slams where you point and trades places with you. | A big bear fights with you. Swap places with it to escape. |

The heavy attack lesson and the first-run guide must explain calling, since this heavy attack is not a big hit. Lesson 9 and the glossary get the new class too.

## 12. Phone version

Built in part on 2026-12-27 (GDD §6.5): bolts, Rush and Q aim by themselves, Call still goes to the cursor. Follows GDD §16. A tap on Call or Rush picks the enemy you are fighting, then a boss, then the nearest. Hold and drag aims by hand. Trade Places needs no aim.

## 13. What changes in the code

- **Three classes:** everything in blueprint §8.
- **The fork:** the game expects one `final` per path. A path needs a list of final classes in `ClassSystem.js`, `ClassTab.js`, `ClassCard.js`, `CharacterPortrait.js`, `tools/balance.mjs`, `tools/classUltimates/` and the tests. Saves already store the id of each step, so old ones keep loading.
- **Beasts:** a new `entities/beasts/` folder with a shared base, wolf, hound and bear, their numbers in `data/beasts.js`, and a `BeastSystem.js` for targets, limits and saving.
- **Caller:** only the enemy's shown name changes; its id stays.

## 14. Order of work

One part at a time, each with its sounds and tests, and approval before the next.

1. **Room for more classes:** blueprint §8, the fork, and the Caller rename. The current classes play exactly as before.
2. **Base Summoner:** bolt, wolves, Evade, look, Class Select card, lessons, guide and Zen fight. **The early game is playable here.**
3. **First upgrades:** Houndmaster and Warden, minors 1 and 2.
4. **E skills:** Rush and Trade Places, minors 3 and 4.
5. **Final classes:** three looks, rules and 2D ultimates.
6. **3D ultimates:** The Great Hunt, Falling Mountain, One Heart, one at a time.
7. **Balance and bug hunt.**

## 15. To judge while playing

- Whether two wolves at level 1 feel like enough of a pack.
- Whether calling every 6s feels like a rhythm or a chore.
- Whether beasts make attack warnings harder to see.
- Whether players notice that bolts choose the target.

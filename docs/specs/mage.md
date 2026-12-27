# Spec: Mage

Status: idea approved by the user on 2026-12-25. Spec approved and built in full on 2026-12-25. Where a number differs from the game, the game is right; the changes are listed in §14.

- **Agreed** marks what the user decided or approved. All numbers are proposed and will be measured while building.
- Damage is counted in normal hits: ×1 is one plain hit of a class with the same damage stat.
- Comparisons with other classes are only for this spec, never for game texts.

## 1. The idea

Set up, then set off. The normal attack puts an element on an enemy, and the heavy attack sets it off.

**Agreed**
- Two paths with two elements each: Fire + Lightning and Water + Ice.
- The normal attack has one element and the heavy attack the other. No key to switch elements.
- A floating spellbook and rose-pink magic.
- Blink on Space, which fills the attacker with marks.
- The passives, E skills, ultimates and names below.
- Animation level of the Swordsman, Archer and Summoner, not of the Ronin. No skill gets a scene of its own; the ultimates get the usual 2D and 3D versions.
- Class Select order: Swordsman, Archer, Summoner, Mage, Ronin.

## 2. Base class (levels 1 to 19)

| What | Value |
| --- | --- |
| Class id (saved, never changes) | `mage` |
| Range | 260 px |
| Stats | Damage ×1, HP ×0.9, defense ×0.9, move speed 205 |
| Bolt | ×1 every 0.8s, no pierce; leaves 1 mark |
| Marks | 3 at most, for 4s; every new one restarts the time |
| Heavy: Arcane Burst | 0.5s charge, 4s cooldown, at the cursor up to 300 px away, 100 px radius. ×0.3 to ×0.8 with charge, plus ×0.5 for each mark, which it uses up |
| Space: Blink | The usual 0.35s window against gold hits. Moves 160 px in the move direction, or away from the attacker when standing still, and stops at rocks. The attacker gets 3 marks, the heavy attack is ready at once, and 1 dash charge comes back. Time is not slowed |

**How a fight goes:** three bolts, burst, repeat. A burst without marks is weak, so bursting too early is the mistake to learn from. After a Blink the burst is ready and full, so a good defense pays off at once.

## 3. Rules for elements

- **One look for all:** small signs circle the enemy, one per stack, so the count is readable. They stay clear of the health bar, name and attack rings.
- **Never like a warning:** fire is orange with dark smoke, never pure red or gold. Water and ice are teal and white, apart from the ring of blue attacks. The colors are checked beside every attack ring.
- **On whom:** every enemy can carry stacks, bosses and Zen included.
- **Burning:** goes through the damage function as its own attack type (`burn`). It does not break a boss's blue ring and does not count as attacking, so it never keeps the player in combat. It fills the ultimate charge. It wakes nobody who is not already hit.
- **Damage numbers:** burn ticks are small and joined into one number per second.
- **Chains:** an explosion never sets off another explosion, so a crowd cannot explode without end.
- **Leaving:** all stacks, walls and pools end on death, on changing area and when the weapon is laid down. They are part of the saved moment. During an ultimate they stand still like everything else.

## 4. Path 1: Fire + Lightning

Aggressive. You light many enemies and blow them up together.

| Step | Class | What it gives |
| --- | --- | --- |
| Level 20 | **Ember Mage** | **Fire bolts:** ×0.85 and 1 burn, 3 at most. Each burn deals ×0.1 per second for 3s; every new one restarts the time |
| | | **Lightning (heavy):** up to ×1 within 100 px. Burning enemies **explode**: ×0.6 per burn to them and ×0.25 per burn to others within 90 px. It then jumps to up to 4 more burning enemies, each within 220 px of the last, and explodes them too. This uses up the burns |
| | | **Wildfire Heart (passive):** an enemy that dies while burning passes its burns to the 2 nearest within 140 px |
| Level 50 | **Pyromancer** | **Wildfire (E, 14s):** a wall of fire across the cursor, up to 350 px away, 320 px long, for 5s. Enemies inside take ×0.15 every 0.5s and catch 1 burn each time. Lightning that touches it makes the whole wall explode for ×2 within 100 px of it, once |
| Level 75 | **Cataclyst** | **Cinderfall (Q):** a burning meteor wrapped in lightning. ×10 within 340 px of the cursor, up to 350 px away. Survivors hold 3 burns for 8s, and lightning does not use them up |

| Minor | Level | Change |
| --- | --- | --- |
| Hungry Flames | 30 | Fire spreads to 2 → 3 enemies |
| Long Fuse | 40 | Lightning jumps 220 → 300 px |
| Great Wall | 60 | Wildfire 320 → 420 px long |
| Powder Line | 70 | Wall explosion ×2 → ×2.6 |

The wall never blocks anyone. Enemies do not walk around it.

## 5. Path 2: Water + Ice

Control. You stop an enemy, choose the moment, and break it.

| Step | Class | What it gives |
| --- | --- | --- |
| Level 20 | **Tide Mage** | **Water bolts:** ×0.9 and 1 soak, 3 at most, for 4s. Each soak slows movement by 10% |
| | | **Ice (heavy):** up to ×1 within 110 px. Soaked enemies **freeze**: 0.5s per soak, so 1.5s when full. This uses up the soaks |
| | | **Shatter (passive):** the next hit on a frozen enemy breaks the ice for ×2.5 and ×1 to others within 110 px. Both are for a full freeze; fewer soaks give a third less each. Breaking it ends the freeze |
| Level 50 | **Cryomancer** | **Undertow (E, 16s):** a whirlpool of 170 px radius at the cursor, up to 400 px away, for 2.5s. It pulls enemies together, deals ×2 in 5 ticks and leaves them with 3 soaks |
| Level 75 | **Winterborn** | **Stillwater (Q):** a giant wave rises behind you, freezes solid as it crashes, and shatters. ×10 in a 760 × 340 px lane toward the cursor. Survivors are frozen for 1.5s |

| Minor | Level | Change |
| --- | --- | --- |
| Sharp Shards | 30 | Shatter radius 110 → 140 px |
| Deep Cold | 40 | Full freeze 1.5s → 2s |
| Fast Current | 60 | Undertow cooldown 16s → 13s |
| Wide Water | 70 | Undertow radius 170 → 210 px |

**Limits on freezing**
- After thawing, an enemy cannot be held still again for 4s. Ice still forms and still shatters, so damage never depends on the hold.
- Bosses are held for half the time, and not again for 10s. Zen counts half like for every stun, and has the same 10s. The two halves do not add up.
- Where a boss ignores stuns today, such as in the middle of a combo, it ignores freezing too. Freezing never breaks a blue ring by itself.
- The 1.5s after Stillwater ignore the 4s and 10s waits, but still count half on bosses and Zen.
- Undertow never pulls Zen or bosses. It still damages and soaks them.

## 6. Balance targets

Measured with `node tools/balance.mjs mage`, in normal hits per second. The current classes measure 1.63 to 1.72 at the start and 2.09 to 2.89 at the end.

| Build | One enemy | Five enemies |
| --- | --- | --- |
| Mage | 1.6 to 1.7 | 2.3 to 2.8 |
| Ember Mage | 1.8 to 1.9 | 3.5 to 4.5 |
| Tide Mage | 1.75 to 1.85 | 3 to 4 |
| Pyromancer, with minors | 2.0 to 2.3 | 4.5 to 5.5 |
| Cryomancer, with minors | 1.95 to 2.2 | 4 to 5 |
| Cataclyst, with minors | 2.4 to 2.8 | 6.5 to 7.5 |
| Winterborn, with minors | 2.3 to 2.6 | 6 to 7 |

- The Water + Ice path aims a little lower because its enemies stand still part of the time.
- A Blink every 6s may add up to 20%, since it makes the heavy attack ready.
- First ultimate after about 23 to 26s of steady attacks, cooldown 30s. `chargeHits` starts at 50 for both.

## 7. Looks

**Weapon:** an open book floats beside the hand and turns its own pages. Bolts leave from a small orb above it. While charging, pages rise and circle the orb. Each path writes its own signs on them.

**Color:** the Summoner's path already uses rose `#c2476b` and blush `#f2a9b4`, so the Mage's pink leans toward orchid to stay clearly different.

| Step | Body color | Look |
| --- | --- | --- |
| Mage | Orchid `#d64fc0` | Plain circle with a plain book and a small orb; hood and cape start at the first upgrade |
| Ember Mage | Ember orange `#ef6a2c` | Scorched robe hem, glowing page edges |
| Pyromancer | Burnt umber `#56210f` | High collar, cape with a burning edge, iron-bound book |
| Cataclyst | Pale flame `#ffd9a0` | Crown of floating embers, wings of smoke with lightning inside, book of cooling lava |
| Tide Mage | Sea teal `#1f8a8c` | Flowing sleeves, drops circling the book |
| Cryomancer | Frost blue `#8fb0dc` | Fur-lined cape, icicles on the shoulders, book bound in ice |
| Winterborn | Midnight blue `#18265c` | Crown of ice, frozen wave as wings, pages of clear ice |

Each color is compared with all other looks on screen before it goes in.

## 8. Ultimate scenes

Both follow the blueprint: 2D in 3.45s and 3D at Morning grade, at most twice as long.

| | Cinderfall | Stillwater |
| --- | --- | --- |
| **Close-up** | The book burns page by page, and an orange light grows overhead | The book freezes open, and the ground behind you turns to still water |
| **Mark in the impact frames** | A falling star | A snow crystal |
| **Strikes** | Small burning rocks and lightning break the ground | Jets of water break through the ground as the wave rises |
| **Slow motion** | The meteor hangs just above the ground. Dust lifts toward it and its cracks light up one after another | Ice races through the wave from foot to crest, catching every drop in the air |
| **Before the hit** | The first stone touches the ground; near-silence | One crack in the ice; near-silence |
| **The huge hit** | The meteor lands | The whole wave shatters |
| **Scar on the ground** | A round crater with glowing cracks | A long lane of ice shards and frost |

Cinderfall's slow motion shows the meteor, not the lightning, because crawling lightning belongs to the Stormlord.

## 9. Sounds

The class's material is **paper and glass**: turning pages and a glass tone. The elements come on top.

| Action | Sound |
| --- | --- |
| Bolt, hit, mark | Page flick and glass note; a small chime, higher for each mark |
| Arcane Burst | Pages fluttering while charging; glass bursting, fuller with more marks |
| Blink | A page torn away, then a soft return |
| Fire bolt, burn, spread | A flame puff; a quiet crackle; a whoosh to the next enemy |
| Lightning, explosion | A dry crack; a deep blast, each jump slightly later and higher |
| Wildfire | A roaring rise, a fire loop, one long blast |
| Water bolt, soak | A splash; a drip, lower for each soak |
| Ice, freeze, Shatter | A cold breath; ice closing; breaking ice with a deep thump of air |
| Undertow | Turning water, with a pull that grows |
| Ultimates | Recorded fire, stone, waves and ice over deep bass, with silence before the hit |

- Crackle and drips are quiet and get their own `voices` limit, so they never cover attack warnings.
- No drum-like sounds. New recordings are free ones, listed in `CREDITS.md`.

## 10. Texts

| | Standard | Simple |
| --- | --- | --- |
| **Mage** | Spellcaster. Marks enemies with bolts, then sets off every mark with one burst. | Mark enemies with bolts, then make the marks explode. |
| **Fire + Lightning** | Fire starter. Sets enemies on fire, then blows them up with lightning that jumps from one to the next. | Burn enemies, then hit them with lightning to make them explode. |
| **Water + Ice** | Frost binder. Soaks enemies, freezes them in place and shatters the ice. | Make enemies wet, freeze them, then break the ice. |

The heavy attack lesson, the first-run guide, lesson 9 and the glossary explain marks, burning, soaking, freezing and Shatter.

## 11. Phone version

Built in part on 2026-12-27 (GDD §6.5): bolts, E and Q aim by themselves, the heavy attack still goes to the cursor. Follows GDD §16. A tap on the heavy attack, Wildfire, Undertow or either ultimate aims at the enemy you are fighting, then a boss, then the nearest. Hold and drag aims by hand. Blink needs no aim.

## 12. Order of work

One part at a time, each with its sounds and tests, and approval before the next.

1. **Base Mage:** bolts, marks, Arcane Burst, Blink, look, 4th place in Class Select, lessons, guide and Zen fight. **The early game is playable here.**
2. **First upgrades:** Ember Mage and Tide Mage, all four elements, passives, minors 1 and 2.
3. **E skills:** Wildfire and Undertow, minors 3 and 4.
4. **Final classes:** two looks, rules and 2D ultimates.
5. **3D ultimates:** Cinderfall, then Stillwater.
6. **Balance and bug hunt.**

Code goes in folders of its own: `data/mage/`, `entities/mage/` and an element system for stacks, spreading, freezing and saving. Class Select already has pages. The Mage is placed before the Ronin in `CLASSES`; saves use the id, so the order does not affect them.

## 13. To judge while playing

- Whether "three bolts, burst" feels like a rhythm from level 1.
- Whether stacks are easy to count in a crowd.
- Whether Blink feels as good as slowing time.
- Whether 1.5s of freeze is fun without making strong enemies easy.

## 14. What changed while building

| What | Planned | Built | Why |
| --- | --- | --- | --- |
| Each mark in Arcane Burst | ×0.5 | ×0.55 | The base class was just under its damage target |
| Water bolt | ×0.9 | ×0.95 | The same for one enemy |
| Shatter to others | ×1 | ×0.8 | Too strong against groups |
| Burns after Cinderfall | 8s | 6s | Too strong against groups |
| Charge for Stillwater | 50 hits | 47 hits | First ultimate after 25s instead of 27s |
| Base look | Dark hooded robe with pink trim | Plain circle, plain book and orb | The other base classes have no clothes either, so the first upgrade is a clear step |
| Body colors | Cataclyst `#ffd9a0`, Tide Mage `#1f8a8c` | `#ffc2a0`, `#167f8c` | Too close to the grass |

**Measured** (one enemy / five enemies, steady attacks): Mage 1.60 / 2.31, Ember Mage 1.75 / 3.26, Tide Mage 1.77 / 3.32, Pyromancer 2.01 / 5.01, Cryomancer 1.94 / 4.70, Cataclyst 2.36 / 7.90, Winterborn 2.37 / 6.94. Ember Mage is slightly under its targets, and Cataclyst about 5% above its target against groups.

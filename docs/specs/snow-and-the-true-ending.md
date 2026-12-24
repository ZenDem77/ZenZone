# Spec: Snow and the true ending

Status: written 2026-12-24, waiting for approval. Nothing here is built yet.

This update adds five items, a companion named Snow, a new personality for Zen, and a true ending. It is split into eight parts, built and approved one at a time.

- Story, names, spoken lines and Zen's personality are **agreed**.
- Every number marked *(proposed)* is a starting value to tune while playing.
- §1 lists where the plan had to change to fit the real game.

## 1. Changes from what we discussed

| We said | The game today | This spec |
|---|---|---|
| Waystone Shard travels to any awake waypoint | The world map already does that for free | It places **your own waypoint** where you stand (§3.2) |
| Keepsakes from all four dungeon bosses on Challenger | Only Matt appears on Challenger. Qyrie, Terence and Frank are on Apex | Matt's comes on Challenger, the others on Apex. The echoes in The Gate Without a Number also give any you are missing |
| Snow points toward camps and waypoints from the start | Casual has no camps, waypoints, gates or towns | On Casual she only gathers drops and rests. Pointing starts on Challenger |
| Ebba reveals Snow's name | Ebba only appears as a rescue in a quest | She becomes a resident of Frosthollow after her rescue |
| Items are used from the bag | The bag can only be looked at | The Inventory page gets a **Use** button |
| Soulbound comes from the bond, the final form from the third Hexa Crystal | – | They are one step: a full bond and a mended charm make Snow Soulbound |

## 2. Parts

| Part | Contents | Section |
|---|---|---|
| 1 | Use button, Waystone Shard, Campfire Kit, Fate Coin, Hunter's Whistle | §3 |
| 2 | Boss Keepsakes | §4 |
| 3 | Snow arrives: charm, looks, behavior, sounds | §5 |
| 4 | Bond, her help, her page in the book, accessories | §6 |
| 5 | Her story: memories, Ebba, the violet charm | §7 |
| 6 | Zen's faces and lines | §8 |
| 7 | The true ending | §9 |
| 8 | After the ending: mended charm, title, rewatching, Ysolde's line | §10 |

Every part includes its sounds, its text in standard and simple versions, tests, screenshots and the matching GDD sections.

## 3. Part 1: Items

### 3.1 Using an item

- On the Inventory page, clicking a usable item selects it and shows a **Use** button beside its description.
- Use closes the book and the item takes effect in the world. The item is only spent if it works.
- When an item can't be used, the button is disabled and gives the reason, such as "Not while fighting" or "Not in a dungeon".
- All of these stay on the ground until picked up. When the stack is full, new ones stay on the ground.
- None of them can be used in Zen's room or the tutorial.

| Item | Rarity | Stack | Where it comes from *(proposed)* |
|---|---|---|---|
| Waystone Shard | Rare | 5 | Camp chests 25%; gather and rescue quests give 1 |
| Campfire Kit | Rare | 5 | Camp chests 40%; on Casual, Legends 25% |
| Fate Coin | Epic | 3 | Dungeon treasure chests 25%, boss chests 50% |
| Hunter's Whistle | Epic | 3 | Elites on the map 2%; hunt quests give 1 |

### 3.2 Waystone Shard

- Places a small waypoint where you stand. It shows on the minimap and the world map as "Your waystone".
- You can travel to it once from the world map, under the normal travel rules. It then crumbles.
- Only one exists at a time. Placing another replaces the first, after asking.
- It is saved with the game. It can't be placed in water, a town, a camp or on a gate.
- **Good for:** leaving a gate to shop for quests in town, then coming straight back.

### 3.3 Campfire Kit

- Places a fire in front of you. The hero sits down when you stand still within 120 px of it.
- While sitting, you heal 5% of max HP per second, up to 50% per fire *(proposed)*.
- Moving stands you up. Sitting again continues with whatever healing is left.
- The fire burns out after 60s, when its healing is used up, or as soon as an enemy notices you.
- It can't be used in dungeons, where springs already do this job.

### 3.4 Fate Coin

- The blessing picker gets a **Toss a Fate Coin** button (key R), shown only when you have a coin.
- It replaces all three choices with different ones where enough are left.
- One toss per dungeon visit. Falling or clearing the gate resets it.
- The toss is saved with the dungeon, so reloading always shows the same choices.

### 3.5 Hunter's Whistle

- Calls one Legend, one level below the difficulty's cap, like a roaming Legend. It arrives after 2s from 700 to 900 px away, already hunting you *(proposed)*.
- It drops everything a normal Legend does and counts toward the guaranteed Penta Crystal.
- It never respawns and doesn't count as one of the map's roaming Legends.
- Only one called Legend can be alive. If you leave it behind, it goes away without a reward.
- It can't be used while fighting or inside a town.

### 3.6 Sounds

| Item | Key moments |
|---|---|
| Waystone Shard | Stone set down, rune hum; crumble after travel |
| Campfire Kit | Wood placed, spark, fire loop, soft hiss when it goes out |
| Fate Coin | Flick, spin, catch, card shuffle |
| Hunter's Whistle | Long two-note whistle, distant answer, heavy arrival |

### 3.7 How to test

1. Open a few camp chests, then use a shard. Travel to town and back.
2. Lose some HP, place a fire and stand still. Then walk an enemy near it.
3. Toss a coin in a dungeon, save, reload and check that the choices match.
4. Blow the whistle and beat the Legend.

## 4. Part 2: Boss Keepsakes

| Boss | Keepsake | As Snow's accessory |
|---|---|---|
| Matt | Amber Acorn | Acorn cap |
| Qyrie | Half-Moon Clasp | Moon clip |
| Terence | Frozen Scarf Pin | Tiny scarf |
| Frank | Sunbaked Straw | Straw hat |
| Zen | Folded Paper Smile | Paper flower |

- The four dungeon bosses give theirs the first time you beat them, always. It appears above the chest with a short scene.
- An echo in The Gate Without a Number gives its keepsake if you don't have it yet.
- Zen's comes from the true ending.
- Keepsakes are kept forever, never stack and give no power.
- They appear on a shelf in the character book and the save book, and as small icons on the save card. Missing ones are dark outlines without names.
- **Existing saves:** a boss beaten before this update gives its keepsake on the next win.

**To test:** beat Matt on Challenger, check the shelf, leave to the menu and look at the save card.

## 5. Part 3: Snow arrives

### 5.1 The charm

- A cracked charm glints on the ground 500 to 800 px from the start of the map, shown by a soft light and faint chimes. Its spot is seeded.
- Walking over it plays a 4s scene, skippable with Enter: the charm lifts, a crack of light opens, and she tumbles out asleep, wakes and looks at you.
- **You can't miss her.** If you reach Zen's entrance without the charm, it drifts to you there.
- **Existing saves** find the charm the same way, on whatever difficulty they are on.
- Her name shows as "???" everywhere until §7.2.

### 5.2 Looks

- A small round spirit of soft light, about 11 px in radius, with two dot eyes, tiny ear tufts and a trail like falling snow.
- Colors are warm white and pale mint. Red, gold, blue and violet are never used on her, because they mean attacks or Zen. The violet charm in §7.3 is the one exception, and it happens outside combat.
- Drawn with canvas shapes, with seeded details.

### 5.3 Behavior

| Trait | What she does |
|---|---|
| Curious | Drifts off to look at flowers, birds, chests and drops, then hurries back |
| Sleepy | After you stand still for 6s she yawns, then naps on your shoulder. Moving wakes her |
| Nervous | Hides behind you within 700 px of a Legend and trembles near gates |

| Moment | Reaction |
|---|---|
| Perfect dodge or parry | Small hop and a sparkle, at most once every 4s |
| HP at 30% or less | Droops and stays close |
| Level up | Spins around you |
| Campfire | Curls up beside the fire |
| Zen's entrance | Stops and trembles, then goes in with you |
| You fall | Floats down and stays beside you |
| You return | She is the first thing on screen, leaning over you |

### 5.4 Rules that protect the fights

- She never attacks, can't be hit, and enemies ignore her.
- In combat she moves behind you and fades to 35% *(proposed)*. She is drawn under attack warnings, enemies and damage numbers.
- She gives no damage, defense or healing in combat, so Zen is exactly as hard with her as without her.
- **Hide companion** in Settings removes her from the world but keeps her help. Story scenes still show her.

### 5.5 Outside the world

She floats beside the hero on the main menu, in the save book and on the save card.

### 5.6 Sounds

- All synthesized and wordless: chirp, yawn, sleepy hum, worried whimper, happy trill.
- **Her tiny laugh** is five quick falling bell notes. It is always the same melody, because Ebba and Zen repeat it later.
- She laughs rarely, at most once every 90s, so it stays special *(proposed)*.

**To test:** start a new game and find the charm. Stand still, fight, dodge, get low on HP and approach a Legend. Then check a busy fight: every attack warning must stay fully visible.

## 6. Part 4: Bond

### 6.1 Earning it

The bond never drops, even when you fall.

| Event | Points *(proposed)* |
|---|---|
| Waypoint woken, first time | 1 |
| Camp cleared, first time each | 1 |
| Corner Legend beaten, first time each | 1 |
| Dungeon cleared | 2 |
| Quest finished | 2 |
| Keepsake found | 3 |
| Zen beaten, first time on each difficulty | 8 |

| Rank | Needs | What changes |
|---|---|---|
| Stranger | 0 | Follows you and helps |
| Friend | 10 | New reactions; can wear keepsakes |
| Partner | 30 | Her help gets stronger |
| Soulbound | 70 and a mended charm (§10.1) | Final form and a title |

The planned pace is Friend by the end of Casual, Partner on Challenger and 70 points partway through Apex. Existing saves are credited for waypoints woken, quests finished and difficulties beaten.

### 6.2 Her help *(proposed)*

| Help | Stranger and Friend | Partner and Soulbound |
|---|---|---|
| Drops fly to you from | 325 px (250 without her) | 400 px |
| A Campfire Kit heals up to | 60% (50% without her) | 65% |
| Points to an undiscovered camp or waypoint within | 1500 px | 2000 px |

She points by looking and leaning that way for 2s, at most every 20s and never in combat.

### 6.3 Her page

- The character book gets a companion page: her portrait, name, rank, bond bar, what she helps with and the keepsake shelf.
- Clicking a keepsake makes her wear it. She wears one at a time.
- Hovering the bond bar lists what raises the bond.
- The save book shows the same page, read-only.

**To test:** wake a waypoint, clear a camp and watch the bar. At Friend, try on Matt's keepsake.

## 7. Part 5: Snow's story

She is the laughter Zen left behind in the first gate. She doesn't remember it, and the game never says it outright before Apex.

### 7.1 Memories (Challenger and Apex)

- At the four dungeon bosses she is sad, not scared: she floats forward a little and lowers her head.
- Each new keepsake plays a 6s memory with no words, skippable with Enter. The order follows how many you have, not which boss you beat:

| Keepsake | Memory |
|---|---|
| 1st | Five little lights walk into a gate, bouncing and laughing |
| 2nd | One light goes dark. The other four gather around it and lift it |
| 3rd | One light walks out alone |
| 4th | The same moment, closer: a tiny spark falls from that light and stays behind |

### 7.2 Ebba gives her a name (Apex)

- After The Last Witness is finished, Ebba lives in Frosthollow by the fire. Existing saves with the quest finished find her there too.
- The first talk with her plays this scene while snow falls:
  1. Snow laughs. Ebba stops mid-sentence.
  2. "He hardly ever laughed, that one. So when he did, his friends would stop and say, 'Look. Snow.'"
  3. "… I'd know that sound anywhere."
  4. "???" fades and **Snow** is written in its place.
- From then on her name is Snow everywhere, including older entries in the book.

### 7.3 The violet charm (Apex)

- Plays once both are true: Ebba has named her, and Only One Walked Out is finished. The order doesn't matter.
- The next time you are outside combat, the charm glows Zen's violet for 3s. Snow looks toward his entrance and doesn't tremble.
- This is the sign that the true ending is ready. The quest log adds: "She isn't afraid of him anymore."

### 7.4 Residents

Four residents get one new line each about her: Hroald, Sunniva, Zahra and Ysolde. Written during this part for approval.

**To test:** use a prepared Apex save with the quests nearly finished, which I'll provide with this part.

## 8. Part 6: Zen

**He is quiet, not angry.** On Casual and Challenger he seems empty. On Apex the sadness shows. His attacks, damage, timings and skill names don't change.

### 8.1 Faces

Zen gets his own set of faces, so other enemies and the dungeon bosses keep theirs.

| Moment | Now | New |
|---|---|---|
| Waiting, chasing, circling | Glare, sly look | Calm, half-closed eyes |
| Normal or blue attack | Gritted teeth | Calm, eyes narrow slightly |
| Red attack | Roar | Red eyes, flat mouth |
| Gold attack | Grin | Gold eyes, flat mouth |
| After a feint or dodge | Smirk | No reaction |
| Recovering | Panting | Eyes lowered |
| Hit | Hurt | A short blink |
| Staggered | Dizzy | Eyes shut tight |
| 25% HP or less | No change | Tired, almost relieved |
| You fall | Laughs | Closes his eyes and turns away |
| Old Friends | – | Closes his eyes as each echo appears |

- The eye colors grow exactly like today, so attacks stay just as easy to read.
- He never smiles before the ending.

### 8.2 How he sees Snow

| Difficulty | What happens |
|---|---|
| Casual | In the intro, he freezes for 1s when he sees her |
| Challenger | In the intro, he looks away from her and one brow slips |
| Apex | At half HP his mask cracks and he shows grief until the fight ends |
| After the ending | Calm, with the faintest smile |

These are only looks. They never pause, slow or shorten an attack.

### 8.3 Lines

| When | First | Then |
|---|---|---|
| Casual, intro | "Go home." | |
| Challenger, intro | "You came back." | "They never could." |
| Apex, intro | "I once… counted five." | "Once." |
| Apex, half HP | "…Don't let her watch." | |
| Switching sides on you (now "Same side again?") | "That side. Again." | |
| Rematches after the ending, alternating | "Did she laugh today?" | next rematch: "Again? …All right." |

- Words appear one at a time, 0.28s apart, each with one low soft tone. There is no recorded voice *(proposed timing)*.
- Lines in a pair are 0.9s apart. On Apex every sound stops before "Once.", and that word has no tone.
- Intro lines come after his name card, which makes the intro 2 to 5s longer. Enter still skips it.
- Difficulty lines play on your **first** visit to him on that difficulty, so retries stay fast. Rematch lines play every time.
- The half-HP line appears near him during the fight, once per fight, and never covers an attack warning. If his ultimate is starting, it waits until that ends.
- When you fall, he says nothing.
- Both text versions use the same words.

**To test:** meet him on each difficulty, fall to him once, and fight Apex Zen past half HP. Watch several red and gold attacks: they must be as clear as before.

## 9. Part 7: The true ending

### 9.1 When it plays

You beat Zen on Apex, and:
1. Ebba has named Snow (§7.2).
2. Only One Walked Out is finished.

Snow is always with you by then (§5.1).

**If you win sooner,** the normal ending plays and the win counts fully. The end screen adds one hint for the first thing missing:

| Missing | Hint |
|---|---|
| Ebba | "Someone in the snow still remembers a sound." |
| Ysolde's story | "Ysolde's book is missing a page." |

The true ending then plays on your next Apex win after both are done.

### 9.2 Scenes

About 45s in total. Enter skips one scene at a time, not the whole ending.

| # | Scene | Length *(proposed)* | What happens |
|---|---|---|---|
| 1 | The fall | 7s | Zen drops to one knee instead of shattering. All sound thins to wind. Snow leaves your side and floats to him. |
| 2 | The laugh | 7s | "…Snow." She laughs. A pause. He laughs back: her melody, lower and slower. It is his first smile in the game. |
| 3 | Letting go | 6s | "Two, then." He turns her gently toward you. "Go." She returns to you, and he dissolves into falling snow. |
| 4 | The walk out | 5s | You and Snow walk through the portal. **This is the slot for the 3D cutscene.** |
| 5 | The title | 20s | Three texts fade slowly in and out: "Only One Walks Out", "But this time…", **"Two Walked Out"**. |

- On a first Apex win, the Hexa Crystal appears in scene 3, where he was kneeling.
- Zen's keepsake is given during scene 3.
- "…Snow." is the only time he ever says her name.

### 9.3 Room for future cutscenes

- The ending is a list in `data/ending.js`. Each scene is its own class and knows nothing about the others.
- Every scene has the same few methods: `prepare`, `start`, `update`, `render`, `skip`, `finished` and `dispose`.
- A scene entry can list several versions, best first. The game uses the first one the computer supports:

```js
{ id: 'walkOut', versions: ['walkOut3d', 'walkOut2d'] }
```

- **Adding your 3D scene later** means one new class and one new word in that list. The 2D version stays as the backup, like Worldfall's.
- If a scene fails to load or crashes, the next version plays. If none work, the ending moves on to the next scene.
- Scenes receive the hero, Snow and Zen's looks rather than the boss room, so they also play from the save book.

### 9.4 Safety

- The win, crystal and keepsake are saved **before** scene 1. Closing the game midway loses nothing.
- The ending then counts as unlocked and can be watched from the save book.

### 9.5 Sound

- This is a big moment under GDD §12.1: free recordings of wind and soft snow, layered with synthesized bass and texture. Sources go in a `CREDITS.md`.
- Both laughs are synthesized from the same melody.
- The heartbeat plays once, just before he laughs. Silence follows "Go."

**To test:** I'll provide one save that is ready for the ending and one that is missing Ebba. Win with each. Close the game during scene 2 and reload.

## 10. Part 8: After the ending

### 10.1 Mending the charm

- The companion page shows the cracked charm with a **Mend** button that costs 1 Hexa Crystal. It unlocks after the true ending.
- The first Apex win gives the third Hexa Crystal, which has no other use today.
- Crystals you still need for class upgrades are protected: Mend stays disabled until you have one to spare.
- With 70 bond points, a mended charm makes Snow **Soulbound**. If the bond is lower, the charm is mended now and she changes when she reaches 70.

### 10.2 Final form and title

- **Final form:** slightly larger, with small light wings, a longer snow trail and a mended charm around her neck.
- **Title:** *Two Walked Out*. While worn, Snow's pickup and pointing range grow by 20% *(proposed)*. It gives no combat power.

### 10.3 Other changes

- Ysolde adds a line to her book: **"Two walked out."** She mentions it the next time you talk.
- The save card and save book show a small snowflake seal.
- The save book gets a **Watch the ending** button that plays all five scenes and returns to the book.
- Rematches use the normal defeat scene with Zen's calm face, and end on "Two Walked Out".

**To test:** mend the charm, talk to Ysolde, watch the ending from the save book, then fight Zen twice to hear both rematch lines.

## 11. Technical notes

### 11.1 Saving

All new fields are optional, so existing saves keep loading and the save version stays the same.

| Field | Holds |
|---|---|
| `waystone` | Position of your placed waypoint, or nothing |
| `keepsakes` | Ids found |
| `companion` | Found, named, bond points and events already counted, worn keepsake, charm mended |
| `story` | Memories seen, violet charm seen, Zen's lines heard, next rematch line, ending unlocked and seen |
| Dungeon progress | Whether a coin was tossed |

Hiding Snow is a setting, not part of a save. Copying a save copies everything above.

### 11.2 New files

| Folder | Files |
|---|---|
| `data/` | `usableItems.js`, `keepsakes.js`, `companion.js`, `companionText.js`, `zenFaces.js`, `zenLines.js`, `ending.js`, `endingSounds.js` |
| `systems/` | `ItemUseSystem.js`, `BondSystem.js` |
| `world/` | `CompanionLog.js`, `StoryLog.js` |
| `entities/` | `Companion.js`, `Campfire.js` |
| `ai/` | `CompanionBrain.js`, `ZenExpression.js` |
| `render/` | `CompanionRenderer.js`, `KeepsakeRenderer.js` |
| `ui/character/` | `CompanionTab.js` |
| `cinematics/` | `CharmWake.js`, `MemoryScene.js`, `NamingScene.js`, `SpokenLine.js` |
| `cinematics/ending/` | `EndingDirector.js` and one class per scene |
| `states/` | `EndingState.js`, for watching from the save book |

Names may shift slightly while building. The final list goes in GDD §13.

### 11.3 Tests

| Part | Must be proven |
|---|---|
| 1 | Items aren't spent when blocked; a coin toss survives a reload; a called Legend never respawns |
| 2 | Each keepsake is given once; an echo gives a missing one |
| 3 | Old saves load; the charm can't be missed; Snow never changes damage, enemy targets or a seeded fight's result |
| 4 | Bond never drops and no event counts twice |
| 5 | Naming and quest work in either order; "???" is gone everywhere afterward |
| 6 | Zen has no smiling face before the ending; attack timings match today's; rematch lines alternate |
| 7 | All win and missing-step cases; the win is saved before scene 1; a failing scene falls back |
| 8 | Mend can't use a crystal needed for a class upgrade |

### 11.4 GDD sections to update

§4.1, §8, §9, §9.3, §10, §10.1, §10.3, §12, §12.1 and §13, plus the sections on saves and the character book.

## 12. Not in this update

- The 3D walk out. Its slot is ready, and the scene gets its own spec.
- Meals, dyes, trails, Memory Pages and other ideas that weren't picked.
- More than one companion, or any combat help from Snow.

## 13. Choices to confirm

The spec already uses these. Change any you don't like.

1. Waystone Shard places your own waypoint instead of duplicating map travel.
2. Zen's difficulty lines play only on the first visit, so retries stay fast.
3. Zen's keepsake comes from the true ending, not from an ordinary win.
4. The keepsake names in §4.

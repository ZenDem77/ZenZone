# Spec: Morning

Status: built 2026-12-24, playtest open. This is the 3D scene that closes the true ending.

- *(proposed)* marks details that were not discussed yet, and numbers to tune while watching.
- `docs/GDD.md` §9.4 describes the built version. One entry, `morning`, picks 3D or 2D itself, instead of the two versions planned in §8.

## 1. The idea

Zen's ultimate, Worldfall, uses 3D to end two worlds. Morning uses it to show the world you saved.

It mirrors The Door, the memory of the night Zen got out. He walked out alone and the door closed behind him. You walk out the same way, but not alone.

**Agreed**
- You come out into the game's world, not the hero's original home.
- Nobody speaks. The 2D part has the last words.
- The second set of tracks is never explained, in the game or in its texts.

## 2. When it plays

| Win over Zen | What plays | Skip |
|---|---|---|
| Casual, Challenger, or Apex before the story is finished | The normal defeat scene, as now | Enter, as now |
| **The true ending, first time** | The 2D ending, then Morning, then the titles | **None** |
| Every Apex win after the true ending | The normal defeat scene, then Morning, then "Two Walked Out" | Enter |
| "Watch the ending" in the Save Book, and the Memories page | The whole ending | Enter, or Esc to leave |

- **Esc still pauses** the first viewing, sound included, and leaving the browser tab pauses it too *(proposed)*.
- **Enter skips one scene at a time**, like now. The hint only shows when skipping is allowed.
- **Saved first:** the win is saved before the first scene, like now. Closing the game midway loses nothing, and the ending can be watched from the Save Book.
- **Saves that already saw the old ending** get Morning on their next Apex win. It can't be skipped that one time *(proposed)*.

## 3. Order of the ending

| # | Scene | Length | Change |
|---|---|---|---|
| 1 | fall | 7s | None |
| 2 | laugh | 10.4s | None |
| 3 | lettingGo | 6s | None |
| 4 | walkOut | 5s | None. It ends as you walk into the portal |
| 5 | **morning** | 40s | New |
| 6 | title | 20s | The last text moves onto the sunrise (§5) |

The whole ending grows from about 48s to about 88s.

## 4. The scene

The place is Zen's Threshold, in the north of Moonreach Highlands. You look south: the snowfield is close on your right, the desert far off on your left, where the sun rises.

| Time | Picture | Camera | Sound |
|---|---|---|---|
| **0–5s** | Black. A thin upright line of violet light opens into the portal, seen from outside. It is night, with light snow falling | Still, low and far away | Wind only |
| **5–12s** | You step out into fresh snow. Your hands are empty. Snow peeks over your shoulder | Slowly closer, behind you | Your footsteps, the first sound after the wind |
| **12–18s** | You look back. Zen stands in the doorway, holding it open. He gives one small nod. The door narrows to a line, then nothing | Over your shoulder, toward the door | The song's first four notes, slowly. The wind stops as the door closes |
| **18–25s** | You stand in the dark, lit only by Snow. She floats ahead and stops. She has seen something | Still | Almost silence |
| **25–35s** | The sun comes up over the highlands: snowfield, desert, rivers and towns. Below you, people wait around a campfire | Rises over your shoulder, in one slow move | **The fifth note** as the sun breaks the horizon, then the whole song |
| **35–40s** | Snow laughs. You walk down toward the fire. Behind you are **two sets of tracks**, though Snow only ever floats | Stays behind and looks down at the snow | Snow's five-note laugh, a soft crunch of snow, the song |

### Details
- **You** are the 3D model from Worldfall, in your own class look.
- **Your hands** are empty after the true ending, because the weapon lies beside Ebba's flower. After a rematch you carry it, since you never laid it down *(proposed)*.
- **Zen** wears his calm face from the true ending. He never steps outside. On rematches he holds the door too, as he always comes back *(proposed)*.
- **The people** are those from The Night Before: Ebba, Ysolde, Hroald and Zahra, plus the same residents who sat with you. They waited another night, and the fire has burned low *(proposed)*. They are small shapes from this far away. One of them stands up and waves *(proposed)*.
- **The tracks** start at the portal, beside yours. Nothing is seen making them, no text mentions them, and the camera rests on them for about 2s. On the way out (5–12s) they must stay out of the picture, so nobody notices too early.
- **The fifth note** is heard first when Zen laughs. Here it comes back with the sun.

## 5. The titles

1. Morning fades to black while you walk down.
2. **"Only One Walks Out"** and **"But this time…"** play on black, with the same timing as now.
3. The black lifts and the sunrise returns, wide and still: two sets of tracks leading down to the fire.
4. **"Two Walked Out"** fades in over the sky, then everything fades to the win screen.

On rematches the first two texts are left out, and the short "Two Walked Out" leaves the normal defeat scene, so it is only shown once.

The text needs a dark, soft edge so it stays readable on a bright sky, checked on screenshots.

## 6. Computers that can't run 3D

- A **2D version** tells the same story with the same timing, sounds and titles: the door from outside, the look back, the sunrise over layered hills, and the tracks.
- It takes over in the same cases as Worldfall's: no fast WebGL 2, frames that are too slow, or a lost graphics card.
- If the 3D stops midway, the 2D version carries on **from the same moment**, not from the start.

## 7. Sound

- Real recordings for wind, footsteps in snow, the campfire and morning birds, with a soft synthesized bass under the sunrise. Sources go in `CREDITS.md`.
- No drum-like sounds, and no heartbeat here.
- The song follows the Music slider, everything else the effects volume.

## 8. How it is built

- `data/ending.js` gets a new entry after the walk out. The 3D version no longer replaces the 2D walk out:

```js
{ id: 'walkOut', versions: ['walkOut2d'] },
{ id: 'morning', versions: ['morning3d', 'morning2d'] },
{ id: 'title', versions: ['title'] },
```

- Timings, colors, camera positions and texts go in `data/morning/`.
- **Graphics upgrade (v0.3.0):** real shadows, light shafts, haze, soft focus, filmic colors and smoother motion, with the same shots, timing and story. `docs/GDD.md` §12 describes them.
- It reuses Worldfall's 3D engine and hero model. New are: Zen's model, the portal from outside, snow with tracks, the highlands at sunrise, the campfire and its people.
- **Loading:** it is prepared on the boss room's loading screen, only on Apex and only when it can play. From the Save Book it shows a short loading screen first.
- **Saved:** one new value per save, telling whether Morning has been seen to the end.
- **Comfort:** no flashes, and the sunrise brightens slowly. Reduced Flashes needs no separate version.

## 9. Parts

| Part | What you get | How to test |
|---|---|---|
| 1 | The rules in §2, the new order, and the whole scene in 2D with its sounds and titles | Win the last fight, then a rematch. Try Enter in both |
| 2 | 3D: the door, stepping out, looking back | Watch the ending from the Save Book |
| 3 | 3D: the sunrise, the campfire and the tracks | The same, with different residents helped |
| 4 | 3D titles, loading, the switch to 2D midway, and polish | A test page that stops the 3D on purpose |

Each part gets tests, and `docs/GDD.md` §9.4, §12, §13 and §15 are updated.

**Tests must show that:** the first viewing can't be skipped and rematches can; old saves see it once; closing midway loses nothing; every class look works; the 2D version carries on at the same moment; and nothing on the graphics card is left behind afterward.

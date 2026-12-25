# Spec: Moonless Night, 8 seconds in 3D

Status: direction approved by the user on 2026-12-25, all three parts built on 2026-12-26. §10 lists what turned out differently, and §9 what only playing can answer. It replaces the 3D scene of the Ronin's ultimate only.

- **Agreed** marks what the user decided or approved. Everything else is proposed.
- The finished rules and numbers are in `docs/GDD.md` (§12, §12.1, §13).

## 1. The idea

**The Ronin takes the moon out of the sky, and gives it back.** The scene tells this without a word.

**Agreed**
- 8s every time, with no shorter version. It is the only ultimate allowed past twice its 2D length.
- Fewer impact frames, moved to the click of the blade.
- Solid enemies that come apart, a reflecting wet floor and moonlight beams (§5).
- Fewer, longer camera shots with bigger moves (§3).
- Shake through contrast: still before the hit, strongest at it (§4).
- Real recordings layered with synthesized bass, in one continuous score (§6).
- All other project rules stay: no image files, no drum-like sounds except the heartbeat, free recordings only, at most 3 full-screen flashes in any second.

**Does not change**
- Damage (×10), area (420 px), charge, cooldown and the full moon afterwards.
- The 2D version (3.45s), which stays the backup and the choice under Cinematics.
- Flicker and the other classes' ultimates.

## 2. The scene

| Time | Beat | What the player sees |
| --- | --- | --- |
| 0 to 1.2s | **The moon** | The fight freezes and the camera sinks to the ground behind the Ronin. A huge moon hangs over the enemies, mirrored in the wet floor. The hand settles on the sword. The name appears. |
| 1.2 to 2.1s | **It goes out** | The thumb pushes the blade open. A shadow crosses the moon until only a thin ring is left, then nothing. The last light is a line along the open blade. |
| 2.1 to 3.1s | **The cuts** | The Ronin vanishes. Eight cuts cross the dark, faster and faster. Each lights the enemies and the floor for an instant and leaves a hairline of light. |
| 3.1 to 5.0s | **Silence** | The Ronin stands with their back to the enemies and slides the blade home. Every hairline hangs still. Nothing else moves except dust, breath and cloth. |
| 5.0 to 5.6s | **The click** | The blade clicks home. A dead stop of 0.1s, five impact frames in 0.38s, then every cut opens at once. **The damage lands here, at 5.48s.** |
| 5.6 to 8.0s | **The moon returns** | The last cut runs on into the sky and splits the night. Moonlight pours through onto the broken floor. Defeated enemies slide apart. The Ronin stands small in the light, then the camera returns to the game in the last 0.5s. |

**Who falls apart:** only enemies the hit defeats. Survivors, bosses included, stagger with glowing cuts that close again, so the picture never shows a kill that did not happen.

**Impact frames:** five of today's thirteen: the hand on the sword, the drawn blade, the crossing cuts, the mark filling the screen, and the beams. They keep their approved look.

## 3. Camera

Six shots, one for each beat. Each has one thing to look at.

1. **The moon:** a slow push from low behind the Ronin while the moon grows.
2. **It goes out:** a close side view of the hand and guard. The dying moon reflects in the blade.
3. **The cuts:** one unbroken shot. The camera whips from cut to cut and always arrives a moment late.
4. **Silence:** a very slow half circle around the Ronin, ending on the blade and hand with the enemies blurred behind.
5. **The click:** a dead stop, then a fast pull back with a wider lens as everything opens.
6. **The moon returns:** one long rise from the reflection in the floor to the split sky, then down into the game's own view.

- No shot passes through a rock, wall or enemy. Anything in the way turns see-through, as it does today.
- The camera meets the game's view at both ends without a jump.

**The Ronin's body:** breath before every move, hips before shoulders before hands. Cloth and hair arrive late and settle after the body stops. During the silence only the hands work.

## 4. Shake

| Beat | Shake |
| --- | --- |
| The moon | None |
| It goes out | One soft, low pulse |
| The cuts | A short kick along each cut's direction, a little stronger each time |
| Silence | None at all |
| The click | Nothing for 0.1s, then the biggest jolt when the cuts open, with a small tilt and zoom |
| The moon returns | A slow, heavy rumble that fades, then small bumps as large stones land |

All of it follows the player's shake setting, and Reduce Flashes keeps working.

## 5. Picture

**Light:** one source at a time. Full moonlight, then only the blade, then only the cuts, then moonlight again. Colors stay ink black, silver and pale violet.

In order of importance:

1. **Solid enemies.** Today they are flat pictures turned toward the camera. Each becomes a rounded body built from the outline of its own picture, so every enemy and boss works without a model made by hand. A cut shows a glowing inner face, and the halves slide along it, tip and land.
2. **Wet floor.** A thin sheet of water with short traced reflections of the moon, blade, cuts and enemies. Ripples run out from the Ronin's feet and from falling stones.
3. **Moonlight beams.** Light through mist from the split sky, blocked by enemies and slabs.
4. **Steel.** A sharp highlight that runs along the blade and shows its temper line.
5. **Contact shadows** under feet, stones and slabs.
6. **Motion blur, light shafts and lens streaks,** as in Zen's scene. Blur only on the cuts and the pull back, never in the silence.
7. **Ground detail made in code:** cracks, grain and puddles.

**After the scene** the scar stays on the real ground as it does today, and dust drifts on for up to 2s below the fighters.

**Slower devices:** quality drops in this order: ground detail, lens streaks and shafts, motion blur, beams, traced reflections (replaced by a simple glow on the floor). Solid enemies and the light of the story always stay. If the lowest level is still too slow, the 2D version plays.

## 6. Sound

One score that follows the scene's clock, built like Zen's.

| Beat | Real recordings | Synthesized |
| --- | --- | --- |
| The moon | Night wind, cloth, one low temple bell far away | A soft, low hum |
| It goes out | The guard opening, wind dying | The hum sinks and a high tone thins out to nothing |
| The cuts | Katana swings and slices, each from its own side | A bass pulse under each cut, rising in pitch |
| Silence | One long, slow sheathing | Nothing but one heartbeat near the end |
| The click | The real click, alone, then blade, ice breaking and rock at once | One deep boom as the cuts open |
| The moon returns | Deep ice cracking across the sky, falling stone, water, wind coming back | A warm, low chord that rises with the light, and the bell again |

- The 0.1s after the click is fully silent.
- New recordings come from public domain or CC0 sources and are listed in a `CREDITS.md` next to the clips. The search starts with OpenGameArt, Wikimedia Commons, NOAA and the National Park Service.

## 7. What changes in the code

- **Own timing:** all ultimates share one set of beats today (`ultimate.timing` in `data/config.js`). A class's 3D script gets its own beats, impact frame list and length limit. The others keep theirs.
- **Flicker must be cut loose first:** `data/katana/flickerSolid.js` borrows light, hero, moon and slow motion settings from `data/ultimates/moonless.js`. It gets its own copies before anything else changes, and must look the same after.
- **Script and play:** `data/ultimates/moonless.js` and `cinematics/ultimates/solid/plays/MoonlessPlay.js` are rewritten.
- **Picture:** the effects from Zen's scene live in `cinematics/worldEnd/solid/gl/DeepCanvas.js`. The Ronin's scene gets them without slowing the other ultimates.
- **New files:** solid enemies, the wet floor, the score and its voices, one class per file, with every number in `data/`.

**Tests**
- It always lasts 8s; every other ultimate stays within twice its 2D length.
- It hits the same enemies for the same damage as the 2D version, once.
- Only defeated enemies come apart.
- If the 3D breaks at any beat, the 2D takes over and still lands the hit once.
- No second holds more than 3 full-screen flashes.
- No shake during the silence, and no camera jump at either end.
- Flicker's settings are the same as before.

## 8. Order of work

Each part ends with a short explanation, how to test it, and the user's approval.

1. **Story, camera and motion.** Research first. Then cut Flicker loose, add the new beats, the six shots, the Ronin's movement, the solid enemies, the impact frames at the click and the shake. The current sounds are moved to the new times for now.
2. **Light and effects.** The wet floor, beams, steel, contact shadows, lens effects, ground detail, the split sky, and the quality levels.
3. **Sound and polish.** Recordings, the score, credits, a frame rate check and a bug hunt. Then update the GDD (§12, §12.1, §13).

**Before showing any part:** screenshots of every beat, with a small group, a crowd, a boss, and a player standing next to a wall. The frame rate is measured, and `node tools/check.mjs` passes.

## 9. To judge while playing

Screenshots can't show motion, and Claude can't hear the result. These need the user:

- Is the story clear without being told?
- Does the silence feel tense or too long?
- Does the click hit hard enough?
- Does the aftermath feel earned, or slow?
- Does the scene stay enjoyable after many uses?
- Is the scene too dark on your screen?
- Do any sounds feel fake, thin or too loud?

**If it looks too simple:** the one exception worth considering is allowing image textures for this scene only. That needs the user's approval.

## 10. What turned out differently

- **Reflections** come from drawing the scene a second time upside down, not from traced rays. That is sharper, and it also mirrors what the camera cannot see.
- **The camera in the silence** moves along an arc of about 60 degrees, not a half circle. A longer one would swing past enemies standing close.
- **Legends and bosses** never come apart, even when the hit defeats them. A defeated Legend still explodes in the game right after, and bosses have endings of their own.
- **Between the click and the hit** the silence lasts 0.1s as planned. Then rising steel and soft ticks follow the impact frames, so the hit has something to break.
- **Falling halves** have their own landing sounds beside the score, so nothing splashes when nobody falls.
- **Eight quality levels** instead of the usual five, so each extra can be dropped alone.
- **The sound is not waited for.** It is ready a few seconds after loading starts, usually before the loading screen ends. Until then, separate sounds play at the same moments.

## 11. Second round: a bigger mark and more thunder

Approved by the user on 2026-12-26 after the first playtest: the hit did not feel strong enough, and the marks on the ground were small and plain next to Zen's worlds.

**Kept:** 8s, the damage and area, every current sound, and clean sword cuts instead of a crater like Zen's.

| | Before | Goal |
|---|---|---|
| Main rift | 33 px wide, 410 px long | about 100 px wide, about 825 px long |
| Six side cuts | 7 px wide, 480 to 640 px long | 20 to 25 px wide, edge to edge of the attack area |
| Broken slabs | a thin strip | about 60 to 100 px on each side of the main rift |
| Marks back in the game | thin lines, gone after about 2s | the same size as in the scene, for about 6s (part 3) |

**Part 1, the ground (built 2026-12-26):** the rift, the cuts, the slabs, layered rock, running water, light and mist from below. The camera had been so low that the marks were almost edge-on, so the pull back is higher and the last shot climbs above the whole wound.

**Part 2, sound and light (built 2026-12-26):**
- A deep thunder crack on the hit and a roll of 3 to 4s under it, added to the current sounds.
- A short, sharp lightning crack on each of the eight cuts, each a little stronger, stopping dead when the silence begins.
- A thin branch of pale moonlight along each cut, with no full-screen flash.

**Part 3, back in the game (built 2026-12-26):** a top-down picture of the finished 3D ground lies on the map at its real place and size. Its glow cools in about 2s, it turns fainter so enemies and warnings stay clear, and it is gone after about 6s. The scene also keeps the detail of the stone until the very end, so nothing changes at the handover.

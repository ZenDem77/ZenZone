# ZenZone: Only One Walks Out

Single-player web game built with HTML5 Canvas and vanilla JavaScript (ES modules). The full design is in `docs/GDD.md`. Read it before making changes and follow it. Its §15 lists the open questions.

## Read first
Read these before doing anything else in a new chat, so the user never has to repeat them:
1. `docs/CLASS_BLUEPRINT.md`: everything a class needs (skills, looks, 2D and 3D ultimates, slow motion, sounds, texts, tests) and the only questions to ask. When the user describes a new class, ask those, then build the rest from the blueprint. Update it when the way classes work changes
2. `docs/GDD.md` §16: the phone version, which parts are built, and the rules every new feature must follow

## Run and check
- Play: open `index.html` through a local server (VS Code Live Server); it doesn't work from `file://`
- Check: `node tools/check.mjs` checks the rules below and runs the tests in `tests/`; run it after every change and before every commit
- See: `node tools/shot.mjs tools/scenes/tour.mjs [output folder]` takes screenshots of the main screens in a real browser; look at them after visual changes
- When fixing a bug in game logic, add a test that fails without the fix

## Workflow
- Work comes as specs, often split into parts: do one part, explain it briefly, tell me how to test it, then wait for my approval before the next
- After a step works, update the `docs/GDD.md` sections named in the request: edit the Markdown in place so its rules and numbers match the game, and list new files in §13
- Every change players can see also adds or updates a line in the current version's notes in `data/patchNotes.js`, in the same part of the work: short, in plain words, number changes as old → new compared with the last released version, and never naming a secret (GDD §12, Patch Notes). A new version branch starts with its own entry at the top
- Keep explanations short

## Phone and touch
- Everything we add or change must work on a phone with fingers only, and is not done until it does: follow "Rules for new features" in GDD §16
- No action may need a key, a hover, a right-click or the mouse wheel; buttons must be finger-sized and texts readable at phone size
- Texts that name a key or the mouse also need touch words
- Add a touch test in `tests/touch.test.mjs` for new controls, and say how to try it on a phone when a part is done

## Code
- One class per file
- Clean code with no inline comments
- Draw everything with canvas shapes, no sprites or image files; use a seeded random when something must look the same every run

## Data
- All tunable values (stats, caps, timings, sizes, colors, boss numbers) live in `data/config.js`, never hard-coded in game logic
- Enemy numbers (tier stats, enemy attack behavior, AI profiles, spawn settings) live in `data/enemies.js`; dungeon boss moves, combos and ranks live in `data/dungeonBosses.js`, their sounds in `data/bossSounds.js`; Zen's combos and brain settings live in `data/zen.js`, his Apex skills in `data/zenSkills.js`, their sounds in `data/zenSounds.js`, his ultimate in `data/zenUltimate.js` and its scene in `data/worldEnd/`
- Per-class settings (abilities, cooldowns, charge times, glyphs) live in each class's entry in `data/classes.js`, so new classes are easy to add
- Other game data lives in its own file in `data/` (items, skill cards, character tabs and slots)
- Player-facing tutorial and glossary text lives in `data/tutorial.js` and `data/glossary.js`, each string in a standard and a simple version, with `{placeholders}` that read numbers from config so text never drifts from the real values

## Systems
- All damage goes through one damage function in `systems/DamageSystem.js`
- All saving goes through `systems/SaveSystem.js`
- Game logic runs on a fixed 60 updates per second; gameplay timers use the game clock, while visual effects and animations run on real time

## Sound
- Every new animation or skill gets its own sounds in the same part of the work, timed to its key moments
- For big moments (ultimates, boss skills, cutscenes), layer free real recordings with synthesized bass and texture, following "Big-moment sound" in GDD §12.1
- Only use public domain or free-to-use recordings, and list each source in a `CREDITS.md` next to the clips
- No drum-like sounds except the heartbeat

## Git
- `main` is the offline game; the online version stays on `Online-v1.0.0` and is never merged unless asked
- Commit messages: a short title, then a numbered list of features only, each written as "Name: short description"; no implementation details and no Co-Authored-By line
- When asked to commit to a new branch, name it with the next version number (`v0.0.N`; check `git branch -a` for the latest)
- Ask before pushing unless told to push

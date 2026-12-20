# ZenZone: Only One Walks Out

Single-player web game built with HTML5 Canvas and vanilla JavaScript (ES modules). The full design is in `docs/GDD.md`. Read it before making changes and follow it.

## Workflow
- Work comes as specs, often split into parts: do one part, explain it briefly, tell me how to test it, then wait for my approval before the next
- After a step works, update the `docs/GDD.md` sections named in the request
- Keep explanations short

## Code
- One class per file
- Clean code with no inline comments
- Draw everything with canvas shapes, no sprites or image files; use a seeded random when something must look the same every run

## Data
- All tunable values (stats, caps, timings, sizes, colors, boss numbers) live in `data/config.js`, never hard-coded in game logic
- Enemy numbers (tier stats, enemy attack behavior, AI profiles, spawn settings) live in `data/enemies.js`
- Per-class settings (abilities, cooldowns, charge times, glyphs) live in each class's entry in `data/classes.js`, so new classes are easy to add
- Other game data lives in its own file in `data/` (items, skill cards, character tabs and slots)
- Player-facing tutorial and glossary text lives in `data/tutorial.js` and `data/glossary.js`, each string in a standard and a simple version, with `{placeholders}` that read numbers from config so text never drifts from the real values

## Systems
- All damage goes through one damage function in `systems/DamageSystem.js`
- All saving goes through `systems/SaveSystem.js`
- Game logic runs on a fixed 60 updates per second; gameplay timers use the game clock, while visual effects and animations run on real time

## Git
- Commit messages: a short title, then a numbered list of features only, each written as "Name: short description"; no implementation details and no Co-Authored-By line
- When asked to commit to a new branch, name it with the next version number (`v0.0.N`; check `git branch -a` for the latest)
- Ask before pushing unless told to push

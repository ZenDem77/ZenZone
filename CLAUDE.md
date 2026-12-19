# ZenZone: Only One Walks Out

Online web game (solo, co-op boss runs, PvP) built with HTML5 Canvas and vanilla JavaScript (ES modules). The full design is in `docs/GDD.md` and the online design in `docs/MULTIPLAYER_PLAN.md`. Read them before making changes and follow them.

## Workflow
- Work comes as specs, often split into parts: do one part, explain it briefly, tell me how to test it, then wait for my approval before the next
- After a step works, update the `docs/GDD.md` sections named in the request
- Keep explanations short

## Code
- One class per file
- Clean code with no inline comments
- Draw everything with canvas shapes, no sprites or image files; use a seeded random when something must look the same every run
- Simulation code (`data/`, `entities/`, `ai/`, `world/` except Camera, the simulation systems, `net/`) runs in the browser and in Node: it never uses window, document, canvas, localStorage, audio, performance or Math.random, and talks to presentation only through world events
- Presentation (drawing, sound, effects, camera, HUD) lives in client code that reacts to world events; drawing lives in `views/` and `effects/`, never in entities
- The game server lives in `server/` (Colyseus on Node 22, hosted on Fly.io). It imports the shared simulation and data by relative path, never client folders, and keeps its secrets in Fly secrets
- The server runs as one machine, because presence, lobbies and running rooms are kept in memory
- Raise `net.protocolVersion` in `data/config.js` whenever client-server messages or snapshots change
- Server tests run against a local server and change only a test account; they restore what they change and never write to real players' saves

## Data
- All tunable values (stats, caps, timings, sizes, colors, boss numbers) live in `data/config.js`, never hard-coded in game logic
- Enemy numbers (tier stats, enemy attack behavior, AI profiles, spawn settings) live in `data/enemies.js`
- Co-op bosses (level, stats, attacks) live in `data/bosses.js`
- Per-class settings (abilities, cooldowns, charge times, glyphs) live in each class's entry in `data/classes.js`, so new classes are easy to add
- Other game data lives in its own file in `data/` (items, skill cards, character tabs and slots)
- Player-facing online text lives in `data/online.js`, each string in a standard and a simple version
- Player-facing tutorial and glossary text lives in `data/tutorial.js` and `data/glossary.js`, each string in a standard and a simple version, with `{placeholders}` that read numbers from config so text never drifts from the real values

## Systems
- All damage goes through one damage function in `systems/DamageSystem.js`
- Game saves are written only by the game server, through `server/src/persistence/`; the browser keeps only volume settings and tutorial progress, through `systems/DeviceStorage.js`
- Game logic runs on a fixed 60 updates per second; gameplay timers use the game clock, while visual effects, animations and network timers run on real time; in co-op and PvP the server clock never stops

## Git
- Commit messages: a short title, then a numbered list of features only, each written as "Name: short description"; no implementation details and no Co-Authored-By line
- When asked to commit to a new branch, name it with the next version number after the latest in `git branch -a` (`v0.1.N` since the online release)
- Ask before pushing unless told to push

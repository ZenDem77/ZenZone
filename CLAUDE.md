# ZenZone: Only One Walks Out

Single-player web game built with HTML5 Canvas and vanilla JavaScript (ES modules). No sprites, shapes only. The full design is in `docs/GDD.md`. Read it before making changes and follow it.

## Rules
- One class per file
- Clean code with no inline comments
- Work step by step in the order of section 14 of the GDD: finish one step, explain it briefly, then wait for my approval before the next
- Keep explanations short
- All tunable values (stats, caps, timings, boss numbers) live in `data/config.js`, never hard-coded in game logic
- Enemy numbers (tier stats, enemy attack behavior, spawn settings) live in `data/enemies.js`
- All damage goes through one damage function in `systems/DamageSystem.js`
- All saving goes through `systems/SaveSystem.js`
- Game logic runs on a fixed 60 updates per second, and all timings use the game clock
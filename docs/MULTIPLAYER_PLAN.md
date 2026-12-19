# ZenZone Multiplayer Plan

This plan makes the game fully online: an authoritative server runs every session (solo map play, co-op boss runs for 2 to 4 players, and PvP for 2) and owns every save. Where this plan and the fully online decisions differ, the decisions win; sections are rewritten as each step lands. Accounts, usernames, the `match_results` and `match_participants` tables, and `AuthService.getAccessToken` already exist. All steps are done: the simulation split (2a), the headless proof (2a), the server skeleton (1 and 7), the server-owned database (12), solo online (5, 6, 9), presence and lobbies (8), co-op boss runs (3), PvP (3, 9, 11) and the final pass, with known limits in 14.

## 1. Server stack and hosting (done)

The static game stays on Vercel. Vercel functions cannot hold WebSocket connections, so the game server runs on a separate, long-lived Node.js service.

- Framework: Colyseus 0.18 (`@colyseus/core` and `@colyseus/ws-transport`) on Node.js 22, in `server/` with its own package.json. It imports the shared simulation and `data/` by relative path.
- Host: Fly.io app `zenzone-server`, one always-on shared-cpu-1x machine (512 MB) in Frankfurt. One machine is required while sessions and rooms live in memory. Deploy from the repo root with `npm run deploy:server` (add `--ha=false` on the first deploy); `.dockerignore` keeps the image to the simulation, data and server.
- Secrets on the server only: `SUPABASE_URL` now; the service role key arrives with the database step. `SUPABASE_JWT_SECRET` is only needed for projects on the legacy HS256 secret (this project signs with ES256).
- The client connects to `GAME_SERVER_URL` (https, upgraded to wss by the SDK), written into `data/env.js` as `serverUrl`. The browser SDK is vendored as `vendor/colyseus.js`.
- `GET /health` returns `ok`, the protocol version, uptime and the number of sessions; Fly checks it every 30 s.

## 2. Authoritative model

The server owns the truth. Clients send inputs and draw what the server says.

- Clients send: movement direction, aim angle, and button presses (attack, heavy charge start and release, dash, defend, heal), each stamped with a client tick number.
- The server owns: positions, hits, damage (its own copy of the DamageSystem formula), HP, cooldowns, the 0.35 s defend window, dash charges and invincibility, stagger and knockback, telegraph timing, Zen's behavior and attack choice, drops, and match results.
- The client never decides a hit, a parry, a kill or a reward. Any event the client shows early is a prediction that the server confirms or cancels.

## 2a. Shared simulation (done)

The game logic runs unchanged in the browser and in Node, so the server can run the same code.

- Simulation: `data/`, `entities/`, `ai/`, `world/` except `Camera.js`, and the simulation systems. It never uses window, document, canvas, local storage, audio, performance or `Math.random`. `npm run check:sim` follows its imports and fails on any of these or on a client folder.
- Worlds: `world/CombatWorld.js` holds the map, player, enemies, projectiles, drops and explosions and runs one tick with `step(dt, clock, frame)`. `MapWorld` adds spawning and the entrance; `BossRoomWorld` adds the boss, the door lock and victory.
- Input: one `world/InputFrame.js` per tick (move direction, aim point, attack held, HUD block, and press times for attack, dash, defend and heal). This is the shape clients will send.
- Output: the world emits events through `systems/SimEvents.js`. Client presenters (`systems/presenters/`) turn them into sound, effects, camera shake and HUD feedback; `views/` draws entities and keeps visual-only state. `HitStopSystem` turns events into time phases, and can be switched off where freezes become presentation only (co-op, PvP).
- Randomness: `systems/Random.js` draws from the world's seeded stream (`systems/SeededRandom.js`); each world gets a seed when created (random in the browser, chosen by the server online).
- Players are created through `world/PlayerFactory.js`, so no data file imports an entity.
- Headless proof: `npm run sim:headless` runs a map world with a scripted player in plain Node for 60 s of game time per class, checks positions and HP every tick, and repeats each run to prove the same seed gives the same result (about 0.4 s of real time per minute of play).

## 3. Rooms

### PvP (2 players, done)

- A player sends a PvP request from the player list; accepting opens a PvP lobby for the two. No matchmaking.
- Modes (picked by the challenger): Save vs save, where each picks one of their own slots and fights with its real level, items and stats (unbalanced by design), and Standard, where each picks any class and any level from 1 to 100 and StatSystem computes the stats. Changing the mode clears both picks. The match starts 3 s after both press Ready (`pvp.startDelay`).
- Arena: the boss room with the door sealed and no enemies; players spawn on opposite sides (`pvp.spawns`). Best of 3 rounds (at most 5 if rounds are drawn). Each round starts with fresh players at full HP, a 3 s countdown and a 90 s limit; at time-up the higher HP share wins the round.
- Heavy attacks count as gold: releasing a heavy starts a 0.45 s commit (`pvp.heavyCommit`) with a gold telegraph and the gold cue sound. The attacker stands still, aim locks 0.2 s before the strike, then the melee dash (0.12 s) or the heavy arrow fires. The defender's 0.35 s window is the last 0.35 s before contact; a gold arc while the heavy charges is a warning only. Normal attacks stay normal: only a dash avoids them.
- A melee parry deals parry damage and staggers the attacker 0.7 s (`pvp.parryStagger`); a ranged evade slows the attacker's movement and dash to 0.5× for 1.5 s.
- PvP never changes a save: no exp, no materials, no death penalty. No rewards; wins and losses are tracked per account.

### Co-op boss runs (2 to 4 players, done)

- Bosses live in `data/bosses.js`, each with its own level, stats, timings and attacks. Zen is not a co-op boss. The first entry, the Trial Warden, is a placeholder that reuses Zen's attacks with numbers to be replaced.
- The host creates a boss lobby, picks the boss and invites up to 3 players. Each player picks one of their own slots and presses Ready; the host starts when everyone is ready. There is no level requirement: the normal level factor (0.3 to 1.3) applies.
- The run uses the boss room layout. Players start side by side at full HP; the solo save's HP, position and checkpoints are not touched. The intro plays for everyone, cannot be skipped, and follows the server's clock.
- Scaling is fixed when the fight starts and never changes when players leave or disconnect: HP × N and damage × (1 + 0.5 × (N − 1)) for N players (`coop.scaling` in `data/config.js`). One-shots from scaled gold hits are intended.
- Targeting: after each attack the boss picks its next target, scoring each standing player by nearness, recent damage dealt to the boss and time since last targeted (`coop.targeting`). A red marker over the target is visible to everyone. Telegraphs are visible to all, and slashes and projectiles hit anyone in their area.
- Downed: at 0 HP, on leaving, or on disconnect a player is downed with no revive. A downed player can spectate (the camera follows living teammates) or go back to the lobby. Everyone down ends the run as a failure 2 s later, which costs nothing.
- A win adds 1 to `coopBossesDefeated[bossId]` on every participant's slot, standing or downed. `server/src/rewards/CoopRewards.js` is the hook for per-player rewards (none yet). Every run is written to `match_results` and `match_participants`.
- The result panel stays up to 30 s (`coop.resultLinger`), then everyone returns to the lobby, which is ready for another run.

## 4. Tick rate and network rates

| What | Rate | Interval |
| --- | --- | --- |
| Server simulation | 60 updates per second (same as today) | 0.0167 s |
| Client input send | 60 per second, one input frame per message | 0.0167 s |
| Server snapshot broadcast | 20 per second, full entity once then changed fields only; enemies farther than 1400 px every 10th snapshot | 0.05 s |
| Remote entity interpolation delay | 2 snapshots | 0.1 s |
| Latency target for a good match | round trip under 0.15 s | |

The server keeps the 60 updates per second fixed step so the combat feel and every tuned timing stay the same.

## 5. Hit-stop, slow-motion and the evade slow

Today TimeSystem freezes or slows the whole game clock: parry 0.2 s stop then 0.3 s at 0.3×, gold impact 0.25 s stop then 0.4 s at 0.25×, perfect dodge 0.1 s stop, plus heavy, wall slam and death stops. One shared clock cannot freeze for one player while three others keep fighting.

- The server clock never stops or slows. The simulation always runs at 1×.
- Hit-stop and slow-motion become presentation only. The server sends an event (parry, gold impact, perfect dodge), and each client plays the freeze or slow locally, for the players involved, on real time. Other players see a short flash instead.
- During a local freeze, the client keeps buffering inputs and catches up on the server's timeline when the effect ends, so nobody loses actual time.
- Co-op (done): the client freezes only its own view for its own player's hit-stop and gold impact (`displayFrozen` in the co-op screen), while inputs keep flowing; teammates' parries, gold impacts and perfect dodges show as a burst at that player instead. Slow-motion phases are not shown in co-op.
- Solo exception (done): a solo room has one player, so its server runs the real hit-stop, slow-motion, gold-impact freeze and boss gold focus (`systems/BossFocus.js` in the simulation, zoom and vignette in `systems/BossFocusSystem.js` on the client). Snapshots carry the speed, and the client's prediction follows it. Presses made during a freeze carry over to when it ends; presses made while paused, during the boss intro or on the end screen are dropped.
- The evade slow (0.5× for 1.5 s) is separate from TimeSystem and applies to enemies. In PvP (done) it slows only the attacking player's movement and dash (`Player.slowFor`).

## 6. Prediction, interpolation and latency

- Local player: predicted. The client applies its own movement and dash immediately, keeps a buffer of unconfirmed inputs, and replays them on top of each server snapshot (reconciliation). Small errors are smoothed over 0.1 s, and large ones snap.
- Other players, enemies and Zen: interpolated 0.1 s in the past between snapshots. Telegraphs are shown from server events with their real start time, so a 0.8 s red windup still looks like 0.8 s.
- Attacks: the swing animation plays at once on the client, but damage numbers wait for the server.
- Done for solo (`net/Prediction.js`, `net/PredictionWorld.js`, `net/RemoteTimeline.js`): every snapshot resets the local player to the server's state and replays the unacknowledged inputs; corrections under 120 px are smoothed over 0.1 s. Swing, dash, heal and bow sounds and the heavy strike effects play from the prediction, and the server's copies are skipped. Arrows are not predicted yet.

### Judging the 0.35 s parry and evade windows under latency

Inputs are already stamped with the game clock. On the server, each input carries the client tick it was pressed on.

- The server keeps 0.2 s of history (12 ticks) for every attack's hit frame and every player's defend state.
- When a defend input arrives, the server rewinds to the tick the player pressed it, adjusted for that player's measured latency, and checks it against the hit frame the player was seeing. This is server rewind, the same idea as lag compensation in shooters.
- The rewind is capped at 0.2 s. A player with a worse connection gets judged at the cap, which slightly shrinks their effective window instead of letting lag rewrite the past.
- For PvP the attacker's clock decides when the attack started, and the defender's rewind decides whether the defense landed inside the window. Ties go to the defender, which matches how the game feels today.
- Done for solo (`systems/DefendRewind.js`, cap in `net.defendRewind`): each input carries the server time the player was looking at. A gold hit on a player who is not defending is held until that player has seen it land or the cap passes; a defend press in that time turns it into a parry or evade, and the 0.35 s stance is started as far back as the player's lag. Offline play never holds hits.

## 7. Connecting and verifying players (done)

1. After login the client joins the `home` room with the Supabase access token and `protocolVersion` from `net` in `data/config.js`, shared by client and server.
2. A protocol mismatch is refused with code 4201; the client shows "A new version is available" with a Reload button.
3. The server verifies the token with the project's JWKS (or the legacy secret), checking expiry, issuer (`<SUPABASE_URL>/auth/v1`) and audience (`authenticated`), with 5 s of clock tolerance. Failures are refused with code 4202.
4. One session per account: a newer login closes the older connection with code 4101; that client saves its run and shows "Logged in elsewhere" with "Play here instead".
5. The client pings every 5 s for latency and retries every 10 s while the server is unreachable, showing the "Server unavailable" screen with a countdown and a "Try now" button; it returns to the home screen once connected.
6. Home room requests (done): `slots`, `newCharacter` and `deleteCharacter` answer with the slot summaries; creating or deleting a character first closes any open or held solo room for that account.
7. Still to come: loading the username from `profiles` (a player without one cannot join), and sending a refreshed token on reconnect, since tokens expire after about 1 hour.

## 8. Presence, invites and lobbies (done)

No lobby codes and no matchmaking: players find each other on the home screen.

- Player list: every account with a username, with its status (offline, online, playing solo, in a lobby, in a match) and PvP wins and losses. The server (`server/src/social/`) loads it from `profiles` and `player_stats`, sends it after login and pushes every change to everyone.
- Boss invite: inviting from the list makes the sender host of a boss lobby (up to 4, pending invites included). PvP request: accepting puts both players in a 2-player lobby, which becomes the select screen in Step 8.
- Requests expire after 30 s (`net.social.requestExpiry`). Both sides get a notice: accepted, declined, expired, busy, cancelled or went offline.
- Busy rules: players in a lobby or match cannot be invited or challenged, nobody can invite themselves or send the same request twice, and nobody can start a solo run while in a lobby. A solo player can be invited; accepting saves and closes the run.
- The host leaving closes the lobby and cancels its invites. Going offline leaves the lobby; logging in on another device keeps it.
- Messages from the home room: `players`, `player`, `incoming`, `requestClosed`, `lobby`. Requests to it: `invite`, `challenge`, `respond`, `cancelRequest`, `leaveLobby`, `createLobby`, `refreshProfile`.

## 9. Reconnects

- Co-op (done): a dropped player is downed at once (logging out counts as death in co-op) and can reconnect within 20 s (`coop.reconnectHold`) to spectate. A player who left cannot rejoin that run.
- PvP (done): a dropped player's character stands still in the arena and can be hit. Not back within 30 s (`pvp.reconnectHold`), they lose that round; still not back 30 s later, they lose the match. Reconnecting in time resumes the fight with a full snapshot. Leave match counts as a loss at once, and a player who never joins forfeits.
- Solo (done): on a drop the server saves the position at once, freezes the run and holds it for 60 s (`net.persistence.disconnectHold`). The client reconnects on its own and shows "Reconnecting…"; joining the same slot from a refresh, a new tab or another device takes over the frozen run with the same enemies. After 60 s the run is saved and closed, and the next login starts from the saved spot with fresh enemies.

## 10. Anti-cheat basics (done)

- Clients send only input frames (keys, aim, presses). The server applies one frame per tick through the same entity code as the game, so movement speed, cooldowns, dash charges and heal timing are enforced by the simulation itself; there is no client-reported position, damage or HP.
- Malformed or out-of-order frames are dropped, and the input buffer is capped (`net.snapshot.maxInputBuffer`): a flood of frames is merged instead of applied faster.
- Aim and timing come from the client, but outcomes come from the server, so speed hacks and damage hacks do nothing.
- Each connection is tied to one verified user id. Saves and results are only written by the server.
- Not built: logging suspicious patterns (for example perfect parries in every match) for review. See Known limits.

## 11. Writing match results

- At the end of a match, the server inserts a row in `match_results` (mode `pvp` or `coop`, plus `details` and `ended_at`) and one row per player in `match_participants` (outcome, the slot used, and stats such as damage dealt, parries, time alive), using the service role key.
- PvP matches and their participants are readable by every logged-in player (wins and losses are public); co-op matches only by the players who took part. Players have no insert, update or delete rights, so only the server writes.
- PvP totals live in `player_stats` (`pvp_wins`, `pvp_losses`), one row per account, readable by every logged-in player and written only by the server. Done: a PvP match writes the win and loss (a draw writes neither), a `match_results` row (mode, winner, reason, rounds) and `match_participants` rows (win, loss or draw, slot in save vs save, rounds won, class and level); the player list updates at once.

## 12. Server-owned saves (done)

The server owns every save, so a save can be trusted in every mode.

- `characters`: one row per account and slot (1 to 3, one character each). Progression columns: class, save format version, level, level progress, inventory, difficulty, `bosses_defeated` (Zen difficulties), `coop_bosses_defeated` (boss id to win count), checkpoints per difficulty, playtime and an update notice flag. `moment` holds the in-memory state the server persists every 5 s and on logout: area, position (or `atEntrance`), HP and cooldowns. Enemies always respawn fresh; the old full saved moment is retired. `revision` orders server writes.
- Row level security: players read only their own `characters` rows; `profiles` and `player_stats` are readable by every logged-in player. Players cannot insert, update or delete `characters`, `player_stats` or the match tables, and can no longer write `saves`, which stays read-only as a record; the browser no longer reads or writes it. Only the service role writes.
- Validation: `systems/SaveFormat.js` holds the save checks and the old-format conversion, shared by the browser and the server, so the server accepts exactly what the game accepts.
- Migration (done 2026-12-19): `server/scripts/migrate-saves.mjs` reads every cloud save with the service role, matches accounts on `profiles.username`, converts each slot through `SaveFormat`, and writes `characters` and `player_stats`. It backs up the source rows to `server/backups/` (gitignored) first, never overwrites an account already migrated without `--overwrite`, and `--verify [username]` compares every stored field with the cloud save. A boss-room moment became "outside the entrance" with its HP; tutorial progress stays on the device. Zen_7's three slots verified field for field.
- Persistence (done, `server/src/persistence/CharacterWriter.js`): progression changes are written in one batch within 1 s; position, HP and cooldowns every 5 s, on logout, on disconnect and when the room closes. The timings are in `net.persistence`.
- The browser keeps no game saves. `systems/DeviceStorage.js` keeps only volume settings and tutorial progress, and deletes the old local save keys after login.
- In PvP, save vs save fights with the slot's real level and stats; standard mode computes stats from the chosen class and level with StatSystem. The server never takes stats from the client.

## 13. Rollout order

1. Simulation split: worlds, events and presenters, input frames, views, seeded randomness. No gameplay change. Done.
2. Headless proof: a Node script runs a map with enemies for 60 s of game time with no errors. Done.
3. Server skeleton on Fly.io: Colyseus app, Supabase JWT check through JWKS, protocol version check, one session per account, health check, server URL in `data/env.js`. Done.
4. Database: server-owned character and stats tables, row-level security, no client writes on saves, migration of existing cloud saves. Done.
5. Solo online: one server room per player, prediction, reconciliation and interpolation, server persistence, pause and real hit-stop in solo, 60 s disconnect hold, login to home flow. Guest and offline code removed. Done.
6. Presence and player list, boss lobby invites and PvP requests with a 30 s expiry and busy checks. Done.
7. Co-op boss runs: `data/bosses.js`, lobby and ready flow, fixed scaling, targeting, presentation-only hit-stop, downed and spectate, `coopBossesDefeated`, reward hook. Done.
8. PvP: save vs save and standard modes, heavy attacks read as gold, best of 3, wins and losses. Done.
9. Final pass: documents, rules, known limits and a full checklist; live server redeployed with protocol 2. Done.

## 14. Known limits

- One server machine: presence, lobbies, requests and running rooms live in memory, so the Fly app must stay at one machine. A deploy or restart ends every running match and solo run (solo progress is already saved; the position is at most 5 s old), and players reconnect to the home screen.
- `player_stats` is updated read-then-write by the server; safe while there is one machine, not with several.
- Slow-motion from boss focus and the evade slow is applied in the simulation but not shown as a camera slow-down in co-op and PvP; hit-stop there is presentation only.
- Player-against-player pushing in PvP is not predicted on the client, so two players walking into each other can snap slightly.
- For the ranged heavy, the 0.35 s window is the last 0.35 s before the arrow arrives, so on long shots the gold cue at release comes well before the window opens; the window itself is always 0.35 s.
- PvP has no visible "disconnected" marker on the dropped player; the opponent only sees them stand still.
- The co-op test boss in `data/bosses.js` is a placeholder with placeholder numbers, and `CoopRewards.grant` gives nothing yet.
- No matchmaking, friends list or chat; the player list shows every account with a username.
- The tutorial does not teach co-op or PvP; they are explained in the glossary only.
- Suspicious-pattern logging (§10) is not built.
- The Google sign-in consent screen is unpublished until it is verified in Google Cloud, so new Google users may see an "unverified app" warning.

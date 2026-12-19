# ZenZone Multiplayer Plan

This plan covers real-time PvP for 2 players and co-op for 2 to 4 players against Zen. Nothing here is built yet. Accounts, usernames, the `match_results` and `match_participants` tables, and `AuthService.getAccessToken` already exist to support it.

## 1. Server stack and hosting

The static game stays on Vercel. Vercel functions cannot hold WebSocket connections, so multiplayer runs on a separate, long-lived Node.js service.

- Framework: Colyseus (rooms, matchmaking, reconnection and state sync built in) on Node.js 22 LTS. Plain `ws` is the fallback if Colyseus turns out to be too heavy, at the cost of writing rooms and reconnection by hand.
- Host: Fly.io as the first choice (regions close to players, WebSockets supported, small always-on machines). Railway and Render work the same way.
- Secrets on the server only: `SUPABASE_URL`, the Supabase JWT secret or JWKS URL to verify players, and the service role key to write match results. None of these reach the browser.
- The client connects with `wss://` to the game server. The server URL goes into the same generated `data/env.js` as the Supabase values.

## 2. Authoritative model

The server owns the truth. Clients send inputs and draw what the server says.

- Clients send: movement direction, aim angle, and button presses (attack, heavy charge start and release, dash, defend, heal), each stamped with a client tick number.
- The server owns: positions, hits, damage (its own copy of the DamageSystem formula), HP, cooldowns, the 0.35 s defend window, dash charges and invincibility, stagger and knockback, telegraph timing, Zen's behavior and attack choice, drops, and match results.
- The client never decides a hit, a parry, a kill or a reward. Any event the client shows early is a prediction that the server confirms or cancels.

## 3. Rooms

### PvP (2 players)

- A fixed arena (a closed version of the meadow, no enemies), best of 3 rounds.
- The round ends when one player's HP reaches 0. Parry and evade work against the other player's attacks, which use the same normal, red and gold telegraphs as enemies, so the defensive system carries over.
- Stats are normalized (see section 12), so a level 40 player and a level 10 player fight on equal numbers. Class choice still matters.

### Co-op (2 to 4 players against Zen)

- A shared boss room using the existing room layout. The room opens when all players are ready, then the boss intro plays for everyone.
- Zen's HP scales with the number of players, with a slight discount per extra player so groups are rewarded, for example a multiplier of 1 + 0.75 × (players − 1). Damage per hit stays the same.
- Attack choice uses the existing weights (normal 0.5, red 0.3, gold 0.2) and the guarantees: a red after 2 normals, a gold after 2 reds. With 3 or more players, the time between attacks shortens by a small factor so every player stays under pressure.
- Targeting: Zen picks a target when he starts a windup. Candidates are scored by distance, recent damage dealt to Zen (threat) and time since last targeted, so one player is not chased forever. The target is locked 0.2 s before the hit (the existing aimLockBeforeHit), and the telegraph names the target with a marker so everyone can read it.
- Telegraphs keep their windups (normal 0.4 s, red 0.8 s, gold 0.9 s) and are visible to all players. Slashes and projectiles hit anyone in their area, not just the target.
- Downed players: at 0 HP a player is downed instead of dead. A teammate standing next to them for 3 s revives them at 30% HP. If everyone is down, the attempt fails.

## 4. Tick rate and network rates

| What | Rate | Interval |
| --- | --- | --- |
| Server simulation | 60 updates per second (same as today) | 0.0167 s |
| Client input send | 60 per second, batched 2 per packet | 0.0333 s per packet |
| Server snapshot broadcast | 20 per second | 0.05 s |
| Remote entity interpolation delay | 2 snapshots | 0.1 s |
| Latency target for a good match | round trip under 0.15 s | |

The server keeps the 60 updates per second fixed step so the combat feel and every tuned timing stay the same.

## 5. Hit-stop, slow-motion and the evade slow

Today TimeSystem freezes or slows the whole game clock: parry 0.2 s stop then 0.3 s at 0.3×, gold impact 0.25 s stop then 0.4 s at 0.25×, perfect dodge 0.1 s stop, plus heavy, wall slam and death stops. One shared clock cannot freeze for one player while three others keep fighting.

- The server clock never stops or slows. The simulation always runs at 1×.
- Hit-stop and slow-motion become presentation only. The server sends an event (parry, gold impact, perfect dodge), and each client plays the freeze or slow locally, for the players involved, on real time. Other players see a short flash instead.
- During a local freeze, the client keeps buffering inputs and catches up on the server's timeline when the effect ends, so nobody loses actual time.
- The evade slow (0.5× for 1.5 s) is already separate from TimeSystem: it lives in the combat state and applies to enemies. On the server it becomes a per-attacker effect: only the attack that was evaded, and the enemy that made it, slows for the evading player's benefit. Zen slows only if he was the attacker, and in PvP the evaded player is slowed.

## 6. Prediction, interpolation and latency

- Local player: predicted. The client applies its own movement and dash immediately, keeps a buffer of unconfirmed inputs, and replays them on top of each server snapshot (reconciliation). Small errors are smoothed over 0.1 s, and large ones snap.
- Other players, enemies and Zen: interpolated 0.1 s in the past between snapshots. Telegraphs are shown from server events with their real start time, so a 0.8 s red windup still looks like 0.8 s.
- Attacks: the swing animation plays at once on the client, but damage numbers wait for the server.

### Judging the 0.35 s parry and evade windows under latency

Inputs are already stamped with the game clock. On the server, each input carries the client tick it was pressed on.

- The server keeps 0.2 s of history (12 ticks) for every attack's hit frame and every player's defend state.
- When a defend input arrives, the server rewinds to the tick the player pressed it, adjusted for that player's measured latency, and checks it against the hit frame the player was seeing. This is server rewind, the same idea as lag compensation in shooters.
- The rewind is capped at 0.2 s. A player with a worse connection gets judged at the cap, which slightly shrinks their effective window instead of letting lag rewrite the past.
- For PvP the attacker's clock decides when the attack started, and the defender's rewind decides whether the defense landed inside the window. Ties go to the defender, which matches how the game feels today.

## 7. Connecting and verifying players

1. The client calls `AuthService.getAccessToken()` and sends the Supabase JWT when joining a room.
2. The server verifies the JWT signature with the project's JWKS or JWT secret, and checks expiry, issuer and audience.
3. The server reads the user id from the token and loads the username from `profiles` with the service role. A player without a username cannot join.
4. Tokens expire after about 1 hour. Long sessions refresh the token on the client and send it again, and the server checks it on each reconnect.

## 8. Lobbies and matchmaking

- Private lobby codes: 6 characters from a set without look-alike letters (no 0, O, 1, I). The host creates a room, friends join with the code. This is the first thing to build.
- Quick match: a queue per mode and region. PvP matches 2 players, starting with a narrow skill band that widens every 10 s. Co-op fills to 4 or starts with 2 to 3 after 30 s.
- Lobby screen: player list with usernames, class choice, a ready check, then the countdown.

## 9. Reconnects

- If a connection drops, the server holds the player's slot for 30 s. The player character stands still with a disconnected marker, and in co-op Zen ignores them as a target.
- On reconnect with the same user id, the server sends a full snapshot and the player continues.
- In PvP, a player who does not return in 30 s forfeits the round, and the match after 2 forfeits.

## 10. Anti-cheat basics

- The server rejects impossible inputs: movement faster than the class speed, attacks or dashes during cooldown, more dash charges than allowed, heals while the heal is cooling down.
- Rate limits on input packets (more than 2 per tick is dropped).
- Aim and timing come from the client, but outcomes come from the server, so speed hacks and damage hacks do nothing.
- Each connection is tied to one verified user id. Results are only written by the server.
- Suspicious patterns (for example perfect parries on every attack for many matches) are logged for review rather than banned automatically.

## 11. Writing match results

- At the end of a match, the server inserts a row in `match_results` (mode `pvp` or `coop`) and one row per player in `match_participants` (outcome, plus stats such as damage dealt, parries, time alive), using the service role key.
- Row level security lets each player read only matches they took part in. There are no insert, update or delete policies for players, so only the server can write.

## 12. Trusting stats: cloud saves are not trusted

Cloud saves live in each player's own database row, which they can edit. Level, stats and inventory from a save must never decide a competitive outcome.

- PvP: normalized stats. Every player fights at fixed arena numbers per class (for example the class's level 20 stats from StatSystem), whatever their save says. Level is shown as a badge only.
- Co-op: the server recomputes stats from class and level with StatSystem and ignores any stat values in the save. Level is capped to what the account's server-owned record allows.
- Server-owned progression for online modes: online rewards (and the level used online) are stored in a table only the server writes, for example `online_progress`, with row level security allowing players to read it only. The single-player cloud save can keep being edited without affecting online play.
- The server never reads inventory, items or materials from the save for online play.

## 13. Rollout order

1. Simulation split: separate the combat simulation from drawing (entities emit events instead of calling sound, effects or time directly), so the same code runs in the browser and on Node. No gameplay change.
2. Server skeleton on Fly.io: JWT check, a room that echoes inputs, a lobby code flow.
3. Co-op against Zen with 2 players: authoritative boss, shared HP, targeting, presentation-only hit-stop. Then 3 to 4 players with HP scaling.
4. Prediction, reconciliation and server rewind for parry and evade, tested at 0.05 s, 0.1 s and 0.15 s simulated latency.
5. PvP with normalized stats and best of 3.
6. Match results, server-owned online progression, and quick match.
7. Reconnects, anti-cheat checks and region selection.

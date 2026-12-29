# Boss arena (working name: the Trial Ground)

**Status:** draft from 2026-12-29, waiting for decisions. Nothing is built. The bosses are discussed separately.

## 1. What it is

A place on Apex where the player picks a boss, fights it alone against the clock, and comes back to do it better. Inspired by Stygian Onslaught in Genshin Impact: three bosses at a time, six difficulties, and the best rewards for the hardest and fastest clears.

**Why the game needs it:** at level 100 with a final class there is little left to fight for. Dungeons are long and partly luck. This is short, chosen by the player, and about skill.

**It must not become:** a daily chore, a grind for power, or the only good source of anything.

## 2. How a visit goes

1. A stone circle on the Apex map, near Evermoor, opens the **choice screen**.
2. Three bosses stand side by side: name, portrait, best time, medals. The player picks a boss and a level.
3. A short intro, then the fight. The timer starts when the player can move.
4. **Result screen:** time, medals, rewards, and Again, Next boss or Leave.

- Every fight starts with full HP and everything ready. Nothing carries over between bosses, so any order works.
- **Falling costs nothing here:** no lost levels, no End Screen. Again starts at once.
- Healing works as usual. Items cannot be used.
- Leaving is allowed at any time and counts as no result.

## 3. Levels

| Level | Boss level | What changes |
|---|---|---|
| I | 80 | The basic moves |
| II | 85 | Second phase |
| III | 90 | Faster, longer combos |
| IV | 95 | One new move |
| V | 100 | A new last phase |

Beating all three bosses on a level opens the next. Harder levels should ask for new answers, not only add HP.

## 4. Medals

Three per boss and level, each earned once and kept. They do not have to be earned in the same fight.

| Medal | Condition |
|---|---|
| Victory | Beat the boss within the 180s limit |
| Swift | Beat it within 90s |
| The boss's own | One condition that teaches its fight, such as "break it twice" or "never hit by the gold attack" |

- **Why medals and not a score:** a player knows during the fight whether a medal is still possible, and it fits on a phone. The best time is kept as the personal record.
- The conditions stand on the choice screen and, small, beside the timer. A lost medal turns gray at once.
- Times are first guesses. They are set after measuring every class with `tools/balance.mjs`, so no class has it easier.

## 5. Rewards

| When | Reward |
|---|---|
| First win per boss and level | Exp materials and a crystal; from level III on a Gate Key |
| Each Swift or boss medal | More of the same, about half as much |
| All medals of one boss | A title for that boss |
| All medals on level V | Something nobody else has: see question 1 |
| Winning again | A little exp, less than a dungeon for the same time |

## 6. Coming back

- **Real dates are out:** the game is offline, and a weekly timer punishes breaks.
- **A twist each round:** once all three bosses are beaten on a level, the next round brings one new rule for everybody, such as "dashes leave fire" or "blue attacks come twice as often". Medals already earned stay.
- New bosses can join later. Three are offered, the player chooses which when there are more.

## 7. How it would be built

- **Own state** (`states/ArenaState.js`) next to the dungeon and Zen's room, with the shared fight code, boss brain and break bar the dungeon bosses use.
- **Data:** `data/arena.js` for levels, medals, rewards and twists; one file per boss in `data/arenaBosses/`.
- **Saved** through `SaveSystem`: best times, medals, open level, round. Broken data is cleaned like everywhere else.
- **Phone:** choice and result screens like the character screen, big buttons, nothing that needs a key.
- **Also needed:** guide tip, glossary, a tutorial line, sounds, touch tests, a bot plan for `tools/qa`.

| Part | What can be tried |
|---|---|
| 1. The place | Stone circle, choice screen, one fight, result screen, with the four dungeon bosses as stand-ins |
| 2. Levels and medals | Five levels, timer, conditions, saving |
| 3. Rewards | First wins, medals, titles |
| 4. Twists | One new rule each round |
| 5 to 7. The bosses | One part each, after we talk about them |
| 8. Bug hunt and balance | All classes, both devices |

The stand-ins let the whole mode be tested before a new boss exists.

## 8. Open questions

1. **What does a finished player fight for?** Suggestion: titles and looks only, such as a weapon glow or an aura per boss. More power would make everything else easier.
2. **When does it open?** Suggestion: after Zen is beaten on Apex, so it is the next goal and not a detour.
3. **Name and story:** who built it, and does it belong to Zen's story?
4. **The three bosses:** looks, themes and what each one tests.

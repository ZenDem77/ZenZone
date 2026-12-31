# ZenZone Special Class Blueprint

How to make a class of the Ronin's kind: one path, one focus, a high skill ceiling, and a look, sound and guide of its own. The next one should be equally special and play nothing like the ones before it.

Read `docs/CLASS_BLUEPRINT.md` first. Everything there still applies (files, saves, texts, tests, phone version). The special focus and its hidden guide must work with fingers only, too. This file only says what a special class adds or changes. The Ronin is the example throughout; its full design is in `docs/specs/ronin.md`. The Reaper is the second one, in `docs/specs/reaper.md`.

Parts marked **(proposed)** are suggestions the user has not decided on yet.

## 1. What makes a class special

| | Regular class | Special class |
| --- | --- | --- |
| Paths | Usually two | **Always one**, with one final class |
| Built around | A way to fight | **One focus:** a single action that everything else serves |
| Resource | Cooldowns | **A resource of its own**, earned by playing well and lost by mistakes |
| Skill | About equal for everyone | Weak in unskilled hands, strong in skilled ones |
| Passives | One, at level 20 | One at level 20, plus **more passives** at level 20 or 50 that change how the player fights without raising a stat |
| E skill | A cast of 0.42s | May have a mini ultimate of its own |
| Ultimate in 3D | The shared beats and ink frames | May have a scene of its own that tells a story |
| Look at level 1 | A plain circle with a weapon | Dressed from the start, with a body that moves |
| Teaching | Lessons and the first-run guide | **A hidden guide** found during a run |
| Class Select | Under Beginner: says what it does | Under Advanced: its real look, what it does and a list of strengths |

## 2. The focus

Choose this first, because every other choice follows from it. The focus is the one action the player looks forward to. The Ronin's is the **heavy attack**: cuts, dodges and parries fill the moon, and Moon Draw spends it.

**Each special class takes a focus no other special class has.**

| Focus | What it could mean (proposed) | Taken |
| --- | --- | --- |
| Heavy attack | Everything builds up to one great release | Ronin |
| Normal attack and E as one combo | What a skill does depends on the clicks before it | Reaper, paid with his own HP |
| Normal attack | A rhythm or a chain that changes with timing and is never just held down | Free |
| Space skill | The defense is the attack: the class waits, answers and punishes | Free |
| Dash | Movement deals the damage: lines, crossings and angles matter | Free |
| E skill | One tool used in many ways, thrown, called back or set up | Free |
| Position | Places, marks or distance decide the damage | Assassin: one enemy, cut from every side and from behind |
| Own HP | Risk is the fuel: the class spends or endangers its health | Partly: the Reaper pays with it |

**The focus test.** All four must be true:

1. The class can be explained in one sentence: "You do X so that you can do Y."
2. Without the focus the class is clearly weak. The Ronin's draw without moon deals only ×0.6.
3. Every passive, skill and the ultimate feeds the focus, protects it or pays it off.
4. The focus asks for a decision, not only for a button at the right time. The Ronin chooses between a small draw now and a full one later.

If the focus is something all classes share, such as the dash or Heal, the shared rules stay (keys, charges, cooldown). The class may only add what happens because of it.

## 3. The loop

Write the loop down before any numbers. It has four parts:

| Part | Question | Ronin |
| --- | --- | --- |
| **Earn** | What good play fills the resource? | 3rd and 4th cut +1 each, perfect dodge +2, parry +2, perfect parry +4 |
| **Hold** | What makes keeping it tense? | Red takes 2, gold empties it. It never fades with time |
| **Spend** | What is the payoff? | Moon Draw, up to ×4.5 and 340 px |
| **Return** | What starts it again? | Moonless Night leaves the moon full |

Rules for the resource:

- Small and countable, never a long bar. The Ronin has 6 points in three clear phases.
- It is shown **on or beside the character**, and not only there: a full resource must also be noticed while the player watches an enemy. Plan a sign on the weapon or on the hits, one on the ground and one in the sound.
- It must fill against every enemy. Commons never use red or gold attacks, so normal hits have to give some.
- It is saved with the run, and empties on death.
- **It must not be the moon again.** Points that fill up and are spent at once belong to the Ronin. Other shapes (proposed): a balance between two sides, heat that is best near the limit, a trail of places, a stance, a rhythm.

## 4. Strengths and weaknesses

- **Two or three real strengths, and at least one real weakness** that skill can cover but never remove. The Ronin has reach, speed and a strong parry; it pays with low HP and defense and has to stay close.
- **One rule it bends.** Each special class does one thing no other class can. The Ronin's heavy attack has no cooldown. Bend one rule, not three.
- **Two levels of one action,** easy to do and hard to master, such as parry and perfect parry. The better one has its own text, sound and reward.
- **More passives (`extras`):** two or three beside the main one, each with its own label. Each gives information, safety or a new way to start a fight, never plain damage. The Ronin's Zanshin, Unseen and Falling Petal are taken: do not copy them under other names.

**Damage targets.** Ask the user; these are the Ronin's, against one enemy and compared with a normal class:

| | Played badly | Decently | Mastered |
| --- | --- | --- | --- |
| Agreed goal | about 90% | 100 to 110% | 120 to 130% |
| Measured | 86% | 109% | 129% |

- Measure with `node tools/balance.mjs levels`. The bots must know the new loop, or the numbers mean nothing.
- Check groups of five too. Large areas need less damage on everyone but the main target (the Ronin: 45%).
- A mistake must cost something at once, but one mistake must not lose the fight.

## 5. The path

One path, with the levels and costs of every class.

| Level | Step | What it should do for the focus |
| --- | --- | --- |
| 1 | Base class | The whole loop already works. Nobody waits until level 20 for the class to begin |
| 20 | First upgrade | A passive that rewards playing the loop cleanly, plus the extra passives if they do not come at level 50 |
| 30, 40 | Minor upgrades | One for the passive, one for the focus |
| 50 | Second upgrade | An E skill that opens new ways into the loop. Success may reward it, but a limit must stop endless repeats |
| 60, 70 | Minor upgrades | Both for the E skill |
| 75 | Final class | An ultimate that is the focus at its largest, and starts the loop again |

## 6. Look

- **A theme of its own** that ties together the resource, colors, effects, names and ultimate. The Ronin's is the moon in ink black, silver and pale violet. List three words for the mood before drawing.
- **Its own body language.** Feet, hands, cloth and weapon move together, with their own idle, walk, attack, charge and rest. The outline must be recognizable as a black shape.
- **Colors:** never red or gold as the main color, because those are warnings, and no body color another class has.
- **Four looks,** each clearly richer than the last. Size, reach and hit area never change.
- Class Select shows the full look from the start. Check that the weapon stays on the screen and clear of the list and the panel (`MENU_FIGURE.long` in `data/menuScreens.js`).
- **A stack bar of its own** on top of the HP bar (`stackBar` in the class entry, shapes in `ui/stacks/`, numbers in `data/stackBars.js`). Its outline must differ from the others: the Ronin's is round, the Reaper's curved, the Assassin's straight. Show empty, filling, full, lost and spent.

## 7. Animation

The user expects these far above the regular classes. Research first and list the sources.

- **Write the class's motion rule in one line.** The Ronin's is "stillness, one cut, stillness", the Reaper's "loose, loose, vicious". Another class could be "never stops moving" or "slow, slow, sudden" (proposed). Every action follows it.
- **Every action has its own motion.** No attack is another one turned around, and a chain changes from step to step.
- **Each action has a before, a hit and an after.** The hit is the shortest part. The input answers on the next update, and the beauty goes into the after.
- **The payoff grows with the resource:** freeze, shake, zoom and size rise with what was spent.
- **Effects never cover** warnings, enemies' faces or HP bars.
- **E skill scene (if the user wants one):** at most half an ultimate, one camera move, a much shorter version when used again soon.
- **Ultimate scene:** agree on one sentence that the picture tells without words. Moonless Night: the Ronin takes the moon out of the sky, and gives it back. Moonless Night and Agony Divine are the only ones allowed to last 8s, so ask the user before planning anything longer than twice the 2D version. A scene that can return every 20s also needs a short version.
- **Not to be reused:** ink pages, a dark world with cuts that open late, petals and moonlight belong to the Ronin. The eye in a black void, the world as an eye, blood and bandages belong to the Reaper.

## 8. Sound

- **One material and one idea.** The Ronin's is thin steel and silence, the Reaper's rusty iron, wet cloth and a voice. Pick a material no class has yet.
- Record or find real sounds for the weapon, free to use and listed in `CREDITS.md`, and layer them with synthesized bass and texture (GDD §12.1).
- **The resource can be heard:** each step up has its own note, full is unmistakable, and losing it has a sound.
- Good and perfect actions sound different with closed eyes.
- The ultimate scene gets one score of its own.
- No drum-like sounds except the heartbeat.

## 9. The secret and the guide

- **Class Select shows the class openly** (`group: 'advanced'`, `focus.strengths`). Everything else outside a run says nothing special: menu lessons, glossary, tips and the first-run guide use plain, true wording: no lock, no "???", no "hard class". Set `ownGuide: true` and add the class's words to `tests/hidden.test.mjs`.
- **The guide is an object from the class's world,** there from the start of a run: the Ronin's is a page that drifts out of the sheath and becomes the Moon Scroll. It cannot be missed or lost.
- **All chapters of a class step open together** (`rank`), never through something the player must do first. Each has a moving drawing, one or two sentences, a practice goal and a training yard. The last chapter asks for the whole loop in one fight.
- It never pauses a fight, and progress belongs to the save.
- **Combo page (only for classes with button sequences):** give the book a `combos` entry like `data/reaper/comboList.js`. It is visible from the start, its totals come from the real combo code, and `scroll/ComboScript.js` turns each row's buttons into its video. A class with other buttons brings its own `comboKit` in `book.js` (`data/dagger/book.js`).
- **Finished combos are named on screen:** extend `effects/reaper/ComboSign.js` with the class's own colors and stroke, as `effects/katana/MoonComboSign.js` does, and give it a sound.
- **The guide and the Skills page share the work:** the guide teaches how to play, the Skills page says what everything does with every number (`data/skillPages/<class>.js`, example `dagger.js`). The class's meter is the first part under Passives. What a `secret: true` page reveals also goes on the Skills page as a `secret` with its `chapter`, so it stays hidden until it is found.
- **Pages that are found:** a page with `secret: true` stands last in its chapter and appears when the chapter's goal is done. Then the book glows again and opens there. Use it for the class's real secret and let the goal text only hint at it (`data/dagger/scrollChapters.js`).
- **How to add one:** write a `book.js` in the class's data folder and list it in `data/scrollBooks.js`. The code in `scroll/` and the training yard read everything from it. `data/reaper/book.js` is an example, and `tests/reaperNotes.test.mjs` shows what to test.

## 10. What to ask the user

Ask only these. Propose the rest and mark it as proposed.

1. **Fantasy:** who is this, and what should it feel like when played perfectly?
2. **Focus:** which action is it built around (§2)?
3. **Weapon and range.**
4. **Resource:** any idea for what good play fills and mistakes take away?
5. **Strength and weakness:** what should it do better than anything, and what should hurt?
6. **Skill:** the same damage targets as the Ronin, or others?
7. **Theme:** mood, colors, sounds, and any character or game that inspires it.
8. **Ultimate:** what happens, in one sentence?
9. **Secret:** what should players find out by themselves?

## 11. Is it different enough?

Fill this in for the new class and show it to the user with the spec. At least six of the eight must differ from every special class before it, and the first two always must.

| | Ronin | Reaper | Assassin | New class |
| --- | --- | --- | --- | --- |
| Focus | Heavy attack | Combos of clicks and E | Changing places around one enemy | |
| Resource and its shape | Moon, 6 points filled and spent | His own HP, spent and drunk back | Current, a bar bent into three chain links | |
| How it defends | Cuts through the attacker | Hooks the attacker and swings them around | Catches the attack, then strikes from behind; a double takes the hits | |
| Motion rule | Stillness, one cut, stillness | Loose, loose, vicious | Smoke, then a spark | |
| Theme and colors | Moon, ink, silver, pale violet | Blood, bandages, ash gray, bone | Living shadow, deep blue, a few white bolts | |
| Material of its sound | Thin steel and silence | Rusty iron, wet cloth and a voice | Heavy iron chain and close, dry thunder | |
| More passives | Reads attacks, unseen, slips while charging | Follows wounds, frightens enemies, survives a deadly hit | A decoy, a chain that takes the next enemy, a lightning run outside fights, white attacks that miss | |
| Ultimate's story | Takes the moon, gives it back | Hurts himself until the world is his eye | Chains everyone to the spot, then every shadow strikes at once | |

**The last test:** a player who has mastered the Ronin, the Reaper and the Assassin should have to learn this class from the beginning.

## 12. Order of work

One part at a time, with the user's approval in between, unless they ask for all of it at once.

1. **Spec** in `docs/specs/<name>.md`: focus, loop, comparison (§11), path, first numbers, look, motion rule, sounds, guide chapters. No code.
2. **A rough model of the damage** at the three skill levels, before anything is drawn.
3. **The base class:** loop, resource, look and sounds, judged in the move lab beside a regular class and the Ronin.
4. **First upgrade:** passive, and the extra passives unless they come with the second.
5. **E skill,** with its scene if wanted.
6. **Final class:** the 2D ultimate, then the 3D scene.
7. **The guide,** with its yard and goals.
8. **Balance at three skill levels, then a bug hunt.**

**Before a part is shown:** everything in `docs/CLASS_BLUEPRINT.md` §11, and also:

- The focus test (§2) still passes.
- The full resource is noticed without looking at the character.
- Nothing outside a run gives the class away.
- The reply says what could not be judged, such as how it sounds and feels.

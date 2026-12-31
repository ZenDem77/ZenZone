# The Skills page

The Skills page of the character screen (C) explains everything a class can do. It was a page with one line per ability that players checked once or twice. The clickable mockup it came from is `docs/specs/skills-page-looks.html`.

## Rules

- **What, not how:** the page says what each attack, skill and passive does, every number included. The Moon Scroll, Bandage Notes and The Loose Link teach how to play, and nothing is written in both.
- **Only what is unlocked:** locked moves are never named here. The Class page shows them.
- **It updates itself:** pages are built from the player's real settings, so an upgrade changes them at once. New or improved parts get a dot until they are opened. A number changed by a small upgrade is green, with the name of the upgrade below.
- **Numbers come from the game data,** never typed into a text.
- **Standard and simple:** with simple words on, the page shows the short text and the numbers, without the notes.
- **Secrets of a guide stay secret:** the page says that the guide still keeps something, until that chapter is done.
- **No scrolling, fingers only,** the same on a computer and a phone.

## Layout

- The character steps aside, as on the Moon Scroll, so the page fills the screen beside the list.
- One row of tiles: Attack, Heavy, Dash, Guard, Skill, Ultimate, Heal and Passives. All passives share one tile, with the class's own meter first.
- Below: the parts of the chosen tile on the left (at most six), the text and its notes in the middle, the numbers on the right. A tile with one part has no list.

## Violet words

- A violet word is the name of another move on the page, in the same violet as the links in the lessons.
- A click or tap opens that move. A Back button then leads to where the player was, step by step.
- Nothing depends on hovering, because a phone has none. Every link has 64 px of room for a finger.
- A word whose move is still locked is plain text.

## Where it is used

The character screen, the practice lessons and the Save Book show the same page. In the Save Book it covers the figure and the buttons at the bottom; they are back on every other page, and Enter still enters the world.

## Parts of the work

1. **Built 2026-12-31:** the page, violet words, dots, secrets, Save Book, and full texts for the Swordsman and the Assassin. The other classes show corrected cards in the new layout.
2. **Built 2026-12-31:** full texts for the Archer, the Summoner and the Mage, all paths.
3. **Built 2026-12-31:** full texts for the Ronin, with the moon.
4. **Built 2026-12-31:** full texts for the Reaper, with the blood. The old short cards are gone.

## Corrected on the way

- The Heavy card of the Ronin, the Reaper and the Assassin showed only the weakest level, their Attack card only the first hit.
- Ultimates did not say that they need charging.
- The Swordsman's Parry did not name its stun and the dash it gives back.
- Bloodthirst did not say that it heals once per heavy attack.
- The Loose Link said that every cut leaves a shadow; the first does not.
- The GDD gave the Archer's attack speed as 0.7s in one place; it is 0.75s.

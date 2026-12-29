# Class Select, Saves and Save Book: One Design for PC and Phone

Written on December 29, 2026. Built in full on December 30, 2026, after a round of research that changed parts of this design (§10). Not judged by the user yet.

## 1. Why

On a phone, Class Select, Saves and the Save Book are enlarged versions of the computer pages. They cut cards off and have to be scrolled. The user dislikes scrolling to see a whole page and wants what the character screen already has: one design that works on both devices.

**Goals**

- The same layout on a computer and a phone.
- Everything on a page is visible without scrolling. What does not fit gets tabs or ‹ › arrows.
- Loading a save is faster: the Save Book becomes optional.

**Not part of this**

- The Journal (B). It came next, as its own piece of work: docs/specs/journal-and-ui.md.
- What a class does, what a save stores, and the texts about classes.
- The lessons and the glossary. They followed with the Journal.

**It has failed if** any of the three screens scrolls, if text on a phone is smaller than 20 px, or if a stray tap can start, replace or delete a game.

## 2. Decisions

| Decided by the user | |
| --- | --- |
| Class Select | Character screen style: list, hero, panel |
| Saves | Six cards with the buttons below |
| Save Book | Stays, but as an extra; character screen style instead of the book look |

| Proposed with the mockups, not objected to | |
| --- | --- |
| Back | The red X at the top right replaces the Back button on all three screens |
| Choosing | A tap only selects; a button confirms |
| Watch the ending | The button goes; the Memories page already replays the ending |

## 3. Approaches

1. **Reuse the character screen's parts (chosen).** The page list, the large hero, the panel and the red X already work on both devices without scrolling. The new screens use them, and the four Journal pages in the Save Book get a version for the panel. It keeps one look and makes the Journal easier later. The trade-off: those four pages exist in two layouts until the Journal follows.
2. **Rebuild the Journal at the same time.** No page would exist twice, but the work is much larger and changes a screen the user did not ask about.
3. **Only shrink the current pages until they fit.** The least work, but texts on a phone would be too small to read.

## 4. Shared rules

- Positions start from the screen's safe edges, so nothing sits under the camera notch and a 1280 px wide phone gets the same picture as a computer.
- Buttons are at least 64 px high, texts at least 20 px, on both devices.
- Everything works with taps only. On a computer the arrow keys and WASD also move the selection, Enter presses the main button and Esc does what the red X does.
- The hero is drawn as on the character screen. It gets smaller when there is less room and never covers the list or the panel.
- Every text has a standard and a simple version, and touch words where it names a key.
- Existing sounds are reused: a tick for selecting, the confirm sound for the main button, the back sound for the red X.

## 5. Class Select

```
Who crosses over?                                    [X]
[Beginner|Advanced]                  +-----------------+
[ Swordsman ]                        | About | Upgrades|
[ Archer    ]           hero         | name, role ...  |
[ Summoner  ]                        |                 |
[ Mage      ]                        |                 |
                                     +-----------------+
                                     [  Choose Archer  ]
```

- **List:** the classes of the chosen group, with their icon. It opens on Beginner with the first class selected. Switching the group selects its first class. There is room for five classes per group.
- **About:** name, role, weapon and range, the Space skill and what it does, the description, and five starting stats as bars. Attack and movement speed stay words.
- **Upgrades:** each path with its focus, its looks and names, both final classes where a path forks, and the levels at which upgrades come. A tap on a look puts it on the large hero, and a second tap takes it off. Classes with one path show their strengths below it. The chosen tab stays when another class is selected.
- **Choose:** goes where a click on a card goes today: to the name page when a slot was already picked, otherwise to picking a slot.
- **Red X:** back to Saves when the player came from an empty slot, otherwise to the menu.

## 6. Saves

```
Your journeys                    [Deleted saves (1)] [X]
[ save 1 ]        [ save 2 ]        [ save 3 ]
[ save 4 ]        [ empty  ]        [ empty  ]
          [Open Save Book]  [Enter the world]
```

- **Cards:** all six at once, three in a row, with everything they show today: name, look, class, level, world, place, playtime, seals, the snowflake, keepsakes, Snow, when it was last played and the slot number.
- **Selecting:** a tap selects a card. The save played last is selected when the screen opens.
- **Buttons for a save:** Enter the world starts it at once. Open Save Book opens the extra page.
- **Button for an empty slot:** Begin a new journey, which goes to Class Select.
- **Deleted saves:** shown only when there are any, as today. Its window stays as it is.

**Picking a slot for a new game** uses the same screen with its own title:

- The first empty slot is selected. Its button says Begin a new journey and goes to the name page.
- A filled slot has a Replace this save button, which opens today's warning. The button there still has to be held for 1.5 s.
- With no empty slot, the first card is selected.
- Open Save Book and Deleted saves do not show, and the red X goes back to Class Select.

## 7. Save Book

```
Stormfront                                           [X]
Berserker · Lv 62 / 100 · Apex       +-----------------+
[ Journey   ]                        |                 |
[ Stats     ]           hero         |  chosen page    |
[ Skills    ]                        |                 |
[ Titles    ]                        |                 |
[ Companion ]                        |      ‹ 1/2 ›    |
[ Memories  ]                        +-----------------+
[ Inventory ]  [Rename][Copy] [Del]  [ Enter the world ]
```

- **Opens on** Journey. The red X returns to Saves with the same save selected.
- **List:** all seven pages fit. A page still appears only once it can be used.
- **Below the hero:** Rename, Copy and Delete, with Delete apart from the others and in red. Enter the world is at the bottom right, like every main button. Copy says where the copy went, and a tap on it with no free slot says why it is off. Delete asks and has to be held for 1.5 s. After deleting, Saves opens.
- **Read-only:** nothing on the pages can be changed, as today.

| Page | In the panel |
| --- | --- |
| Journey | Class path, level progress, place, world, playtime, last played, seals and deeds |
| Stats, Skills | The same pages as on the character screen |
| Titles | Everyday and Renowned as tabs, five titles at a time with arrows (10 Everyday, 12 Renowned), and the count of worn and earned titles |
| Companion | Snow, her bond and what it gives, and the keepsakes. A tap on a keepsake explains it in the panel |
| Memories | All seven in one list. A tap on a seen one plays it, and the packing list opens in the panel. Unseen ones stay blank |
| Inventory | One grid with room for all 23 items (28 places). A tap on an item shows its details below the grid |

Arrows show only when there is more than one page.

## 8. Left to the builder

- Exact sizes and spacing. The mockups are the guide; the sizes in §4 are the limit.
- Short transitions, in the style of the character screen.
- Where the code is split. One class per file, and all numbers in `data/`.
- Removing what nothing uses anymore. The scrolling card shelf and the book stayed until the lessons and the Journal were rebuilt.

## 9. Building and testing

Three parts. The user asked for all of them in one go, without stopping in between:

1. Class Select
2. Saves, with picking a slot for a new game
3. Save Book

Each part includes:

- **Tests:** selecting never starts a game; the main button, red X and keys lead to the right place; everything can be reached by touch; nothing scrolls. Existing tests that expect one click to choose are changed to the new steps.
- **Both ways into a new game:** from New Game and from an empty slot, including replacing a full slot.
- **Hard cases on screen:** the longest save name, a class with a forked path, the Reaper's long weapon, six full slots, and a save with everything unlocked.
- **Sizes:** the phone report lists no text or button that is too small and no text that names a key, at 1280 × 720 and 1560 × 720.
- **Journal:** its pages look and work as before, checked after part 3.
- **GDD:** §3, §12, §13 and §16 match the game, and so do the parts of `docs/CLASS_BLUEPRINT.md` and `docs/SPECIAL_CLASS_BLUEPRINT.md` that describe the Class Select card.

## 10. What the research changed

The layouts held up. These details did not and were changed while building.

| Before | Now | Why |
| --- | --- | --- |
| The main button sat in a different place on each screen | Always at the bottom right | The right thumb rests there, and the same action in the same place needs no search |
| Stats as six numbers | Five bars measured against the best class | A new player cannot tell whether 24 HP is a lot |
| Looks of the upgrades as small pictures only | A tap shows one on the large hero | The hero is what people choose by |
| Selected by color only | Slides out, or gets a frame and a tick | Readable without telling colors apart |
| Rename, Copy and Delete side by side | Delete apart and red | Fewer slips on a small screen |
| Copy simply off when all slots are full | A tap says why | A dead button looks broken |
| A still hero | Grows in over 0.2 s and swings once with its own sound | Shows how the class fights; short enough not to slow anyone down |

Sources: Epic's guide for touch screens in Fortnite (dev.epicgames.com/documentation/fortnite/designing-for-mobile-in-fortnite), Game Accessibility Guidelines (gameaccessibilityguidelines.com/full-list), and Game Developer on save games and on polishing a level select screen (gamedeveloper.com).

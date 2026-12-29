# Journal, Lessons and All Other Screens: The Same Rules Everywhere

Asked for and built on December 30, 2026, after Class Select, Saves and the Save Book (docs/specs/menu-screens.md). Not judged by the user yet.

## 1. What was asked

- Check every existing screen against the results of the UI research and fix what does not follow them.
- A new Journal (B) that is the same on a computer and a phone, without scrolling.

## 2. The rules, and what broke them

| Rule | What broke it | Now |
| --- | --- | --- |
| Nothing scrolls | Journal, lessons and glossary on phones | Tabs, arrows and pages |
| A tap chooses, a button does it | Blessings were taken with the first tap; titles, keepsakes and memories too | Choose first, then the main button |
| The main button is purple, at the right, and alone | Moonglass list and result, the window for a save open in another tab, lesson controls with two equal buttons | One purple button at the right |
| One control for one action | Done, Close, × and "End" all left a page | The red X closes, and the button to the menu says Main Menu |
| Danger looks like danger | The button that deletes a save was brown | Red, apart, still held for 1.5 s |
| A dead button says why | Titles with three worn, keepsakes before she trusts you, replaying during a fight | The reason is the label |
| The chosen thing shows by shape | Blessings had no chosen state | Frame, tick and a small lift |
| Texts can be read | 11 to 15 px on a computer: key labels, HP, quest card, minimap hint, conversations, settings notes | 13 to 18 px |

## 3. Journal

```
Journal                                              [X]
The Long Way Home                    +-----------------+
[ Inventory ]                        | Quests  L | S | T|
[ Quests    ]                        |                 |
[ Titles    ]     what is chosen     |  list or grid   |
[ Companion ]     drawn large        |                 |
[ Memories  ]     with its name      |  details        |
                                     +-----------------+
              [Give up]              [   Track it      ]
```

What each page shows is in GDD §12. The character screen and the Journal share one frame (ui/character/TabScreen.js), and the Save Book, the lessons and the glossary use the same list, panel and places.

## 4. Lessons and glossary

- The three groups and the glossary are the list on the left. The class stands in the middle with arrows beside its name.
- The glossary shows 16 words at a time beside the text of the chosen one. A violet word in the text opens its own entry.
- During a lesson there are three buttons: Replay, Back, and one main button that says Ready, Next or Skip step.

## 5. Left as it was

- Enemy level labels in the world, because bigger ones would cover enemies in a crowd.
- The pause menu and the end screen already followed the rules, apart from one label.
- Cutscenes and story scenes.

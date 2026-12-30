export const CHARACTER_TEXT = {
  level: { standard: 'Lv {level} / {cap} · {difficulty}', simple: 'Lv {level} / {cap} · {difficulty}' },
  stats: {
    base: { standard: 'Base', simple: 'Start value' },
    growth: { standard: 'From levels', simple: 'From levels' },
    none: { standard: 'No bonuses from titles or your class yet.', simple: 'No extra bonuses yet.' },
  },
  skills: {
    cooldown: { standard: 'Cooldown: {time}', simple: 'Wait: {time}' },
  },
  levels: {
    empty: { standard: 'No materials yet. Defeat enemies and walk over their drops.', simple: 'No materials yet. Beat enemies to get some.' },
    max: { standard: 'You are at the level cap.', simple: 'This is the highest level here.' },
    maxFading: { standard: 'In {apexName}, extra materials are worth only {oldWorth%}.', simple: 'Extra materials are worth little in {apexName}.' },
    need: { standard: '{need} more exp in materials for the next level.', simple: 'You need {need} more exp.' },
    refund: { standard: 'Spends {spent} exp, returns {refund}', simple: 'Uses {spent} exp, gives back {refund}' },
    spends: { standard: 'Spends {spent} exp', simple: 'Uses {spent} exp' },
    progress: { standard: 'Spends {spent} exp, {progress} / {cost} after', simple: 'Uses {spent} exp' },
    safe: { standard: 'A fall costs you nothing here.', simple: 'Falling costs nothing here.' },
    risk: { standard: 'A fall takes you back to level {level}.', simple: 'If you fall, you go back to level {level}.' },
    floor: { standard: 'You are at checkpoint level {level}: a fall costs you nothing now.', simple: 'Level {level} is safe. Falling costs nothing now.' },
    next: { standard: 'Next checkpoint: level {level}.', simple: 'Next safe level: {level}.' },
    last: { standard: 'No checkpoints left.', simple: 'No more safe levels.' },
    material: { standard: 'Click to add one, right-click to remove one', simple: 'Click: add. Right-click: remove.', touch: { standard: 'Tap to add one more', simple: 'Tap to add one' } },
    back: { standard: 'Take back', simple: 'Take back' },
  },
  classes: {
    pick: { standard: 'Click a circle to see what it gives, and how you would look.', simple: 'Click a circle to see what it gives.' },
    kinds: {
      heavy: { standard: 'Heavy attack', simple: 'Heavy attack' },
      skill: { standard: 'Skill ({skillKey})', simple: 'Skill ({skillKey})', touch: { standard: 'Skill', simple: 'Skill' } },
      ultimate: { standard: 'Ultimate ({ultimateKey})', simple: 'Ultimate ({ultimateKey})', touch: { standard: 'Ultimate', simple: 'Ultimate' } },
    },
  },
};

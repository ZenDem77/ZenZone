const SORROW = { tilt: -0.85, lift: 1.15 };

export const ZEN_EXPRESSIONS = {
  zenCalm: { eyes: 'half', mouth: 'flat' },
  zenNarrow: { eyes: 'glare', mouth: 'flat' },
  zenColored: { eyes: 'glare', mouth: 'flat', tinted: true },
  zenLowered: { eyes: 'lowered', mouth: 'flat' },
  zenBlink: { eyes: 'closed', mouth: 'flat' },
  zenShut: { eyes: 'squeeze', mouth: 'flat' },
  zenTired: { eyes: 'lowered', mouth: 'flat', brow: { tilt: -0.4, lift: 1.2 } },
  zenGrief: { eyes: 'half', mouth: 'flat', brow: SORROW },
  zenGriefColored: { eyes: 'glare', mouth: 'flat', brow: SORROW, tinted: true },
  zenGriefLowered: { eyes: 'lowered', mouth: 'flat', brow: SORROW },
  zenFrozen: { eyes: 'dot', mouth: 'flat', brow: { tilt: -0.15, lift: 1.5 } },
  zenSlip: { eyes: 'lowered', mouth: 'flat', brow: { tilt: -0.2, lift: 1.1, uneven: 0.7 } },
  zenPeace: { eyes: 'half', mouth: 'faint', blinks: true },
  zenLaugh: { eyes: 'happy', mouth: 'faint' },
};

export const SMILING_FACES = ['zenPeace', 'zenLaugh'];

export const ZEN_FACES = {
  empty: { idle: 'zenCalm', windup: { normal: 'zenNarrow', blue: 'zenNarrow', red: 'zenColored', gold: 'zenColored' }, recovery: 'zenLowered' },
  grief: { idle: 'zenGrief', windup: { normal: 'zenNarrow', blue: 'zenNarrow', red: 'zenGriefColored', gold: 'zenGriefColored' }, recovery: 'zenGriefLowered' },
  peace: { idle: 'zenPeace', windup: { normal: 'zenNarrow', blue: 'zenNarrow', red: 'zenColored', gold: 'zenColored' }, recovery: 'zenPeace' },
  staggered: 'zenShut',
  hurt: 'zenBlink',
  tired: 'zenTired',
  mourning: 'zenBlink',
  calling: 'zenBlink',
  spent: 'zenGriefLowered',
  asking: 'zenGrief',
};

export const ZEN_LOOK = { tiredBelow: 0.25, blinkTime: 0.12, turnRate: 2.2, callTime: 0.5 };

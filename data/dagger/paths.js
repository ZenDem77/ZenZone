import { SlipScene } from '../../cinematics/dagger/SlipScene.js';
import { DaggerSolid } from '../../cinematics/dagger/solid/DaggerSolid.js';
import { SlipPlay } from '../../cinematics/dagger/solid/SlipPlay.js';
import { ShackleCast } from '../../cinematics/casts/ShackleCast.js';
import { SecondShadow } from '../../entities/passives/SecondShadow.js';
import { Shackle } from '../../entities/skills/Shackle.js';
import { DAGGER_CHAIN_EXTRAS, DAGGER_WIRE_EXTRAS } from './extras.js';
import { DAGGER_FINAL } from './final.js';
import { DAGGER_GLYPHS } from './glyphs.js';
import { SLIP_SCRIPT } from './solid.js';

export const DAGGER_PATHS = [
  {
    id: 'shadowbound',
    name: 'Shadowbound',
    glyph: DAGGER_GLYPHS.double,
    finals: [DAGGER_FINAL],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Twins', text: { standard: 'Second Shadow: {clonesFrom} → {clones} doubles', simple: 'Two doubles fight for you' }, changes: { clones: 2 } },
      { level: 40, after: 1, target: 'heavy', name: 'Heavier Sky', text: { standard: 'Black Bolt {maxMultiplierFrom%} → {maxMultiplier%}', simple: 'Your biggest heavy attack hits harder' }, changes: { maxMultiplier: 4 } },
      { level: 60, after: 2, target: 'skill', name: 'No Slack', text: { standard: 'Shackle holds {lastsFrom}s → {lasts}s', simple: 'The chain holds longer' }, changes: { lasts: 8 } },
      { level: 70, after: 2, target: 'skill', name: 'Clean Break', text: { standard: 'Snap in the last second {lateFrom%} → {late%}', simple: 'Breaking the chain in its last second hits harder' }, changes: { late: 3.6 } },
    ],
    passive: {
      type: SecondShadow,
      name: 'Second Shadow',
      label: 'Decoy',
      text: {
        standard: 'A dodge or parry leaves a double for {lasts}s, at most every {rest}s. Enemies attack it, it repeats your Black Bolt more weakly, and it stuns those near it when it vanishes.',
        simple: 'Dodge or block, and a double appears. Enemies attack it, it copies your Black Bolt, and it stuns them when it goes.',
      },
      rest: 10,
      lasts: 4,
      every: 0.5,
      share: 0.2,
      clones: 1,
      reach: 420,
      strikeReach: 90,
      speed: 330,
      side: 100,
      vanish: { radius: 140, stun: 1, rest: 10 },
      echo: { share: 0.25, others: 0.4, after: 0.2, travel: 0.12, safe: 0.25, reach: 360, width: 56, sound: 'boltEcho', stand: { back: 46, past: 64, turns: [100, 128] }, eye: { freeze: 0.2, sound: 'echoEye', room: 330, zoom: { peak: 2.4, inTime: 0.17, hold: 0.04, outTime: 0.16 } } },
    },
    extras: DAGGER_WIRE_EXTRAS,
    next: {
      id: 'stormbound',
      name: 'Stormbound',
      glyph: DAGGER_GLYPHS.shackle,
      skill: {
        type: Shackle,
        name: 'Shackle',
        kind: 'Offense',
        glyph: DAGGER_GLYPHS.shackle,
        text: {
          standard: 'Chains one enemy for {lasts}s: you reach it from farther away, shadows strike twice, and your links fill faster. Press E again to break the chain with a strike from behind.',
          simple: 'Chain one enemy. Press E again to hit it from behind.',
          touch: {
            standard: 'Chains one enemy for {lasts}s: you reach it from farther away, shadows strike twice, and your links fill faster. Tap the skill again to break the chain with a strike from behind.',
            simple: 'Chain one enemy. Tap the skill again to hit it from behind.',
          },
        },
        color: '#8fd2ff',
        cast: { type: ShackleCast, seed: 7411, colors: { dark: '#060918', deep: '#1f4aa8', mid: '#8fd2ff', core: '#eef8ff' }, reach: 118, chains: 2, links: 13, size: 6, smoke: 9 },
        cooldown: 14,
        reach: 340,
        multiplier: 0.8,
        slipped: 2,
        lasts: 6,
        clickReach: 420,
        snap: 1.3,
        late: 2.6,
        lateFor: 1,
        slipStun: 1,
        safe: 0.4,
        travel: 0.1,
        found: 60,
        slipScene: { type: SlipScene, radius: 420, solid: { picture: DaggerSolid, play: SlipPlay, script: SLIP_SCRIPT, trial: SlipPlay.trial } },
      },
      extras: DAGGER_CHAIN_EXTRAS,
    },
  },
];

import { FlickerRehearsal } from '../../cinematics/flicker/FlickerRehearsal.js';
import { FlickerScene } from '../../cinematics/flicker/FlickerScene.js';
import { Unbroken } from '../../entities/passives/Unbroken.js';
import { Flicker } from '../../entities/skills/Flicker.js';
import { KATANA_FINAL } from './final.js';
import { FLICKER_STAGE } from './flickerStage.js';
import { FLICKER_SCENE } from './flicker.js';
import { KATANA_GLYPHS } from './glyphs.js';
import { KATANA_SENSES } from './senses.js';

export const KATANA_PATHS = [
  {
    id: 'duelist',
    finals: [KATANA_FINAL],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Calm Breath', text: { standard: 'Unbroken +{shareFromPct}% → +{sharePct}% each', simple: 'Unbroken gives more damage' }, changes: { share: 0.04 } },
      { level: 40, after: 1, target: 'heavy', name: 'Bright Moon', text: { standard: 'Full Moon Draw x{maxMultiplierFrom} → x{maxMultiplier}', simple: 'Your biggest slash hits harder' }, changes: { maxMultiplier: 5 } },
      { level: 60, after: 2, target: 'skill', name: 'Long Shadow', text: { standard: 'Flicker range {distanceFrom} → {distance} px', simple: 'Flicker goes farther' }, changes: { distance: 330 } },
      { level: 70, after: 2, target: 'skill', name: 'Clean Cut', text: { standard: 'Flicker damage x{multiplierFrom} → x{multiplier}', simple: 'Flicker hits harder' }, changes: { multiplier: 1.4 } },
    ],
    name: 'Duelist',
    focus: {
      role: { standard: 'Katana', simple: 'Katana' },
      text: { standard: 'One path, with no other to switch to.', simple: 'There is only one path. You cannot switch.' },
    },
    glyph: KATANA_GLYPHS.duelist,
    passive: {
      type: Unbroken,
      name: 'Unbroken',
      text: {
        standard: 'Each perfect dodge or parry adds {sharePct}% damage, up to {most} times. A red hit takes {lostRed} away, a gold hit {lostGold}.',
        simple: 'Dodge or parry in time to hit harder. Red and gold hits take some of it away.',
      },
      share: 0.03,
      most: 5,
      lasts: 15,
      lostRed: 1,
      lostGold: 3,
      pitchStep: [0, 2, 5, 7, 12],
    },
    senses: KATANA_SENSES,
    next: {
      id: 'blademaster',
      name: 'Blademaster',
      glyph: KATANA_GLYPHS.blademaster,
      skill: {
        type: Flicker,
        name: 'Flicker',
        kind: 'Mobility, offense',
        text: {
          standard: 'Blink up to {distance}px toward your target and cut everyone in between for x{multiplier}. Slipping through a red or gold hit deals {slip} times that.',
          simple: 'Jump to your target and cut everyone in between. Jump through red or gold to hit harder.',
        },
        cooldown: 14,
        slip: 2,
        breakCut: 0.1,
        slipText: { aside: 104, lift: 62 },
        chain: { uses: 2, window: 3, added: 1 },
        cuts: { count: 5, multiplier: 0.1, targets: 4 },
        distance: 260,
        least: 110,
        past: 6,
        width: 120,
        multiplier: 1.1,
        others: 0.45,
        invincibility: 0.25,
        color: '#d9d0ff',
        ring: { startRadius: 12, endRadius: 58, duration: 0.3, lineWidth: 3 },
        shake: { magnitude: 6, duration: 0.16, decay: true },
        cast: {
          seed: 1819,
          colors: { dark: '#0d0a1c', deep: '#3b2c86', mid: '#b9abf2', core: '#ffffff' },
        },
        scene: { type: FlickerScene, rehearsal: FlickerRehearsal, again: FLICKER_SCENE.again, stage: FLICKER_STAGE },
      },
    },
  },
];

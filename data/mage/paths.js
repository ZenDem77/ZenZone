import { landing } from './combat.js';
import { MAGE_FINALS } from './finals.js';
import { PATH_GLYPHS } from './glyphs.js';
import { Shatter } from '../../entities/passives/Shatter.js';
import { WildfireHeart } from '../../entities/passives/WildfireHeart.js';
import { Undertow } from '../../entities/skills/Undertow.js';
import { Wildfire } from '../../entities/skills/Wildfire.js';
import { UndertowCast } from '../../cinematics/casts/UndertowCast.js';
import { WildfireCast } from '../../cinematics/casts/WildfireCast.js';

const FIRE = { deep: '#c2441a', mid: '#ff8f3d', core: '#fff0cf', smoke: '#3a2420' };
const WATER = { deep: '#17727c', mid: '#5fd6cf', core: '#f2fffd', dark: '#0a3542' };

export const MAGE_PATHS = [
  {
    id: 'emberMage',
    finals: [MAGE_FINALS.cataclyst],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Hungry Flames', text: { standard: 'Fire spreads to {spreadFrom} → {spread} enemies', simple: 'Fire spreads to more enemies' }, changes: { spread: 3 } },
      { level: 40, after: 1, target: 'heavy', name: 'Long Fuse', text: { standard: 'Lightning jumps {jumpRangeFrom} → {jumpRange} px', simple: 'Lightning jumps farther' }, changes: { jumpRange: 300 } },
      { level: 60, after: 2, target: 'skill', name: 'Great Wall', text: { standard: 'Wildfire length {lengthFrom} → {length} px', simple: 'The fire wall is longer' }, changes: { length: 420 } },
      { level: 70, after: 2, target: 'skill', name: 'Powder Line', text: { standard: 'Wall explosion {blastMultiplierFrom%} → {blastMultiplier%}', simple: 'The fire wall explodes harder' }, changes: { blastMultiplier: 2.6 } },
    ],
    name: 'Ember Mage',
    focus: {
      role: { standard: 'Fire and lightning', simple: 'The fire path' },
      text: {
        standard: 'Sets enemies on fire, then blows them up with lightning that jumps from one to the next.',
        simple: 'Burn enemies, then hit them with lightning to make them explode.',
      },
    },
    glyph: PATH_GLYPHS.ember,
    heavy: {
      element: 'fire',
      color: '#ffb27a',
      maxMultiplier: 1,
      jumps: 4,
      jumpRange: 220,
      jumpDelay: 0.08,
      blastSelf: 0.6,
      blastOthers: 0.25,
      blastRadius: 90,
      sky: { height: 460, lean: 70 },
      landing: landing(100, 6, 0.06),
    },
    passive: {
      type: WildfireHeart,
      name: 'Wildfire Heart',
      label: 'Spreading fire',
      text: {
        standard: 'Your bolts set enemies on fire, up to {burns} burns for {burnTime}s. An enemy that dies while burning passes its burns to the {spread} nearest within {radius}px. Your heavy attack makes burning enemies explode.',
        simple: 'Your shots burn enemies. When one dies, the fire jumps to others.',
      },
      burns: 3,
      burnTime: 3,
      spread: 2,
      radius: 140,
    },
    next: {
      id: 'pyromancer',
      name: 'Pyromancer',
      glyph: PATH_GLYPHS.wildfire,
      skill: {
        type: Wildfire,
        name: 'Wildfire',
        kind: 'Offense, area',
        text: {
          standard: 'Raise a {length}px wall of fire at your target for {duration}s. It hits for {tickMultiplier%} every {interval}s and burns. Lightning makes the whole wall explode for {blastMultiplier%}.',
          simple: 'Make a wall of fire. Hit it with lightning to blow it up.',
        },
        cooldown: 14,
        castRange: 350,
        aimed: true,
        length: 320,
        thickness: 46,
        probe: 16,
        duration: 5,
        interval: 0.5,
        tickMultiplier: 0.15,
        blastMultiplier: 2,
        blastRadius: 100,
        blastGap: 70,
        blastSpread: 0.16,
        hitStop: 0.07,
        color: '#ff8f3d',
        colors: FIRE,
        ring: { startRadius: 20, endRadius: 96, duration: 0.3, lineWidth: 4 },
        shake: { magnitude: 4, duration: 0.18, decay: true },
        blastShake: { magnitude: 11, duration: 0.28, decay: true },
        look: { seed: 3101, gap: 17, height: 62, width: 13, open: 0.3, close: 0.5, embers: 18, glow: 78 },
        cast: { type: WildfireCast, seed: 3111, colors: { dark: '#200d0a', deep: '#a53a12', mid: '#ff9f57', core: '#fff3d8' }, reach: 128, flames: 15, pages: 7 },
      },
    },
  },
  {
    id: 'tideMage',
    finals: [MAGE_FINALS.winterborn],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Sharp Shards', text: { standard: 'Shatter radius {radiusFrom} → {radius} px', simple: 'Broken ice hits a bigger area' }, changes: { radius: 140 } },
      { level: 40, after: 1, target: 'heavy', name: 'Deep Cold', text: { standard: 'Full freeze {freezeTimeFrom}s → {freezeTime}s', simple: 'Enemies stay frozen longer' }, changes: { freezeTime: 2 } },
      { level: 60, after: 2, target: 'skill', name: 'Fast Current', text: { standard: 'Undertow cooldown {cooldownFrom}s → {cooldown}s', simple: 'Undertow is ready sooner' }, changes: { cooldown: 13 } },
      { level: 70, after: 2, target: 'skill', name: 'Wide Water', text: { standard: 'Undertow radius {radiusFrom} → {radius} px', simple: 'The whirlpool is bigger' }, changes: { radius: 210 } },
    ],
    name: 'Tide Mage',
    focus: {
      role: { standard: 'Water and ice', simple: 'The ice path' },
      text: {
        standard: 'Soaks enemies, freezes them in place and shatters the ice.',
        simple: 'Make enemies wet, freeze them, then break the ice.',
      },
    },
    glyph: PATH_GLYPHS.tide,
    heavy: {
      element: 'water',
      color: '#bfeaf5',
      maxMultiplier: 1,
      radius: 110,
      freezeTime: 1.5,
      landing: landing(110, 5),
    },
    passive: {
      type: Shatter,
      name: 'Shatter',
      label: 'Ice breaker',
      text: {
        standard: 'Your bolts soak enemies, up to {soaks} times. Your heavy attack freezes soaked ones. The next hit on a frozen enemy breaks the ice for {multiplier%}, and {others%} to others within {radius}px. Fewer soaks do less.',
        simple: 'Your shots make enemies wet. Freeze them, then hit them to break the ice.',
      },
      soaks: 3,
      multiplier: 2.5,
      others: 0.8,
      radius: 110,
      ring: 0.24,
      hitStop: 0.06,
      shake: { magnitude: 6, duration: 0.18, decay: true },
    },
    next: {
      id: 'cryomancer',
      name: 'Cryomancer',
      glyph: PATH_GLYPHS.undertow,
      skill: {
        type: Undertow,
        name: 'Undertow',
        kind: 'Control, area',
        text: {
          standard: 'A {radius}px whirlpool at your target pulls enemies together for {duration}s, deals {totalMultiplier%} and soaks them fully. Bosses are not pulled.',
          simple: 'A whirlpool pulls enemies together and makes them wet.',
        },
        cooldown: 16,
        castRange: 400,
        aimed: true,
        radius: 170,
        duration: 2.5,
        ticks: 5,
        totalMultiplier: 2,
        stacks: 3,
        pullSpeed: 250,
        keepDistance: 26,
        close: 0.35,
        color: '#8ae6df',
        colors: WATER,
        ring: { startRadius: 20, endRadius: 96, duration: 0.3, lineWidth: 4 },
        endRing: { startRadius: 150, endRadius: 24, duration: 0.3, lineWidth: 6 },
        look: { seed: 3201, arms: 6, drops: 20, spin: 3.4, line: 15, open: 0.28 },
        cast: { type: UndertowCast, seed: 3211, colors: { dark: '#06202a', deep: '#17727c', mid: '#8ae6df', core: '#f2fffd' }, reach: 132, arms: 5, drops: 18 },
      },
    },
  },
];

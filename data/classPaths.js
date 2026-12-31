import { CLASS_FINALS } from './classFinals.js';
import { SUMMON_PATHS } from './summonPaths.js';
import { Oathguard } from '../entities/passives/Oathguard.js';
import { Bloodrage } from '../entities/passives/Bloodrage.js';
import { LongShot } from '../entities/passives/LongShot.js';
import { ZephyrDraw } from '../entities/passives/ZephyrDraw.js';
import { Aegis } from '../entities/skills/Aegis.js';
import { Earthsplitter } from '../entities/skills/Earthsplitter.js';
import { Starfall } from '../entities/skills/Starfall.js';
import { GaleStep } from '../entities/skills/GaleStep.js';
import { AegisCast } from '../cinematics/casts/AegisCast.js';
import { EarthsplitterCast } from '../cinematics/casts/EarthsplitterCast.js';
import { StarfallCast } from '../cinematics/casts/StarfallCast.js';
import { GaleCast } from '../cinematics/casts/GaleCast.js';

const SHIELD = [
  { type: 'line', points: [[0, -0.85], [0.7, -0.5], [0.6, 0.25], [0, 0.85], [-0.6, 0.25], [-0.7, -0.5], [0, -0.85]] },
  { type: 'line', points: [[0, -0.45], [0, 0.4]] },
  { type: 'line', points: [[-0.32, -0.12], [0.32, -0.12]] },
];
const DOME = [
  { type: 'line', points: [[0, -0.88], [0.76, -0.44], [0.76, 0.44], [0, 0.88], [-0.76, 0.44], [-0.76, -0.44], [0, -0.88]] },
  { type: 'fill', points: [[0, -0.46], [0.4, -0.23], [0.4, 0.23], [0, 0.46], [-0.4, 0.23], [-0.4, -0.23]] },
];
const FLAME = [
  { type: 'line', points: [[0.05, -0.9], [0.55, -0.15], [0.5, 0.5], [0, 0.85], [-0.5, 0.5], [-0.55, -0.05], [-0.25, -0.3], [0.05, -0.9]] },
  { type: 'fill', points: [[0.05, -0.1], [0.26, 0.3], [0, 0.6], [-0.26, 0.3]] },
];
const FISSURE = [
  { type: 'line', points: [[-0.85, 0.6], [-0.4, 0.2], [-0.2, 0.42], [0.15, -0.1], [0.4, 0.1], [0.85, -0.6]] },
  { type: 'line', points: [[-0.4, 0.2], [-0.5, -0.3]] },
  { type: 'line', points: [[0.15, -0.1], [0.05, -0.6]] },
  { type: 'line', points: [[0.4, 0.1], [0.62, 0.55]] },
];
const TARGET = [
  { type: 'circle', cx: 0, cy: 0, r: 0.6 },
  { type: 'circle', cx: 0, cy: 0, r: 0.16, fill: true },
  { type: 'line', points: [[0, -0.95], [0, -0.4]] },
  { type: 'line', points: [[0, 0.4], [0, 0.95]] },
  { type: 'line', points: [[-0.95, 0], [-0.4, 0]] },
  { type: 'line', points: [[0.4, 0], [0.95, 0]] },
];
const RAIN = [-0.55, 0, 0.55].flatMap((x, index) => {
  const y = index === 1 ? 0.25 : -0.1;
  return [
    { type: 'line', points: [[x + 0.12, y - 0.75], [x, y + 0.1]] },
    { type: 'fill', points: [[x - 0.2, y + 0.05], [x + 0.2, y + 0.12], [x - 0.06, y + 0.55]] },
  ];
});
const WIND = [
  { type: 'line', points: [[-0.85, -0.35], [0.3, -0.35]] },
  { type: 'arc', cx: 0.3, cy: -0.6, r: 0.25, start: -2.6, end: 1.57 },
  { type: 'line', points: [[-0.6, 0.05], [0.65, 0.05]] },
  { type: 'line', points: [[-0.85, 0.45], [0.15, 0.45]] },
  { type: 'arc', cx: 0.15, cy: 0.68, r: 0.23, start: -1.57, end: 2.4 },
];
const GUST = [
  { type: 'fill', points: [[0.9, 0], [0.25, -0.5], [0.42, 0], [0.25, 0.5]] },
  { type: 'line', points: [[-0.85, -0.42], [0, -0.42]] },
  { type: 'line', points: [[-0.6, 0], [0.12, 0]] },
  { type: 'line', points: [[-0.85, 0.42], [0, 0.42]] },
];

export const CLASS_PATHS = {
  summon: SUMMON_PATHS,
  melee: [
    {
      id: 'knight',
      finals: [CLASS_FINALS.knight],
      minors: [
        { level: 30, after: 1, target: 'passive', name: 'Long Vow', text: { standard: 'Empowered swing window {windowFrom}s → {window}s', simple: 'More time for your big swing' }, changes: { window: 5 } },
        { level: 40, after: 1, target: 'heavy', name: 'Drilled Charge', text: { standard: 'Heavy cooldown {cooldownFrom}s → {cooldown}s', simple: 'Heavy attack is ready sooner' }, changes: { cooldown: 4 } },
        { level: 60, after: 2, target: 'skill', name: 'Thick Ward', text: { standard: 'Aegis shield {shieldShareFromPct}% → {shieldSharePct}% HP', simple: 'Your shield is stronger' }, changes: { shieldShare: 0.25 } },
        { level: 70, after: 2, target: 'skill', name: 'Radiant Burst', text: { standard: 'Aegis burst {burstMultiplierFrom%} → {burstMultiplier%}', simple: 'Your shield bursts harder' }, changes: { burstMultiplier: 2 } },
      ],
      name: 'Knight',
      focus: {
        role: { standard: 'Defense and counterattacks', simple: 'The safe path' },
        text: {
          standard: 'Takes less damage and hits much harder after a parry. Later gains a shield.',
          simple: 'You take less damage. Block, then hit hard. Later you get a shield.',
        },
      },
      glyph: SHIELD,
      passive: {
        type: Oathguard,
        name: 'Oathguard',
        label: 'Guard and counter',
        text: {
          standard: 'Always take {damageTakenLess}% less damage. After a parry or perfect dodge, your next swing within {window}s deals {swingMultiplier%} damage.',
          simple: 'You take less damage. Parry or dodge, then swing for a big hit.',
        },
        damageTaken: 0.9,
        window: 3,
        swingMultiplier: 2,
        color: '#9fd8ff',
        glow: { radius: 62, opacity: 0.9, pulse: 3 },
        guard: { radius: 38, line: 4, arcs: 4, gap: 0.5, spin: 1.6 },
        ring: { startRadius: 24, endRadius: 80, duration: 0.3, lineWidth: 4 },
      },
      next: {
        id: 'paladin',
        name: 'Paladin',
        glyph: DOME,
        skill: {
          type: Aegis,
          name: 'Aegis',
          kind: 'Defense, offense',
          text: {
            standard: 'A shield absorbs {shield}% of your max HP for {duration}s. When it breaks or ends, it bursts for {burstMultiplier%} damage around you.',
            simple: 'A shield protects you. Then it bursts and hurts enemies.',
          },
          cooldown: 20,
          shieldShare: 0.2,
          duration: 5,
          burstMultiplier: 1.5,
          burstRadius: 150,
          color: '#9fd8ff',
          core: '#ffffff',
          dome: { offset: 22, fill: 0.24, line: 4.5, minOpacity: 0.45, hitFlash: 0.18, spin: 0.35, open: 0.2, warn: 1, warnRate: 5 },
          ring: { startRadius: 40, endRadius: 170, duration: 0.35, lineWidth: 7 },
          sparks: { count: 14, duration: 0.35, speed: 420, size: 6 },
          shake: { magnitude: 5, duration: 0.18, decay: true },
          cast: {
            type: AegisCast,
            seed: 311,
            colors: { dark: '#0d1f3c', deep: '#2f6fc4', mid: '#9fd8ff', core: '#ffffff' },
            rings: 3,
            reach: 120,
            plates: 6,
            from: 190,
            to: 58,
            plate: 19,
          },
        },
      },
    },
    {
      id: 'barbarian',
      finals: [CLASS_FINALS.barbarian],
      minors: [
        { level: 30, after: 1, target: 'passive', name: 'Short Temper', text: { standard: 'Full rage at {fullAtFromPct}% → {fullAtPct}% HP', simple: 'Rage fills up sooner' }, changes: { fullAt: 0.4 } },
        { level: 40, after: 1, target: 'heavy', name: 'Bloodthirst', text: { standard: 'A heavy hit heals {healSharePct}% max HP, once per heavy', simple: 'A heavy attack that hits heals you' }, changes: { healShare: 0.03 } },
        { level: 60, after: 2, target: 'skill', name: 'Long Fault', text: { standard: 'Crack length {lengthFrom} → {length} px', simple: 'The crack goes farther' }, changes: { length: 380 } },
        { level: 70, after: 2, target: 'skill', name: 'Aftershock', text: { standard: 'Crack stun {stunFrom}s → {stun}s', simple: 'The crack stuns longer' }, changes: { stun: 1 } },
      ],
      name: 'Barbarian',
      focus: {
        role: { standard: 'Risk and raw damage', simple: 'The risky path' },
        text: {
          standard: 'Hits harder as your HP drops. Later splits the ground to stun groups.',
          simple: 'The more hurt you are, the harder you hit. Later you crack the ground.',
        },
      },
      glyph: FLAME,
      passive: {
        type: Bloodrage,
        name: 'Bloodrage',
        label: 'Rage',
        text: {
          standard: 'Deal more damage as your HP drops, up to {maxBonusPct}% more at {fullAtPct}% HP or lower.',
          simple: 'The more hurt you are, the harder you hit.',
        },
        maxBonus: 0.3,
        fullAt: 0.3,
        color: '#ff9a5c',
        glow: { radius: 58, opacity: 0.6, pulse: 2.2 },
        embers: { count: 6, rise: 44, spread: 24, size: 3, rate: 0.9 },
      },
      next: {
        id: 'berserker',
        name: 'Berserker',
        glyph: FISSURE,
        skill: {
          type: Earthsplitter,
          name: 'Earthsplitter',
          kind: 'Offense, control',
          text: {
            standard: 'Split the ground {length}px ahead. Everyone on the crack takes {multiplier%} damage and is stunned for {stun}s.',
            simple: 'Crack the ground. It hurts and stuns enemies.',
          },
          cooldown: 14,
          length: 300,
          width: 80,
          speed: 1500,
          multiplier: 2.5,
          stun: 0.7,
          recovery: 0.3,
          probe: { step: 10, radius: 10 },
          swingArc: 100,
          color: '#ff9a5c',
          core: '#ffe2c2',
          crack: { dark: '#2b1a1f', segments: 11, jitter: 13, width: 15, glowWidth: 7, branches: 9, branchLength: { min: 18, max: 42 }, hold: 0.45, fade: 0.55 },
          rocks: { count: 12, size: { min: 4, max: 9 }, hop: 26, time: 0.4, color: '#6b5148' },
          ring: { startRadius: 20, endRadius: 90, duration: 0.3, lineWidth: 5 },
          shake: { magnitude: 9, duration: 0.25, decay: true },
          cast: {
            type: EarthsplitterCast,
            seed: 733,
            colors: { dark: '#2b1210', deep: '#b8431f', mid: '#ff9a5c', core: '#ffe2c2' },
            jump: 58,
            cracks: 9,
            reach: 120,
            embers: 22,
            spikes: 9,
          },
        },
      },
    },
  ],
  ranged: [
    {
      id: 'marksman',
      finals: [CLASS_FINALS.marksman],
      minors: [
        { level: 30, after: 1, target: 'passive', name: 'Keen Eye', text: { standard: 'Long Shot bonus {bonusFromPct}% → {bonusPct}%', simple: 'Far arrows hurt more' }, changes: { bonus: 0.22 } },
        { level: 40, after: 1, target: 'heavy', name: 'Heavy String', text: { standard: 'Heavy arrow {rangeFrom} → {range} px', simple: 'The big arrow flies farther' }, changes: { range: 500, cruiseDistance: 380 } },
        { level: 60, after: 2, target: 'skill', name: 'Wide Sky', text: { standard: 'Starfall radius {radiusFrom} → {radius} px', simple: 'Arrows rain on a bigger spot' }, changes: { radius: 170, ring: { startRadius: 30, endRadius: 170, duration: 0.3, lineWidth: 3 } } },
        { level: 70, after: 2, target: 'skill', name: 'Pinning Rain', text: { standard: 'Starfall slow {slowFromPct}% → {slowPct}%', simple: 'Arrow rain slows enemies more' }, changes: { slow: 0.55 } },
      ],
      name: 'Marksman',
      focus: {
        role: { standard: 'Long-range damage', simple: 'The far-away path' },
        text: {
          standard: 'Hits harder from far away. Later rains arrows that slow enemies.',
          simple: 'Far shots hurt more. Later you make arrows rain and slow enemies.',
        },
      },
      glyph: TARGET,
      passive: {
        type: LongShot,
        name: 'Long Shot',
        label: 'Long range',
        text: {
          standard: 'Arrows deal {bonusPct}% more damage to enemies more than {distance}px from where you fired.',
          simple: 'Hit enemies from far away to hurt them more.',
        },
        bonus: 0.18,
        distance: 200,
        color: '#d8ff9a',
        ring: { startRadius: 8, endRadius: 34, duration: 0.22, lineWidth: 3 },
      },
      next: {
        id: 'deadeye',
        name: 'Deadeye',
        glyph: RAIN,
        skill: {
          type: Starfall,
          name: 'Starfall',
          kind: 'Offense, control',
          text: {
            standard: 'Rain arrows on your target for {duration}s, dealing {totalMultiplier%} damage in total and slowing enemies inside by {slowPct}%.',
            simple: 'Arrows rain on one spot. Enemies inside get slow.',
          },
          cooldown: 16,
          duration: 3,
          interval: 0.5,
          totalMultiplier: 3,
          slow: 0.4,
          slowLinger: 0.25,
          radius: 140,
          aimed: true,
          castRange: 400,
          color: '#b6ff8f',
          core: '#ffffff',
          zone: { fill: 0.13, line: 3, dash: [16, 12], spin: 0.5, open: 0.2, close: 0.3 },
          arrows: { count: 66, seed: 4127, fall: 0.2, height: 300, lean: 70, stick: 0.45, scale: 0.8 },
          ring: { startRadius: 30, endRadius: 140, duration: 0.3, lineWidth: 3 },
          cast: {
            type: StarfallCast,
            seed: 505,
            colors: { dark: '#10261c', deep: '#3f8f4e', mid: '#b6ff8f', core: '#ffffff' },
            reach: 105,
            sparks: 18,
            beam: { height: 620, width: 64 },
          },
        },
      },
    },
    {
      id: 'windrunner',
      finals: [CLASS_FINALS.windrunner],
      minors: [
        { level: 30, after: 1, target: 'passive', name: 'Light Feet', text: { standard: 'Move {moveSpeedBonusPct}% faster', simple: 'You run faster' }, changes: { moveSpeedBonus: 0.05 } },
        { level: 40, after: 1, target: 'heavy', name: 'Quick Pull', text: { standard: 'Heavy charge {chargeTimeFrom}s → {chargeTime}s', simple: 'Heavy attack charges faster' }, changes: { chargeTime: 0.35 } },
        { level: 60, after: 2, target: 'skill', name: 'Second Wind', text: { standard: 'Gale Step cooldown {cooldownFrom}s → {cooldown}s', simple: 'Gale Step is ready sooner' }, changes: { cooldown: 10 } },
        { level: 70, after: 2, target: 'skill', name: 'Tailwind', text: { standard: 'Gale Step speed {durationFrom}s → {duration}s', simple: 'You stay fast for longer' }, changes: { duration: 6 } },
      ],
      name: 'Windrunner',
      focus: {
        role: { standard: 'Speed and rapid fire', simple: 'The fast path' },
        text: {
          standard: 'Shoots much faster. Later blinks with the wind and shoots through enemies.',
          simple: 'You shoot much faster. Later you jump far with the wind.',
        },
      },
      glyph: WIND,
      passive: {
        type: ZephyrDraw,
        name: 'Zephyr Draw',
        label: 'Rapid fire',
        text: {
          standard: 'The wind draws your bow for you. You fire every {attackSpeed}s instead of every {baseAttackSpeed}s.',
          simple: 'You shoot much faster.',
        },
        attackSpeed: 0.5,
        color: '#8df5e4',
        wisps: { count: 3, radius: 34, arc: 1.1, line: 2.5, spin: 5, opacity: 0.6, linger: 0.35 },
      },
      next: {
        id: 'tempest',
        name: 'Tempest',
        glyph: GUST,
        skill: {
          type: GaleStep,
          name: 'Gale Step',
          kind: 'Mobility, buff',
          text: {
            standard: 'Blink {distance}px the way you move and refill every dash charge. For {duration}s you move {speedBonusPct}% faster, arrows pierce {pierce} more enemy for {pierceDamagePct}% damage, and charging does not slow you.',
            simple: 'Jump far with the wind. Get your dashes back, run faster and shoot through enemies.',
          },
          cooldown: 12,
          distance: 250,
          invincibility: 0.25,
          speedBonus: 0.25,
          pierce: 1,
          pierceDamage: 0.6,
          duration: 4,
          color: '#8df5e4',
          ghosts: { count: 6, duration: 0.4, opacity: 0.45 },
          ring: { startRadius: 14, endRadius: 80, duration: 0.3, lineWidth: 4 },
          streaks: { count: 4, length: 38, gap: 11, line: 3, opacity: 0.6, rate: 2.4 },
          cast: {
            type: GaleCast,
            seed: 919,
            colors: { dark: '#0b2a33', deep: '#1f8a8c', mid: '#8df5e4', core: '#ffffff' },
            ribbons: 7,
            reach: 125,
            trails: [{ offset: -26, width: 12 }, { offset: 0, width: 30 }, { offset: 26, width: 12 }],
          },
        },
      },
    },
  ],
};

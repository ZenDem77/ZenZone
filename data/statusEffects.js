import { KATANA_GLYPHS } from './katana/glyphs.js';
import { REAPER_GLYPHS } from './reaper/glyphs.js';
import { DAGGER_GLYPHS } from './dagger/glyphs.js';

const FLAKE = [0, 1, 2].map((arm) => ({ type: 'line', points: [[Math.cos(arm * Math.PI / 3) * 0.85, Math.sin(arm * Math.PI / 3) * 0.85], [-Math.cos(arm * Math.PI / 3) * 0.85, -Math.sin(arm * Math.PI / 3) * 0.85]] }));
const PLUS = [{ type: 'fill', points: [[-0.22, -0.8], [0.22, -0.8], [0.22, -0.22], [0.8, -0.22], [0.8, 0.22], [0.22, 0.22], [0.22, 0.8], [-0.22, 0.8], [-0.22, 0.22], [-0.8, 0.22], [-0.8, -0.22], [-0.22, -0.22]] }];
const BLADE = [
  { type: 'fill', points: [[0.8, -0.8], [0.7, -0.35], [-0.15, 0.45], [-0.45, 0.15], [0.35, -0.7]] },
  { type: 'line', points: [[-0.65, 0], [0, 0.65]] },
  { type: 'line', points: [[-0.35, 0.35], [-0.75, 0.75]] },
];
const FLAME = [{ type: 'fill', points: [[0.05, -0.95], [0.6, -0.1], [0.5, 0.55], [0, 0.9], [-0.5, 0.55], [-0.58, 0], [-0.25, -0.3], [-0.1, -0.05]] }];
const DAZE = [{ type: 'fill', points: [[0, -0.95], [0.25, -0.3], [0.92, -0.28], [0.4, 0.14], [0.58, 0.8], [0, 0.42], [-0.58, 0.8], [-0.4, 0.14], [-0.92, -0.28], [-0.25, -0.3]] }];
const DROP = [
  { type: 'fill', points: [[0, -0.95], [0.42, -0.2], [0.58, 0.25], [0.45, 0.68], [0, 0.88], [-0.45, 0.68], [-0.58, 0.25], [-0.42, -0.2]] },
];
const WAVES = [-0.4, 0.2, 0.8].map((y) => ({ type: 'line', points: [[-0.85, y], [-0.45, y - 0.3], [0, y], [0.45, y - 0.3], [0.85, y]] }));

const CLOVER = [
  ...[[-0.36, -0.42], [0.36, -0.42], [-0.36, 0.26], [0.36, 0.26]].map(([cx, cy]) => ({ type: 'circle', cx, cy, r: 0.36, fill: true })),
  { type: 'line', points: [[0, 0], [0.12, 0.55], [0.4, 0.92]] },
];

const SHIELDED = { standard: 'Absorbs {shield} more damage.', simple: 'A shield takes damage for you.' };
const FASTER = { standard: 'You move {speedBonusPct}% faster.', simple: 'You run faster.' };

const TOTEM_FACE = [
  { type: 'line', points: [[-0.6, -0.85], [0.6, -0.85], [0.6, 0.85], [-0.6, 0.85], [-0.6, -0.85]] },
  { type: 'circle', cx: -0.25, cy: -0.25, r: 0.13, fill: true },
  { type: 'circle', cx: 0.25, cy: -0.25, r: 0.13, fill: true },
  { type: 'line', points: [[-0.3, 0.35], [0.3, 0.35]] },
];

export const STATUS_EFFECTS = {
  lucky: {
    kind: 'buff',
    glyph: CLOVER,
    name: { standard: 'Lucky', simple: 'Lucky' },
    text: { standard: 'The next Legend that falls surely drops a Penta Crystal. This has no time limit.', simple: 'The next Legend drops a Penta Crystal.' },
  },
  totem: {
    kind: 'buff',
    glyph: TOTEM_FACE,
    name: { standard: 'Totem', simple: 'Totem' },
    text: { standard: 'A deadly hit breaks one Totem instead, and you keep {totemSharePct}% HP. You carry {count}.', simple: 'A Totem will save you one time.' },
  },
  totemRest: {
    kind: 'debuff',
    glyph: TOTEM_FACE,
    name: { standard: 'Totem resting', simple: 'Totem resting' },
    text: { standard: 'Your next Totem can’t save you yet, except in a boss fight.', simple: 'Your next Totem is not ready yet.' },
  },
  heal: {
    kind: 'buff',
    glyph: PLUS,
    name: { standard: 'Heal', simple: 'Heal' },
    text: { standard: 'Restores {totalFractionPct}% of your max HP over {duration}s. Taking damage stops it.', simple: 'You are healing. Getting hit stops it.' },
  },
  oathguard: {
    kind: 'buff',
    glyph: BLADE,
    name: { standard: 'Oathguard', simple: 'Oathguard' },
    text: { standard: 'Your next swing deals {swingMultiplier%} damage.', simple: 'Your next swing hits very hard.' },
  },
  bloodrage: {
    kind: 'buff',
    glyph: FLAME,
    name: { standard: 'Bloodrage', simple: 'Bloodrage' },
    text: { standard: 'You deal {bonusPct}% more damage. This grows as your HP drops.', simple: 'You are hurt, so you hit harder.' },
  },
  unbroken: { kind: 'buff', glyph: KATANA_GLYPHS.duelist, name: { standard: 'Unbroken', simple: 'Unbroken' }, text: { standard: 'You deal {bonusPct}% more damage. Red and gold hits lower it.', simple: 'You hit harder. A red or gold hit ends it.' } },
  hysterics: { kind: 'buff', glyph: REAPER_GLYPHS.laughing, name: { standard: 'Hysterics', simple: 'Hysterics' }, text: { standard: 'You attack {hastePct}% faster. Finishing a combo renews it, and dropping one ends it.', simple: 'You attack faster. Keep finishing combos.' } },
  worseAndWorse: { kind: 'buff', glyph: REAPER_GLYPHS.worse, name: { standard: 'Worse and Worse', simple: 'Worse and Worse' }, text: { standard: '{count} combos in a row: the last cut of your next one is {bonusPct}% stronger. A red, gold or blue hit ends it.', simple: 'The last cut of your next combo is stronger. Do not get hit hard.' } },
  agonyDivine: { kind: 'buff', name: { standard: 'Agony Divine', simple: 'Agony Divine' }, text: { standard: 'You take {reductionPct}% less damage, stuns are {stunCutPct}% shorter, you deal {damagePct}% more and reach farther, but you bleed.', simple: 'You are hard to kill or stun and hit harder, but you bleed.' } },
  notDoneYet: { kind: 'debuff', glyph: REAPER_GLYPHS.notDoneYet, name: { standard: 'Not Done Yet resting', simple: 'Not Done Yet resting' }, text: { standard: 'A deadly hit can kill you until this runs out, except in a boss fight.', simple: 'You cannot cheat death again yet.' } },
  secondShadow: { kind: 'buff', glyph: DAGGER_GLYPHS.double, name: { standard: 'Second Shadow', simple: 'Second Shadow' }, text: { standard: 'Enemies near your double attack it instead of you. When it vanishes, it stuns those within {radius}px.', simple: 'Enemies attack your double. It stuns them when it goes.' } },
  secondShadowRests: { kind: 'debuff', glyph: DAGGER_GLYPHS.double, name: { standard: 'Second Shadow resting', simple: 'Second Shadow resting' }, text: { standard: 'A dodge or parry leaves no double until this runs out.', simple: 'Your double cannot come yet.' } },
  liveWireFade: { kind: 'buff', glyph: DAGGER_GLYPHS.liveWire, name: { standard: 'Still Unseen', simple: 'Still Unseen' }, text: { standard: 'The lightning is gone, but enemies can’t see you yet, and you walk through them. Giving or taking a hit ends it.', simple: 'Enemies can’t see you for a moment longer.' } },
  liveWire: { kind: 'buff', glyph: DAGGER_GLYPHS.liveWire, name: { standard: 'Lightspeed', simple: 'Lightspeed' }, text: { standard: 'You run {bonus} px/s faster, and enemies can’t see you. Giving or taking a hit ends it.', simple: 'You are as fast as lightning. Enemies can’t see you. A hit ends it.' } },
  nowhereToRun: { kind: 'buff', name: { standard: 'Nowhere to Run', simple: 'Nowhere to Run' }, text: { standard: 'Nobody inside can move or attack, and they take {bonusPct}% more damage. Nothing can hurt you.', simple: 'Nobody can move or hurt you. Attack!' } },
  aegis: {
    kind: 'buff',
    name: { standard: 'Aegis', simple: 'Aegis' },
    text: { standard: 'Absorbs {shield} more damage, then bursts for {burstMultiplier%} damage around you.', simple: 'A shield takes damage for you. Then it bursts.' },
  },
  galeStep: { kind: 'buff', name: { standard: 'Gale Step', simple: 'Gale Step' }, text: { standard: 'You move {speedBonusPct}% faster, arrows pierce {pierce} more enemy for {pierceDamagePct}% damage, and charging does not slow you.', simple: 'You run faster and shoot through enemies.' } },
  lastDawn: { kind: 'buff', name: { standard: 'Last Dawn', simple: 'Last Dawn' }, text: SHIELDED },
  greatHunt: { kind: 'buff', name: { standard: 'The Great Hunt', simple: 'The Great Hunt' }, text: { standard: 'Your beasts bite {hastePct}% faster.', simple: 'Your beasts bite faster.' } },
  fallingMountain: { kind: 'buff', name: { standard: 'Falling Mountain', simple: 'Falling Mountain' }, text: { standard: 'Your bear is a giant. It deals {damagePct}% more damage and reaches {reachPct}% farther.', simple: 'Your bear is huge and hits harder.' } },
  oneHeart: { kind: 'buff', name: { standard: 'One Heart', simple: 'One Heart' }, text: { standard: 'You and your bear are one. Your bolts are claw waves for {clawMultiplier%} damage.', simple: 'You are one with your bear. Your shots are big claws.' } },
  eyeOfTheStorm: { kind: 'buff', name: { standard: 'Eye of the Storm', simple: 'Eye of the Storm' }, text: FASTER },
  stun: {
    kind: 'debuff',
    glyph: DAZE,
    name: { standard: 'Stunned', simple: 'Stunned' },
    text: { standard: 'You cannot move, attack or use skills.', simple: 'You cannot do anything for a moment.' },
  },
  poison: {
    kind: 'debuff',
    glyph: DROP,
    name: { standard: 'Poison', simple: 'Poison' },
    text: { standard: 'Drains {drainPct}% of your max HP per second. It stacks {most} times, a new dose starts the time again, and it always leaves you 1 HP. The striped end of your HP bar is what it will still take.', simple: 'You slowly lose HP. The striped end of your HP bar shows how much. It cannot kill you.' },
  },
  chilled: {
    kind: 'debuff',
    glyph: FLAKE,
    name: { standard: 'Frost', simple: 'Frost' },
    text: { standard: 'The frozen ground slows you by {slowPct}%. Step off it or dash across.', simple: 'Ice on the floor makes you slow. Step off it.' },
  },
  wading: {
    kind: 'debuff',
    glyph: WAVES,
    name: { standard: 'Wading', simple: 'In water' },
    text: { standard: 'Water slows you by {slowPct}% and shortens your dash.', simple: 'Water makes you slow.' },
  },
};

export const STATUS_KINDS = {
  buff: { standard: 'Buff', simple: 'Good effect' },
  debuff: { standard: 'Debuff', simple: 'Bad effect' },
  blessing: { standard: 'Blessing', simple: 'Blessing' },
};

export const STATUS_TIME = { standard: '{seconds}s left', simple: '{seconds}s left' };

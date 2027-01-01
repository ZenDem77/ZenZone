import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIP_SOUNDS } from '../data/crossing.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import fs from 'node:fs';
import path from 'node:path';
import { newRun, press, run } from './helpers/headless.mjs';
import { FakeAudioContext } from './helpers/fakeAudio.mjs';
import { CONFIG } from '../data/config.js';
import { JOURNAL_VIEW } from '../data/journalView.js';
import { SOUNDS, LOOPS, AMBIENCE, ATTACK_SUFFIX, SKILL_READY_SOUNDS, WINDUP_SOUNDS } from '../data/sounds.js';
import { DEEP } from '../data/kiyo/deep.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { KIYO_VOICES } from '../data/kiyo/sounds.js';
import { BOSS_VOICES } from '../data/bossSounds.js';
import { PASH_VOICES } from '../data/pash/sounds.js';
import { YORI_VOICES } from '../data/yori/sounds.js';
import { ZEN_VOICES } from '../data/zenSounds.js';
import { FLICKER_SCENE } from '../data/katana/flicker.js';
import { ELEMENTS } from '../data/mage/elements.js';
import { AGONY_SCRIPT } from '../data/reaper/agony.js';
import { AGONY_SCORE, AGONY_SHORT_SCORE } from '../data/reaper/agonyScore.js';
import { MOONLESS_SCORE } from '../data/ultimates/moonlessScore.js';
import { SCYTHE_HEAVY } from '../data/reaper/combat.js';
import { COMBO_SIGN } from '../data/reaper/signs.js';
import { REAPER_EXTRAS } from '../data/reaper/extras.js';
import { KATANA_SIGN } from '../data/katana/signs.js';
import { TEMPER } from '../data/reaper/temper.js';
import { DAGGER_ATTACK, DAGGER_GUARD, DAGGER_HEAVY } from '../data/dagger/combat.js';
import { CURRENT } from '../data/dagger/current.js';
import { DAGGER_SHACKLE } from '../data/dagger/effects.js';
import { ITEMS } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { SoundLibrary } from '../systems/SoundLibrary.js';
import { UiSounds } from '../ui/UiSounds.js';
import { Button } from '../ui/Button.js';
import { ItemDrop } from '../entities/ItemDrop.js';

const root = path.resolve(import.meta.dirname, '..');
const skipped = new Set(['.git', '.claude', 'node_modules', 'tools', 'tests', 'docs', 'assets']);
const files = (folder) => fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  if (skipped.has(entry.name)) return [];
  const full = path.join(folder, entry.name);
  return entry.isDirectory() ? files(full) : entry.name.endsWith('.js') ? [full] : [];
});
const source = files(root).filter((file) => !/sounds\.js|FirstRunGuide\.js/.test(file)).map((file) => fs.readFileSync(file, 'utf8')).join('\n');

test('every recording an ultimate soundtrack loads exists, and every clip it plays is loaded', () => {
  for (const [name, { files: loaded, scene }] of Object.entries({ AGONY_SCORE, AGONY_SHORT_SCORE, MOONLESS_SCORE })) {
    Object.values(loaded).forEach((file) => assert.ok(fs.existsSync(path.join(root, file)), `${name} misses ${file}`));
    scene.layers.filter(({ clip }) => clip).forEach(({ clip }) => assert.ok(loaded[clip], `${name} plays ${clip} without loading it`));
  }
});

const usedNames = () => {
  const names = new Set([...source.matchAll(/(?:\bsound|voice|emit|audio\.play)\((?:[^'()\n]*\? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap((match) => [match[1], match[2]]).filter(Boolean));
  for (const match of source.matchAll(/UiSounds\.result\([^\n]*'(\w+)'\)/g)) names.add(match[1]);
  for (const match of source.matchAll(/\bsound: '(\w+)'/g)) names.add(match[1]);
  for (const match of source.matchAll(/createButton\('[^']+', \d, '(\w+)'\)|make\('(\w+)'\)/g)) names.add(match[1] ?? match[2]);
  [...Object.values(CONFIG.guide.sounds), ...Object.values(JOURNAL_VIEW.sounds)].forEach((name) => names.add(name));
  Object.values(ITEMS).forEach((item) => names.add(item.sound));
  Object.values(CONFIG.water.interaction.splashes).forEach((entry) => names.add(entry.sound));
  Object.values(CONFIG.deathEffects.sounds).forEach((name) => names.add(name));
  CLASSES.forEach(({ sounds: { on = {}, ...sounds } }) => [...Object.values(sounds), ...Object.values(on)].forEach((name) => names.add(name)));
  Object.values(ELEMENTS).forEach(({ bolt }) => [bolt?.sound, bolt?.hit].filter(Boolean).forEach((name) => names.add(name)));
  Object.values(CONFIG.ultimate.sounds).forEach((name) => names.add(name));
  CLASSES.flatMap(({ paths }) => paths.flatMap(({ finals }) => finals)).filter(({ ultimate }) => !ultimate.scene).forEach(({ ultimate }) => [`${ultimate.sound}Solid`, ...[...ultimate.solid.script.cues, ...(ultimate.art.cues ?? [])].map(({ name }) => name)].forEach((name) => names.add(name)));
  Object.values(DEEP.cues).flat().forEach(([, name]) => names.add(name));
  Object.values(AGONY_SCRIPT.heard).forEach(({ name }) => names.add(name));
  SCYTHE_HEAVY.phases.filter(({ end }) => end).forEach(({ end }) => names.add(end));
  SCYTHE_HEAVY.phases.forEach(({ sound, push, eye }) => [sound, push.sound, eye?.sound].filter(Boolean).forEach((name) => names.add(name)));
  [...Object.values(DAGGER_GUARD.sounds), ...Object.values(DAGGER_SHACKLE.sounds), ...CURRENT.sounds, ...DAGGER_ATTACK.cuts.map(({ lands }) => lands), ...DAGGER_HEAVY.phases.flatMap(({ push, eye }) => [push, eye?.sound])].filter(Boolean).forEach((name) => names.add(name));
  const streak = REAPER_EXTRAS.worseAndWorse.sounds;
  [streak.up, streak.full, streak.lost, KATANA_SIGN.sound, ...COMBO_SIGN.finish, COMBO_SIGN.drop, COMBO_SIGN.slip, COMBO_SIGN.counter, COMBO_SIGN.steps.sound, TEMPER.word, 'dreadShiver'].forEach((name) => names.add(name));
  const { full, quick, cut, home, last, open } = FLICKER_SCENE.cues;
  [...[...full, ...quick, cut, home].map(({ name }) => name), last, open].forEach((name) => names.add(name));
  [...Object.values(SKILL_READY_SOUNDS), ...Object.values(WINDUP_SOUNDS)].forEach((name) => names.add(name));
  ['tripLeave', 'tripVoid', 'tripHoop', 'tripStep', ...Object.values(TRIP_SOUNDS).flatMap(({ land, theme }) => [land, theme])].forEach((name) => names.add(name));
  Object.values(AMBIENCE).forEach(({ step, details }) => [step, ...details.map((entry) => entry.sound)].forEach((name) => names.add(name)));
  [...Object.values(BOSS_VOICES), PASH_VOICES, YORI_VOICES].forEach(({ greet, roar, impact, chip, moves, twin = {} }) => [...(greet ? [greet] : []), roar, impact, chip, ...Object.values(moves).flat(), ...Object.values(twin).flat()].forEach((name) => names.add(name)));
  Object.values(YORI_VOICES.blade).forEach((name) => names.add(name));
  [KIYO_VOICES.roar, KIYO_VOICES.impact, ...KIYO_VOICES.breath, ...Object.values(KIYO_VOICES.body), ...Object.values(KIYO_VOICES.land), KIYO_LAKE.fear.sound, ...Object.values(KIYO_VOICES.moves).flat()].forEach((name) => names.add(name));
  Object.values(ZEN_VOICES).flat().forEach((name) => names.add(name));
  for (const base of ['enemySlash', 'enemyShot']) Object.values(ATTACK_SUFFIX).forEach((suffix) => names.add(base + suffix));
  StoryProgress.chapters.forEach((id, index) => names.add(`chapter${index + 1}`));
  ['heavyHit', 'hit', 'redCue', 'goldCue', 'redStun', 'goldStun', 'hurt', 'uiFail', 'uiPress'].forEach((name) => names.add(name));
  return names;
};

const liveAudio = () => {
  const audio = new AudioSystem({ volume: 0.6, muted: false });
  audio.connect(new FakeAudioContext());
  return audio;
};

const listen = (game) => {
  const played = [];
  game.audio.play = (name, options) => played.push({ name, options });
  return played;
};

const heard = (played, name) => played.filter((entry) => entry.name === name).length;

const quietMap = (classId = 'melee') => {
  const game = newRun(classId);
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  return { game, state };
};

test('every sound the code asks for exists, and every recipe is used', () => {
  const names = usedNames();
  const missing = [...names].filter((name) => !SOUNDS[name] && !CONFIG.audio.samples[name]);
  assert.deepEqual(missing, []);
  const unused = Object.keys(SOUNDS).filter((name) => !names.has(name) && !CONFIG.audio.samples[name]);
  assert.deepEqual(unused, []);
});

test('every recipe and loop builds with valid values and ends', () => {
  const audio = liveAudio();
  for (const [name, recipe] of Object.entries(SOUNDS)) {
    audio.context.currentTime += 60;
    assert.equal(audio.play(name), true, name);
    const length = SoundLibrary.duration(recipe);
    assert.ok(length > 0 && length < 4, `${name} lasts ${length}`);
  }
  for (const name of Object.keys(LOOPS)) {
    audio.syncBeds({ [name]: { level: 1 } });
    audio.syncBeds({});
  }
  assert.deepEqual(audio.context.problems, []);
  assert.equal(audio.context.openSources(), 0);
});

test('muting silences everything, stops loops, and unmuting brings them back', () => {
  const audio = liveAudio();
  audio.syncBeds({ meadowWind: { level: 1 } });
  assert.equal(audio.beds.size, 1);
  audio.toggleMute();
  audio.syncBeds({ meadowWind: { level: 1 } });
  assert.equal(audio.beds.size, 0);
  assert.equal(audio.play('hit'), false);
  assert.equal(audio.outputLevel, 0);
  audio.toggleMute();
  audio.syncBeds({ meadowWind: { level: 1 } });
  assert.equal(audio.beds.size, 1);
  assert.equal(audio.play('hit'), true);
});

test('audio wakes up even when the tab returns before it fell asleep', () => {
  const audio = liveAudio();
  audio.sleep();
  audio.wake();
  audio.context.settle();
  assert.equal(audio.canPlay, true);
  audio.sleep();
  audio.context.settle();
  assert.equal(audio.canPlay, false);
});

test('far sounds are silent, near ones pan, and attack cues stay audible', () => {
  const audio = liveAudio();
  audio.space.listen({ x: 0, y: 0 });
  assert.equal(audio.play('enemyLunge', { at: { x: 5000, y: 0 } }), false);
  assert.equal(audio.play('enemyLunge', { at: { x: 300, y: 0 } }), true);
  assert.ok(audio.space.pan({ x: 300, y: 0 }) > 0 && audio.space.pan({ x: -300, y: 0 }) < 0);
  assert.ok(audio.space.place({ x: 5000, y: 0 }, SOUNDS.redCue.floor).gain >= 0.75);
});

test('voices are limited, but important sounds always play', () => {
  const audio = liveAudio();
  const names = Object.keys(SOUNDS).filter((name) => !SOUNDS[name].priority && !SOUNDS[name].yields);
  let played = 0;
  names.forEach((name) => { played += audio.play(name) ? 1 : 0; });
  assert.equal(played, CONFIG.audio.voices.total);
  assert.equal(audio.play('redCue'), true);
});

test('a full heavy charge sounds once, and its hold loop ends on release', () => {
  for (const classId of ['melee', 'ranged', 'summon', 'mage']) {
    const { game } = quietMap(classId);
    game.audio.connect(new FakeAudioContext());
    const played = listen(game);
    press(game, 'Mouse0');
    run(game, 1.5);
    assert.equal(heard(played, 'heavyFull'), 1, classId);
    assert.ok(game.audio.beds.has('heavyHold'), classId);
    game.input.mouse.buttons.delete('Mouse0');
    run(game, 0.1);
    assert.equal(game.audio.beds.has('heavyHold'), false, classId);
    assert.equal(heard(played, { melee: 'heavySlash', ranged: 'heavyShot', summon: 'beastCall', mage: 'arcaneBurst' }[classId]), 1, classId);
  }
});

test('ambience quiets down in the pause menu and leaves only the menu beds outside a run', () => {
  const { game, state } = quietMap();
  game.audio.connect(new FakeAudioContext());
  state.player.x = state.entrance.x + 200;
  state.player.y = state.entrance.y;
  run(game, 0.1);
  assert.ok(game.audio.beds.has('meadowWind') && game.audio.beds.has('portalHum'));
  state.pause();
  run(game, 0.1);
  assert.deepEqual([...game.audio.beds.keys()], ['meadowWind']);
  game.exitRun(false);
  run(game, 0.1);
  assert.deepEqual([...game.audio.beds.keys()].sort(), Object.keys(game.currentState.beds).sort());
});

test('skills on cooldown sound denied instead of repeating their own sound', () => {
  const { game, state } = quietMap();
  const played = listen(game);
  press(game, 'KeyZ');
  run(game, 0.1);
  press(game, 'KeyZ');
  run(game, 0.1);
  assert.equal(heard(played, 'heal'), 1);
  assert.equal(heard(played, 'skillDenied'), 1);
  state.player.healSkill.cancel(game.clock);
  run(game, 0.1);
  assert.equal(heard(played, 'healBreak'), 1);
  assert.equal(heard(played, 'healDone'), 0);
});

test('pickups sound only when something enters the bag, and rise in a row', () => {
  const { game, state } = quietMap();
  const played = listen(game);
  const drop = () => {
    const entry = new ItemDrop(ITEMS.shard1, state.player.x, state.player.y);
    state.drops.add(entry);
    run(game, 0.6);
  };
  state.player.inventory.add('shard1', ITEMS.shard1.stackLimit);
  drop();
  assert.equal(heard(played, 'pickup'), 0);
  state.drops.clear();
  state.player.inventory.remove('shard1', 5);
  drop();
  drop();
  const pitches = played.filter((entry) => entry.name === 'pickup').map((entry) => entry.options.pitch);
  assert.equal(pitches.length, 2);
  assert.ok(pitches[1] > pitches[0]);
});

test('enemy attacks are heard as alert, windup and strike', () => {
  const { game, state } = quietMap();
  const played = listen(game);
  const enemy = state.spawner.createEnemy('common', { x: state.player.x + 90, y: state.player.y });
  state.enemies = [enemy];
  run(game, 6);
  assert.ok(played.some(({ name }) => name === 'enemyAlert'));
  assert.ok(played.some(({ name }) => Object.values(WINDUP_SOUNDS).includes(name)));
  assert.ok(played.some(({ name }) => /^enemy(Lunge|Slash|Shot)/.test(name)));
});

test('walking makes footsteps, standing still does not', () => {
  const { game } = quietMap();
  const played = listen(game);
  run(game, 0.5);
  assert.equal(heard(played, 'stepGrass'), 0);
  game.input.keysDown.add('KeyD');
  run(game, 1);
  assert.ok(heard(played, 'stepGrass') + heard(played, 'stepWater') >= 2);
});

const restsOnPages = ({ key, screenOf, rectOf }) => {
  const { game } = quietMap();
  game.run.companion.found = true;
  press(game, key);
  run(game, 0.5);
  const screen = screenOf(game.currentState);
  const frames = (count) => {
    const heard = [];
    for (let i = 0; i < count; i++) {
      if (i % 3 === 0) game.update();
      game.render();
      heard.push(...UiSounds.queue.filter((name) => name === 'uiHover'));
      UiSounds.queue = [];
    }
    return heard.length;
  };
  const rest = (index) => {
    const { x, y, width, height } = rectOf(screen, index);
    Object.assign(game.input.mouse, { x: x + width / 2, y: y + height / 2 });
  };
  frames(6);
  const other = (screen.activeIndex + 1) % screen.tabs.length;
  rest(other);
  assert.equal(frames(60), 1);
  rest(screen.activeIndex);
  assert.equal(frames(60), 0);
};

test('resting on a page of the character screen or of the Journal ticks once, even when frames outnumber game updates', () => {
  restsOnPages({ key: 'KeyC', screenOf: ({ characterScreen }) => characterScreen, rectOf: (screen, index) => screen.tabRect(index) });
  restsOnPages({ key: 'KeyB', screenOf: ({ journal }) => journal, rectOf: (screen, index) => screen.tabRect(index) });
});

test('buttons hover once, press when enabled, and fail when disabled', () => {
  UiSounds.queue = [];
  UiSounds.lastHovered = null;
  const { game } = quietMap();
  UiSounds.queue = [];
  const button = new Button({ x: 0, y: 0, width: 100, height: 40, label: 'Go' });
  const ctx = document.createElement('canvas').getContext('2d');
  for (let i = 0; i < 3; i++) {
    button.render(ctx, { x: 10, y: 10 });
    UiSounds.settleHover();
  }
  assert.deepEqual(UiSounds.queue, ['uiHover']);
  UiSounds.queue = [];
  game.input.mouse.x = 10;
  game.input.mouse.y = 10;
  press(game, 'Mouse0');
  assert.equal(button.isClicked(game.input), true);
  button.enabled = false;
  assert.equal(button.isClicked(game.input), false);
  assert.deepEqual(UiSounds.queue, ['uiPress', 'uiFail']);
  UiSounds.queue = [];
});

test('saving only sounds successful when the save worked', () => {
  const { game } = quietMap();
  const played = listen(game);
  game.saveRun = () => false;
  game.exitRun(true);
  run(game, 0.05);
  assert.equal(heard(played, 'uiSuccess'), 0);
  assert.equal(heard(played, 'uiFail'), 1);
});

test('melee heavy hits draw their ring and sparks in the class color', () => {
  const { game, state } = quietMap();
  const enemy = state.spawner.createEnemy('legend', { x: state.player.x + 60, y: state.player.y });
  state.enemies = [enemy];
  const colors = [];
  state.effects.ring = (x, y, color) => colors.push(color);
  state.player.heavyAttack = { multiplier: 1, hit: new Set(), landed: false };
  state.player.heavyHit(enemy, { x: 1, y: 0 }, game.clock, state);
  assert.deepEqual(colors, [CONFIG.classHeavy.melee.color]);
});

test('only the heartbeat is built like a drum', () => {
  const allowed = new Set(['heartbeat', 'drinkPullSip', 'drinkPullHalf', 'drinkPullFull', 'bloodFull', ...Object.keys(CONFIG.audio.samples)]);
  const isKick = ({ type = 'sine', from, to = from, attack = 0.005, peak }) => type !== 'sawtooth' && attack < 0.03 && from / to > 1.3 && to < 130 && peak >= 0.15;
  const drums = Object.entries(SOUNDS).filter(([name, recipe]) => (
    !allowed.has(name) && [recipe, ...(recipe.variants ?? [])].some(({ tones = [] }) => tones.some(isKick))
  ));
  assert.deepEqual(drums.map(([name]) => name), []);
});

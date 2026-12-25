import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { FINALS, arena, cast, play, prepare, quietly, withGl } from './helpers/solid.mjs';
import { FakeAudioContext } from './helpers/fakeAudio.mjs';
import { ScoreShelf } from '../cinematics/ultimates/ScoreShelf.js';
import { Track } from '../cinematics/worldEnd/Track.js';
import { Mixer } from '../cinematics/worldEnd/sound/Mixer.js';
import { Score } from '../cinematics/worldEnd/sound/Score.js';
import { CLIPS } from '../data/clips.js';
import { SOUNDS } from '../data/sounds.js';
import { MOONLESS_SCRIPT, MOONLESS_TIMES } from '../data/ultimates/moonless.js';
import { MOONLESS_SCORE } from '../data/ultimates/moonlessScore.js';
import { SCORE } from '../data/worldEnd/score.js';

const ENTRY = FINALS.find(({ branch }) => branch.finals[0].ultimate.name === 'Moonless Night');
const { settings, files, release, scene: { layers, level, seconds } } = MOONLESS_SCORE;
const { click, land, cuts, still } = MOONLESS_TIMES;
const FRAME = 1 / 60;
const root = new URL('../', import.meta.url);
const folder = 'assets/audio/moonless/';
const own = new Set([...MOONLESS_SCRIPT.cues.map(({ name }) => name), 'moonlessNightSolid', 'moonlessFall']);
const loud = (time) => Track.at(level, time);

const recording = async (action, record = async () => new Score({ scene: { scene: { duration: seconds } } })) => {
  const { record: real } = Score;
  globalThis.OfflineAudioContext = class {};
  Score.record = record;
  try {
    return await action();
  } finally {
    Score.record = real;
    delete globalThis.OfflineAudioContext;
  }
};

const scored = (action, { spots, clock = () => FRAME } = {}) => recording(() => withGl(async (made) => {
  const visit = arena(ENTRY, spots);
  const { game, state } = visit;
  const { audio } = game;
  audio.connect(new FakeAudioContext());
  audio.ducks = [];
  audio.duck = (amount, time) => audio.ducks.push([amount, time]);
  prepare(visit);
  await game.ultimates.scores.prepare(MOONLESS_SCORE);
  cast(visit);
  const heard = [];
  state.sound = (name, options) => { if (own.has(name) || name === visit.player.ultimate.settings.sound) heard.push({ name, options, time: state.ultimateScene?.time }); };
  const { sound } = state.ultimateScene;
  assert.ok(sound);
  const run = (watch = () => {}, draws = () => false) => play(visit, (scene, frame) => {
    watch(scene, frame);
    audio.context.currentTime += clock(frame);
  }, draws);
  return action({ ...visit, visit, audio, sound, heard, run, made });
}));

test('every recording of the score exists, is mono, credited and heard', () => {
  const used = new Set(layers.map(({ clip }) => clip).filter(Boolean));
  assert.deepEqual([...used].filter((name) => !files[name]), []);
  assert.deepEqual(Object.keys(files).filter((name) => !used.has(name)), []);
  Object.values(files).forEach((file) => {
    assert.ok(existsSync(new URL(file, root)), file);
    assert.equal(readFileSync(new URL(file, root)).readUInt16LE(22), 1, file);
  });
  const credits = readFileSync(new URL(`${folder}CREDITS.md`, root), 'utf8');
  const played = new Set([...Object.values(files), ...Object.values(CLIPS).flat()]);
  const clips = readdirSync(new URL(folder, root)).filter((name) => name.endsWith('.wav'));
  assert.ok(clips.length > 0);
  clips.forEach((name) => {
    assert.ok(credits.includes(`\`${name}\``), `${name} has no credit`);
    assert.ok(played.has(`${folder}${name}`), `${name} is never heard`);
  });
});

test('the score only asks for what the mixer and the game have, and rings out after the scene', () => {
  layers.forEach(({ kind, name, at }) => {
    assert.equal(typeof Mixer.prototype[kind], 'function', kind);
    if (kind === 'game') assert.ok(SOUNDS[name], name);
    assert.ok(at >= 0 && at < seconds, `${kind} at ${at}`);
  });
  assert.ok(seconds > MOONLESS_SCRIPT.beats.end + 1 && loud(seconds) === 0);
  assert.ok(release.at > land && release.at + release.up <= MOONLESS_SCRIPT.beats.end + 0.01);
  assert.equal(settings.sampleRate, SCORE.sampleRate);
});

test('the click stands alone: a tenth of a second of real silence follows it', () => {
  assert.ok(loud(click) > 1 && loud(click + 0.05) > 1);
  assert.ok(loud(click - 0.02) < 0.35, 'it gets quiet right before it');
  Array.from({ length: 97 }, (_, step) => click + 0.074 + step / 1000).forEach((time) => assert.equal(loud(time), 0, `${time}`));
  assert.ok(loud(click + 0.18) > 0);
  assert.ok(loud(land - 0.003) < 0.05 && loud(land) > 0.4, 'one more breath before the hit');
});

test('each cut and the hit sound on the frame they are seen', () => {
  const starts = (name) => layers.filter(({ clip }) => clip?.startsWith(name)).map(({ at }) => at);
  cuts.forEach((cut) => assert.ok(starts('slice').some((at) => Math.abs(at - cut) < 0.01), `${cut}`));
  cuts.forEach((cut) => assert.ok(starts('bolt').some((at) => at - cut >= 0 && at - cut < 0.01), `lightning at ${cut}`));
  layers.filter(({ clip, at }) => ['bolt', 'strike'].includes(clip) && at < still).forEach(({ at, length }) => assert.ok(at + length <= still + 0.01, 'no lightning in the silence'));
  assert.ok(layers.some(({ clip, at, length }) => clip === 'thunder' && at - land < FRAME * 2 && length > 3));
  assert.ok(starts('strike').some((at) => Math.abs(at - land) < 1e-6));
  assert.ok(starts('thunder-crack').some((at) => Math.abs(at - land) < 1e-6));
  assert.ok(starts('click').some((at) => Math.abs(at - click) < 0.02));
  assert.ok(starts('sheathe').every((at) => at > still && at < click));
  const { out } = MOONLESS_SCRIPT.still;
  starts('sheathe').forEach((at) => assert.ok(Track.at(out, at + 0.3) < Track.at(out, at), `the blade moves at ${at}`));
});

test('nothing in the score sounds like a drum, except the heartbeat', () => {
  const beat = layers.filter(({ kind, at, recipe }) => kind === 'made' && at > still && at < click && recipe.tones?.some(({ from }) => from < 60));
  assert.equal(beat.length, 1);
  layers.filter((layer) => layer !== beat[0]).forEach(({ kind, at, pitch, gain, recipe, name }) => {
    const tones = [...(recipe?.tones ?? []), ...(kind === 'game' ? SOUNDS[name].tones ?? [] : [])];
    tones.filter(({ from }) => from < 130).forEach(({ from, attack = 0 }) => assert.ok(attack >= 0.03, `${from} Hz at ${at}`));
    if (kind !== 'tone' || (typeof pitch === 'number' ? pitch : Math.min(...pitch.map(([, value]) => value))) >= 130) return;
    const peak = gain.find(([, value], index) => value > 0 && value >= (gain[index + 1]?.[1] ?? 0));
    assert.ok(peak[0] >= 0.03, `${JSON.stringify(pitch)} at ${at}`);
  });
});

test('a score is recorded once, and a failure only means it is tried again later', async () => {
  let asked = 0;
  const shelf = new ScoreShelf();
  assert.equal(shelf.prepare(MOONLESS_SCORE), null, 'nothing to record with here');
  await recording(async () => {
    assert.equal(shelf.prepare(undefined), null);
    await shelf.prepare(MOONLESS_SCORE);
    assert.equal(shelf.player(MOONLESS_SCORE, {}), null);
    await shelf.prepare(MOONLESS_SCORE);
    assert.equal(asked, 2);
  }, async () => { asked++; throw new Error('no network'); });
  await recording(async () => {
    const [first, second] = [shelf.prepare(MOONLESS_SCORE), shelf.prepare(MOONLESS_SCORE)];
    assert.equal(first, second);
    await first;
    await shelf.prepare(MOONLESS_SCORE);
    assert.equal(asked, 3);
    assert.ok(shelf.player(MOONLESS_SCORE, {}));
  }, async (scores, breathe, sheet) => {
    asked++;
    assert.ok(scores.scene.scene === MOONLESS_SCORE.scene && sheet.settings === settings && sheet.files === files);
    return new Score({ scene: { scene: {} } });
  });
});

test('loading a fight starts the recording, and giving back the 3D keeps it', () => recording(() => withGl(async () => {
  const visit = arena(ENTRY);
  const { ultimates } = visit.game;
  prepare(visit);
  assert.ok(ultimates.isReady(visit.state), 'the fight never waits for the sound');
  assert.equal(ultimates.scores.player(MOONLESS_SCORE, visit.game.audio), null);
  await ultimates.scores.prepare(MOONLESS_SCORE);
  ultimates.free();
  assert.ok(ultimates.scores.player(MOONLESS_SCORE, visit.game.audio));
})));

test('without a score the scene plays its separate sounds instead', () => withGl(() => {
  const visit = arena(ENTRY);
  prepare(visit);
  const heard = cast(visit);
  play(visit, ({ sound }) => assert.equal(sound, null), () => false);
  MOONLESS_SCRIPT.cues.forEach(({ name }) => assert.ok(heard.includes(name), name));
  assert.equal(heard.filter((name) => name === 'moonlessNightSolid').length, 1);
}));

test('the score replaces the separate sounds, lowers the game and brings it back before the end', () => scored(({ audio, sound, heard, run }) => {
  const parts = [];
  run(({ time }) => {
    if (sound.playing) parts.push(Math.abs(sound.position('scene') - time));
    if (time > 0.1 && time < release.at) assert.deepEqual(audio.ducks, [[0, SCORE.duck.down]]);
  });
  assert.ok(parts.length > 470 && Math.max(...parts) < FRAME * 1.5, `${Math.max(...parts)}`);
  assert.deepEqual(audio.ducks, [[0, SCORE.duck.down], [1, release.up]]);
  assert.deepEqual(heard, []);
  assert.ok(sound.playing, 'the last notes ring out in the game');
}));

test('the scene follows the sound when the computer stutters, and never runs backwards', async () => {
  for (const clock of [(frame) => (frame === 120 ? 0.12 : FRAME), (frame) => FRAME * (frame % 2 ? 1.06 : 1.02), (frame) => (frame > 100 && frame < 104 ? 0 : FRAME), (frame) => (frame > 100 && frame < 160 ? 0 : FRAME)]) {
    await scored(({ sound, run, visit, audio }) => {
      let last = 0;
      const gaps = [];
      run(({ time }, frame) => {
        assert.ok(time >= last, `${time} after ${last}`);
        last = time;
        if (sound.playing && (frame < 100 || frame > 200)) gaps.push(Math.abs(sound.position('scene') - time));
      });
      assert.ok(Math.max(...gaps) < 0.06, `${Math.max(...gaps)}`);
      assert.deepEqual(audio.ducks.at(-1), [1, release.up]);
      visit.foes.forEach(({ hp }) => assert.ok(hp < 1e9));
    }, { clock });
  }
});

test('sound that wakes up late joins at the right moment and never leaves the game quiet', async () => {
  for (const wakes of [1.5, 5.3, 7.4]) {
    await scored(({ audio, sound, run }) => {
      audio.context.state = 'suspended';
      run(({ time }) => {
        if (time >= wakes) audio.context.state = 'running';
        if (time > wakes + 0.05) assert.ok(Math.abs(sound.position('scene') - time) < FRAME * 1.5);
        else if (time < wakes) assert.equal(sound.playing, null);
      });
      assert.deepEqual(audio.ducks.filter(([amount]) => amount === 0).length, 1);
      assert.deepEqual(audio.ducks.at(-1), [1, release.up]);
    });
  }
});

test('the score stops when the 3D breaks, and the 2D version sounds like itself', () => scored(({ audio, sound, heard, run, visit }) => quietly(() => {
  run(({ view, time }, frame) => {
    if (frame === 200) view.picture.render = () => { throw new Error('broken'); };
    if (frame > 202) assert.ok(sound.playing === null && time <= 3.45);
  }, (frame) => Math.abs(frame - 200) < 3);
  assert.deepEqual(audio.ducks, [[0, SCORE.duck.down], [1, release.broken]]);
  assert.equal(heard.filter(({ name }) => name === visit.player.ultimate.settings.sound).length, 1);
})));

test('leaving in the middle of the scene stops the score', () => scored(({ audio, sound, state, game }) => {
  for (let frame = 0; frame < 120; frame++) {
    game.update();
    audio.context.currentTime += FRAME;
  }
  assert.ok(sound.playing);
  state.resetCombat();
  assert.equal(sound.playing, null);
  assert.deepEqual(audio.ducks.at(-1), [1, release.broken]);
}));

test('falling halves land in the water from their own side, and only when something falls', async () => {
  const draws = (frame) => frame * FRAME < 0.4 || (frame * FRAME > 5.4 && frame * FRAME < 7.4);
  await scored(({ heard, run }) => {
    run(() => {}, draws);
    const falls = heard.filter(({ name }) => name === 'moonlessFall');
    assert.ok(falls.length >= 2, `${falls.length}`);
    falls.forEach(({ time, options: { gain, pitch, side } }) => {
      assert.ok(time > land && time < MOONLESS_SCRIPT.beats.end);
      assert.ok(gain > 0 && gain <= 1 && pitch > 0.8 && pitch < 1.4 && Math.abs(side) <= 1);
    });
    assert.equal(heard.length, falls.length);
    assert.equal(SOUNDS.moonlessFall.bus, 'stage', 'heard while the game is lowered');
  }, { spots: [[150, 0, { hp: 1 }], [190, 80, { tier: 'common', hp: 1 }]] });
  await scored(({ heard, run }) => {
    run(() => {}, draws);
    assert.deepEqual(heard, []);
  });
});

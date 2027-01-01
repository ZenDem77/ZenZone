import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeAudioContext } from './helpers/fakeAudio.mjs';
import { CLIPS } from '../data/clips.js';
import { RECORDINGS, LOOP_RECORDINGS } from '../data/recordings.js';
import { SOUNDS, LOOPS } from '../data/sounds.js';
import { PASH_SOUNDS } from '../data/pash/sounds.js';
import { YORI_SOUNDS } from '../data/yori/sounds.js';
import { BOSS_VOICES, BOSS_SOUNDS } from '../data/bossSounds.js';
import { ZEN_VOICES } from '../data/zenSounds.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { ClipBank } from '../systems/ClipBank.js';

const root = path.resolve(import.meta.dirname, '..');
const everyRecording = Object.entries({ ...RECORDINGS, ...LOOP_RECORDINGS });

const readWav = (file) => {
  const data = fs.readFileSync(path.join(root, file));
  const from = data.indexOf('data') + 8;
  const samples = Array.from({ length: Math.floor((data.length - from) / 2) }, (_, index) => data.readInt16LE(from + index * 2) / 32768);
  return { rate: data.readUInt32LE(24), channels: data.readUInt16LE(22), samples };
};

const bassShare = ({ rate, samples }) => {
  const step = 1 - Math.exp((-2 * Math.PI * 90) / rate);
  let first = 0;
  let second = 0;
  let bass = 0;
  let total = 0;
  for (const sample of samples) {
    first += (sample - first) * step;
    second += (first - second) * step;
    bass += second ** 2;
    total += sample ** 2;
  }
  return bass / total;
};

const audioWithClips = async (load) => {
  const audio = new AudioSystem({ volume: 0.6, muted: false });
  audio.connect(new FakeAudioContext());
  audio.clips = new ClipBank(CLIPS, load);
  await audio.clips.loading;
  return audio;
};

test('every recording belongs to a sound, uses real clips, and every clip is used', () => {
  everyRecording.forEach(([name]) => assert.ok(SOUNDS[name] ?? LOOPS[name], name));
  const used = new Set(everyRecording.flatMap(([, { clips }]) => clips.map(({ clip }) => clip)));
  assert.deepEqual([...used].filter((name) => !CLIPS[name]), []);
  assert.deepEqual(Object.keys(CLIPS).filter((name) => !used.has(name)), []);
});

test('every clip file exists, is mono and is credited next to its folder', () => {
  const credits = fs.readFileSync(path.join(root, 'assets/audio/combat/CREDITS.md'), 'utf8');
  for (const file of Object.values(CLIPS).flat()) {
    const wav = readWav(file);
    assert.equal(wav.channels, 1, file);
    assert.ok(wav.samples.length > 0, file);
    if (file.includes('/combat/')) assert.ok(credits.includes(`\`${file.split('/combat/')[1]}\``), `${file} has no credit`);
  }
});

test('all boss moves and all of Zen\'s skills have a recording', () => {
  const names = [...Object.keys(BOSS_SOUNDS), ...Object.keys(PASH_SOUNDS), ...Object.keys(YORI_SOUNDS), ...Object.values(BOSS_VOICES).flatMap(({ moves }) => Object.values(moves).flat()), ...Object.values(ZEN_VOICES).flat()];
  assert.deepEqual(names.filter((name) => !RECORDINGS[name]), []);
});

test('sounds play their clips with valid values and end', async () => {
  const audio = await audioWithClips(async () => ({ duration: 9 }));
  for (const name of Object.keys(RECORDINGS)) {
    audio.context.currentTime += 60;
    const before = audio.context.sources.length;
    assert.equal(audio.play(name), true, name);
    assert.ok(audio.context.sources.length - before >= RECORDINGS[name].clips.length, name);
  }
  for (const name of Object.keys(LOOP_RECORDINGS)) {
    audio.syncBeds({ [name]: { level: 1 } });
    audio.syncBeds({});
  }
  assert.deepEqual(audio.context.problems, []);
  assert.equal(audio.context.openSources(), 0);
});

test('a missing clip falls back to the full synthesized sound', async () => {
  const audio = await audioWithClips(async (file) => (file.includes('/impact/') ? null : { duration: 1 }));
  assert.equal(audio.recording(RECORDINGS, 'hit'), null);
  assert.ok(audio.recording(RECORDINGS, 'bowShot'));
  assert.equal(audio.play('hit'), true);
});

test('a clip with several takes never plays the same take twice in a row', async () => {
  const bank = new ClipBank({ hit: ['a', 'b', 'c'] }, async (file) => ({ file }));
  await bank.loading;
  let last = null;
  for (let count = 0; count < 40; count++) {
    const { file } = bank.pick('hit');
    assert.notEqual(file, last);
    last = file;
  }
});

test('short impact clips carry almost no bass, so hits do not sound like drums', () => {
  const hits = ['body', 'slam', 'block', 'woodKnock', 'arrowStick', 'clash', 'pop'].flatMap((name) => CLIPS[name]);
  assert.deepEqual(hits.filter((file) => bassShare(readWav(file)) > 0.15), []);
});

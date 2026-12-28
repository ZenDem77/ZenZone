import fs from 'node:fs';
import path from 'node:path';
import { openBrowser } from '../qa/browser.mjs';

const words = process.argv.slice(2);
const options = Object.fromEntries(words.filter((word) => word.startsWith('--')).map((word) => word.slice(2).split('=')));
const [source, from, length, output] = words.filter((word) => !word.startsWith('--'));
if (!source) {
  console.log('Usage: node tools/sounds/cut.mjs <recording> [<from> <length> <out.wav>] [--rate=1] [--lowpass=20000] [--highpass=20] [--loop=0] [--fade=0.03] [--out=0.1]');
  console.log('Without a cut it prints how loud each tenth of a second is.');
  process.exit(1);
}

const page = await openBrowser({ name: process.env.BROWSER ?? 'edge' });
try {
  const data = fs.readFileSync(source).toString('base64');
  const result = await page.evaluate(async (encoded, cut) => {
    const bytes = Uint8Array.from(atob(encoded), (letter) => letter.charCodeAt(0));
    const sound = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.buffer);
    if (!cut) {
      const samples = sound.getChannelData(0);
      const step = Math.floor(sound.sampleRate / 10);
      return Array.from({ length: Math.floor(samples.length / step) }, (_, index) => samples.subarray(index * step, (index + 1) * step).reduce((most, value) => Math.max(most, Math.abs(value)), 0));
    }
    const rate = 44100;
    const seconds = cut.length / cut.rate;
    const context = new OfflineAudioContext(1, Math.floor(seconds * rate), rate);
    const player = context.createBufferSource();
    const low = Object.assign(context.createBiquadFilter(), { type: 'lowpass' });
    const high = Object.assign(context.createBiquadFilter(), { type: 'highpass' });
    low.frequency.value = cut.lowpass;
    high.frequency.value = cut.highpass;
    player.buffer = sound;
    player.playbackRate.value = cut.rate;
    player.connect(low).connect(high).connect(context.destination);
    player.start(0, cut.from, cut.length);
    let samples = (await context.startRendering()).getChannelData(0);
    if (cut.loop) {
      const blend = Math.floor(cut.loop * rate);
      const kept = samples.length - blend;
      samples = samples.slice(0, kept).map((value, index) => {
        if (index >= blend) return value;
        const share = index / blend;
        return value * Math.sqrt(share) + samples[kept + index] * Math.sqrt(1 - share);
      });
    } else {
      samples = samples.map((value, index) => value * Math.min(1, index / rate / cut.fade, (samples.length - index) / rate / cut.out));
    }
    const top = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    return Array.from(samples, (value) => Math.round((value / top) * 0.89 * 32767));
  }, data, output ? { from: Number(from), length: Number(length), rate: Number(options.rate ?? 1), lowpass: Number(options.lowpass ?? 20000), highpass: Number(options.highpass ?? 20), loop: Number(options.loop ?? 0), fade: Number(options.fade ?? 0.03), out: Number(options.out ?? 0.1) } : null);
  if (!output) result.forEach((peak, index) => { if (index % 10 === 0) console.log((index / 10).toFixed(0).padStart(4), result.slice(index, index + 10).map((value) => value.toFixed(2)).join(' ')); });
  else {
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + result.length * 2, 4);
    header.write('WAVEfmt ', 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(44100, 24);
    header.writeUInt32LE(88200, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(result.length * 2, 40);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, Buffer.concat([header, Buffer.from(Int16Array.from(result).buffer)]));
    console.log(`${output}: ${(result.length / 44100).toFixed(2)}s`);
  }
} finally {
  await page.close();
}

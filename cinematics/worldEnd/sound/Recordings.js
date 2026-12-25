const FOLDER = 'assets/audio/worldEnd';
const NAMES = ['ice-cracks', 'ice-break', 'ice-groan', 'ice-swell', 'sea-rumble', 'ice-howl', 'rockslide', 'thunder-crack', 'thunder-roll', 'rocket-roar', 'steam-roar', 'fire-crackle', 'lake-song', 'end-of-the-world'];
const COMPRESSED = ['end-of-the-world'];

export class Recordings {
  static get names() {
    return NAMES;
  }

  static get world() {
    return Object.fromEntries(NAMES.map((name) => [name, `${FOLDER}/${name}.${COMPRESSED.includes(name) ? 'm4a' : 'wav'}`]));
  }

  static async load(sampleRate, files = Recordings.world) {
    const decoder = new OfflineAudioContext(1, 1, sampleRate);
    const clips = await Promise.all(Object.entries(files).map(async ([name, file]) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`Missing recording: ${name}`);
      return [name, await decoder.decodeAudioData(await response.arrayBuffer())];
    }));
    return new Map(clips);
  }
}

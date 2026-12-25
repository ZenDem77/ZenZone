const FOLDER = 'assets/audio/worldEnd';
const NAMES = ['ice-cracks', 'ice-break', 'ice-groan', 'ice-swell', 'sea-rumble', 'ice-howl', 'rockslide', 'thunder-crack', 'thunder-roll', 'rocket-roar', 'steam-roar', 'fire-crackle', 'lake-song'];

export class Recordings {
  static get names() {
    return NAMES;
  }

  static async load(sampleRate) {
    const decoder = new OfflineAudioContext(1, 1, sampleRate);
    const clips = await Promise.all(NAMES.map(async (name) => {
      const response = await fetch(`${FOLDER}/${name}.wav`);
      if (!response.ok) throw new Error(`Missing recording: ${name}`);
      return [name, await decoder.decodeAudioData(await response.arrayBuffer())];
    }));
    return new Map(clips);
  }
}

import { SONG_CHORDS, SONG_NOTES, SONG_RULES, SONG_SCORES } from '../data/song.js';

export class MusicSystem {
  constructor(audio) {
    this.audio = audio;
    this.id = null;
    this.events = [];
    this.time = 0;
    this.length = 0;
    this.stage = null;
  }

  static plan({ id, notes }) {
    const { bar, bars, voice, lead = 0, strings = 0, box = 0, inOrder = false } = SONG_SCORES[id];
    const { arpeggio } = SONG_RULES;
    const played = inOrder ? notes.map((note) => ({ lead: note })) : bars;
    const events = played.flatMap(({ chord, lead: friend }, index) => {
      const at = index * bar;
      const tones = SONG_CHORDS[chord] ?? [];
      return [
        ...(friend && notes.includes(friend) ? [{ at, voice, pitch: SONG_NOTES[friend], gain: lead }] : []),
        ...(strings > 0 ? tones.slice(0, 3).map((pitch) => ({ at, voice: 'strings', pitch, gain: strings })) : []),
        ...(box > 0 ? tones.slice(0, arpeggio).map((pitch, step) => ({ at: at + ((step + 0.5) * bar) / arpeggio, voice: 'box', pitch, gain: box })) : []),
      ];
    });
    return { events: events.sort((a, b) => a.at - b.at), length: played.length * bar };
  }

  update(realDt, state) {
    if (state.holdsScore) return;
    const wanted = state.score ?? null;
    const id = wanted?.id ?? null;
    if (id !== this.id) this.begin(id, wanted);
    if (!id) return;
    while (this.events.length && this.events[0].at <= this.time) this.strike(this.events.shift());
    this.time += realDt;
    if (this.time < this.length || !SONG_SCORES[id].loops) return;
    this.time -= this.length;
    this.events = MusicSystem.plan(wanted).events;
  }

  begin(id, wanted) {
    this.stage?.close();
    this.stage = null;
    this.id = id;
    this.time = 0;
    const { events, length } = id ? MusicSystem.plan(wanted) : { events: [], length: 0 };
    this.events = events;
    this.length = length;
  }

  strike(note) {
    this.stage ??= this.audio.openMusic();
    if (this.stage) this.audio.playNote(this.stage, note);
  }
}

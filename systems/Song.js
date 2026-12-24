import { FRIENDS } from '../data/song.js';

export class Song {
  static notes(run) {
    const { story, keepsakes } = run;
    const held = FRIENDS.filter((id) => keepsakes.includes(id) || story.fires.includes(id) || story.echoes.includes(id));
    return story.ended ? [...held, 'zen'] : held;
  }

  static score(id, notes = FRIENDS) {
    return { id, notes };
  }
}

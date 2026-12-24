import { FIFTH_LOOK, FRIEND_LOOKS } from '../data/friends.js';
import { RESIDENTS } from '../data/residents.js';

export class StoryVoice {
  static of(who) {
    const resident = RESIDENTS.find(({ id }) => id === who);
    if (resident) return { name: resident.name, spec: resident, sound: 'mumble', pitch: 1, color: '#ffd88a' };
    if (who === 'zen') return { name: '', spec: null, sound: 'zenWord', pitch: 1, color: FIFTH_LOOK.trim };
    const { name, light, pitch } = FRIEND_LOOKS[who];
    return { name, spec: null, sound: 'friendWord', pitch, color: light };
  }

  static speak(who, sound) {
    const { sound: voice, pitch } = StoryVoice.of(who);
    if (voice === 'mumble') sound('mumble');
    else if (voice === 'zenWord') sound('zenWord');
    else sound('friendWord', { pitch });
  }
}

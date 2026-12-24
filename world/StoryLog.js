import { FRIENDS } from '../data/song.js';

const isWhole = (value) => Number.isInteger(value) && value >= 0;

export class StoryLog {
  constructor(data = null) {
    this.memories = isWhole(data?.memories) ? data.memories : 0;
    this.violet = data?.violet === true;
    this.heard = (Array.isArray(data?.heard) ? data.heard : []).filter((difficulty) => Number.isInteger(difficulty));
    this.rematches = isWhole(data?.rematches) ? data.rematches : 0;
    this.ended = data?.ended === true;
    this.told = (Array.isArray(data?.told) ? data.told : []).filter((id) => typeof id === 'string');
    this.fires = FRIENDS.filter((id) => Array.isArray(data?.fires) && data.fires.includes(id));
    this.echoes = FRIENDS.filter((id) => Array.isArray(data?.echoes) && data.echoes.includes(id));
    this.door = data?.door === true;
    this.night = data?.night === true;
    this.laidDown = data?.laidDown === true;
    this.morning = data?.morning === true;
    this.carried = isWhole(data?.carried) ? data.carried : 0;
  }

  remember(kind, id) {
    if (this[kind].includes(id)) return false;
    this[kind].push(id);
    return true;
  }

  hear(difficulty) {
    if (this.heard.includes(difficulty)) return false;
    this.heard.push(difficulty);
    return true;
  }

  tell(id) {
    if (this.told.includes(id)) return false;
    this.told.push(id);
    return true;
  }

  serialize() {
    return { memories: this.memories, violet: this.violet, heard: [...this.heard], rematches: this.rematches, ended: this.ended, told: [...this.told], fires: [...this.fires], echoes: [...this.echoes], door: this.door, night: this.night, laidDown: this.laidDown, morning: this.morning, carried: this.carried };
  }
}

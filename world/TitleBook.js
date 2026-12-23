import { TITLE_LIMIT, TITLES } from '../data/titles.js';
import { TRUST } from '../data/quests.js';

const DEEDS = ['kills', 'legends', 'camps', 'evades', 'sneaks', 'gates'];

export class TitleBook {
  constructor(data = null) {
    const earned = [data?.earned ?? []].flat();
    const worn = [data?.worn ?? []].flat();
    this.earned = Object.keys(TITLES).filter((id) => earned.includes(id));
    this.worn = [...new Set(worn)].filter((id) => this.earned.includes(id)).slice(0, TITLE_LIMIT);
    this.deeds = Object.fromEntries(DEEDS.map((deed) => {
      const count = data?.deeds?.[deed];
      return [deed, Number.isInteger(count) && count > 0 ? count : 0];
    }));
  }

  get isFull() {
    return this.worn.length >= TITLE_LIMIT;
  }

  has(id) {
    return this.earned.includes(id);
  }

  wears(id) {
    return this.worn.includes(id);
  }

  count(deed) {
    this.deeds[deed] += 1;
  }

  earn(id) {
    if (this.has(id)) return false;
    this.earned.push(id);
    if (!this.isFull) this.worn.push(id);
    return true;
  }

  toggle(id) {
    if (!this.has(id)) return false;
    if (this.wears(id)) this.worn = this.worn.filter((entry) => entry !== id);
    else if (this.isFull) return false;
    else this.worn.push(id);
    return true;
  }

  total(bonus) {
    return this.worn.filter((id) => TITLES[id].bonus === bonus).reduce((sum, id) => sum + TITLES[id].amount, 0);
  }

  counts({ quests, discoveries, player }) {
    const { trust, tally } = quests;
    const { at } = TRUST.ranks.at(-1);
    return {
      ...this.deeds,
      level: player.level,
      waypoints: discoveries.waypoints.size,
      residents: discoveries.residents.size,
      quests: quests.completed,
      defenses: tally.defend,
      families: Object.values(trust).filter((points) => points >= at).length,
    };
  }

  progress(id, run) {
    const { goal } = TITLES[id];
    return goal ? Math.min(goal.need, this.counts(run)[goal.count]) : null;
  }

  due(run) {
    const counts = this.counts(run);
    return Object.keys(TITLES).filter((id) => TITLES[id].goal && !this.has(id) && counts[TITLES[id].goal.count] >= TITLES[id].goal.need);
  }

  serialize() {
    return { earned: [...this.earned], worn: [...this.worn], deeds: { ...this.deeds } };
  }
}

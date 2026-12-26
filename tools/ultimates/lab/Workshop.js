import { FlatSet } from '../../../cinematics/worldEnd/FlatSet.js';
import { WorldGrounds } from '../../../cinematics/worldEnd/WorldGrounds.js';
import { SolidSet } from '../../../cinematics/worldEnd/solid/SolidSet.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { LAB } from '../data/lab.js';

const KINDS = { flat: FlatSet, solid: SolidSet };

export class Workshop {
  constructor(game) {
    this.game = game;
    this.sets = {};
    this.ready = false;
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  async prepare(say) {
    const worlds = new WorldGrounds();
    for (const [kind, Kind] of Object.entries(KINDS)) {
      say(LAB.text.building[kind]);
      try {
        this.sets[kind] = await this.build(new Kind(worlds));
      } catch (error) {
        console.error(error);
      }
    }
    this.ready = true;
  }

  async build(set) {
    const { game } = this;
    for (const step of set.steps(game.states.BossRoom)) {
      while (step() === LoadingScreen.WAIT) await Workshop.breathe();
      game.render();
      await Workshop.breathe();
    }
    while (set.score === null) await Workshop.breathe();
    return set;
  }
}

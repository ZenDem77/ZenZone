import { AREAS } from '../../../data/areas.js';
import { FLAT } from '../../../data/worldEnd/flat.js';
import { Rehearsal } from '../../../cinematics/worldEnd/Rehearsal.js';
import { WorldMaps } from '../../../cinematics/worldEnd/WorldMaps.js';
import { Score } from '../../../cinematics/worldEnd/sound/Score.js';
import { LAB } from '../data/lab.js';
import { SOLID_SCORE } from '../data/solidScore.js';
import { Stage } from '../solid/Stage.js';

const AREA_NAMES = ['meadow', 'amber', 'night'];

export class Workshop {
  constructor(game, versions) {
    this.game = game;
    this.versions = versions;
    this.assets = null;
    this.solidError = null;
  }

  get ready() {
    return this.assets !== null;
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  async prepare(say) {
    const { backstage } = this.game.states.BossRoom;
    say('Painting the worlds and recording the 2D sound…');
    while (!backstage.ready) {
      backstage.work();
      await Workshop.breathe();
    }
    say('Building the 3D scene…');
    const stage = await this.buildStage();
    say('Recording the 3D sound…');
    const score = await Score.record({ solid: SOLID_SCORE }, Workshop.breathe);
    say('Rehearsing both versions…');
    const assets = { flat: backstage, solid: { worlds: backstage.worlds, score, stage } };
    await this.rehearse('flat', assets.flat, FLAT.rehearsal);
    if (stage) await this.rehearse('solid', assets.solid, LAB.rehearsal);
    this.assets = assets;
  }

  async rehearse(kind, assets, times) {
    const { game, versions } = this;
    const rehearsal = new Rehearsal(game, () => new versions[kind](game.states.BossRoom, { ...assets, score: new Score() }, null), times);
    for (const step of rehearsal.steps()) {
      step();
      game.render();
      await Workshop.breathe();
    }
  }

  async buildStage() {
    try {
      const paintings = {};
      for (const [index, name] of AREA_NAMES.entries()) {
        paintings[name] = WorldMaps.paintArea(WorldMaps.layOut(AREAS[index]));
        await Workshop.breathe();
      }
      return await Stage.build(paintings, Workshop.breathe);
    } catch (error) {
      this.solidError = error;
      console.error(error);
      return null;
    }
  }
}

import { PASH_SCENES } from '../../data/pash/scenes.js';
import { OneFinger } from './OneFinger.js';
import { ThroughMirror } from './ThroughMirror.js';

export class PashRehearsal {
  static done = false;

  static steps(state) {
    if (PashRehearsal.done) return [];
    const { shares } = PASH_SCENES.rehearsal;
    const draws = [['oneFinger', OneFinger], ['throughMirror', ThroughMirror]].flatMap(([kind, Scene]) => shares.map((share) => () => PashRehearsal.draw(state, kind, Scene, share)));
    return [...draws, () => { PashRehearsal.done = true; }];
  }

  static draw(state, kind, Scene, share) {
    const { camera, game: { ctx } } = state;
    PashRehearsal.hold(state, { kind, Scene, share }, (scene) => {
      ctx.save();
      if (scene.covers) scene.renderCover(ctx);
      else {
        camera.apply(ctx);
        scene.renderUnder(ctx);
        scene.renderOver(ctx);
      }
      ctx.restore();
    });
  }

  static hold(state, { kind, Scene, share }, action) {
    const { player, foe: boss, camera, look } = state;
    const kept = { x: player.x, y: player.y, aimAngle: player.aimAngle };
    const view = { x: camera.x, y: camera.y, baseZoom: camera.baseZoom };
    const mood = boss.expression.id;
    const scene = new Scene(state, boss, { kind, short: false, flat: true });
    scene.events = [];
    scene.time = scene.beats.end * share;
    scene.act();
    boss.figure.update(0.1);
    boss.other.update(0.1);
    scene.applyCamera();
    try {
      return action(scene);
    } finally {
      scene.leave();
      state.projectiles = scene.kept.projectiles;
      state.look = look;
      Object.assign(player, kept);
      Object.assign(camera, view);
      boss.expression.id = mood;
      boss.figure.settle();
      boss.other.settle();
    }
  }
}

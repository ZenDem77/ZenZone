import { YORI_STAR } from '../../data/yori/ultimate.js';
import { GiantStar } from '../../entities/yori/GiantStar.js';
import { StarAnswer } from './StarAnswer.js';
import { StarCut } from './StarCut.js';
import { StarGather } from './StarGather.js';

const SCENES = { gather: StarGather, answer: StarAnswer, cut: StarCut };
const FLAT = [['gather', 0.3], ['gather', 0.99], ['answer', 0.3], ['cut', 0.3]];
const STEP = 1 / 30;

export class StarRehearsal {
  static steps(state) {
    return FLAT.map(([kind, share]) => () => StarRehearsal.hold(state, { kind, share }, (trial) => {
      try {
        state.ultimateScene = trial;
        state.render(state.game.ctx);
      } finally {
        state.ultimateScene = null;
      }
    }));
  }

  static hold(state, { kind, share }, action) {
    const { player, foe: boss, camera, projectiles } = state;
    const kept = {
      player: { x: player.x, y: player.y, aimAngle: player.aimAngle, hitFlashUntil: player.hitFlashUntil },
      boss: { x: boss.x, y: boss.y, angle: boss.angle, time: boss.time, star: boss.star, homing: boss.homing },
      camera: { x: camera.x, y: camera.y, baseZoom: camera.baseZoom },
    };
    const restore = () => {
      boss.figure.staged = null;
      state.projectiles = projectiles;
      Object.assign(player, kept.player);
      Object.assign(boss, kept.boss);
      Object.assign(camera, kept.camera);
      boss.figure.settle();
    };
    try {
      if (kind !== 'gather') boss.star = StarRehearsal.thrown(boss, player);
      const scene = new SCENES[kind](state, boss, { flat: true });
      scene.events = [];
      const end = scene.beats.end * share;
      while (scene.time < end) {
        scene.time = Math.min(end, scene.time + STEP);
        scene.act(STEP);
      }
      scene.applyCamera();
      return action(scene);
    } finally {
      restore();
    }
  }

  static thrown(boss, player) {
    const star = new GiantStar(boss);
    star.launch(player);
    star.stageAge = YORI_STAR.camera.home;
    star.place();
    return star;
  }
}

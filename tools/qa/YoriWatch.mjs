import { HomeBlade } from '../../entities/yori/HomeBlade.js';
import { GiantStar } from '../../entities/yori/GiantStar.js';

const LIMITS = { due: 25, star: 4, blades: 14, zoom: 3, count: 0.1 };
const WHOLE = 4;

export class YoriWatch {
  constructor() {
    this.reset(null);
  }

  reset(foe) {
    Object.assign(this, { foe, since: {} });
  }

  lasts(name, on, time) {
    if (!on) {
      this.since[name] = null;
      return false;
    }
    this.since[name] ??= time;
    return time - this.since[name] > LIMITS[name];
  }

  check(state) {
    if (state.entry.id !== 'yori') return null;
    const { foe, player, projectiles, ultimateScene, camera } = state;
    if (foe !== this.foe) this.reset(foe);
    const { star: kit } = foe.kit;
    const shots = projectiles.filter(({ owner }) => owner === foe);
    const blades = shots.filter((shot) => shot instanceof HomeBlade && shot.alive);
    const stars = shots.filter((shot) => shot instanceof GiantStar);
    if (foe.starsDone > kit.at.length) return `${foe.starsDone} giant stars thrown`;
    if (stars.length > 1) return 'two giant stars at once';
    if (!foe.alive) return shots.length ? 'he still throws after his defeat' : null;
    const lowest = foe.maxHp * (kit.at[foe.starsDone + 1] ?? (foe.starsDone < kit.at.length ? kit.keeps : 0));
    if (foe.hp < lowest - 1) return `HP ${foe.hp} under the limit ${lowest} after ${foe.starsDone} stars`;
    const all = foe.onBack + blades.length + foe.falling + foe.gauge.broken;
    if (this.lasts('count', !foe.star && !foe.homing && !ultimateScene && all > WHOLE, foe.time)) return `${all} blades: ${foe.onBack} on his back, ${blades.length} flying, ${foe.falling} falling, ${foe.gauge.broken} broken`;
    if (stars.length && !foe.star && !ultimateScene) return 'a giant star without an owner';
    const { time } = foe;
    const held = Boolean(foe.held || player.domain || player.captor || ultimateScene);
    if (this.lasts('due', foe.due && !held && foe.script?.name !== 'star', time)) return `his ultimate does not come: ${foe.state}, ${blades.length} blades, script ${foe.script?.name}`;
    if (this.lasts('star', foe.script?.name === 'star' && !held, time)) return `his ultimate never ends: ${foe.star?.stage}`;
    if (this.lasts('blades', blades.length > 0 && !held && foe.script?.name !== 'roads', time)) return `a blade never comes home: ${blades.map(({ stage }) => stage)}`;
    if (this.lasts('zoom', !held && !state.cinematic && !state.lens && Math.abs(camera.baseZoom / camera.restZoom - 1) > 0.02, time)) return `the camera stays at ${camera.baseZoom} instead of ${camera.restZoom}`;
    return null;
  }
}

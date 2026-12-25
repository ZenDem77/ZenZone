import { SenseGlint } from '../../effects/katana/SenseGlint.js';
import { ClassPassive } from './ClassPassive.js';

export class Zanshin extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.sight = null;
  }

  aimGap({ x, y }) {
    const { player } = this;
    const angle = Math.atan2(y - player.y, x - player.x) - player.aimAngle;
    return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  }

  isTaken(enemy) {
    const { sight } = this;
    if (!sight || sight.enemy === enemy || !sight.enemy.alive || !sight.enemy.foresight.waiting) return false;
    const tied = sight.enemy.time - sight.at <= this.settings.tie;
    return !tied || this.aimGap(sight.enemy) <= this.aimGap(enemy);
  }

  foresee(enemy, type, world) {
    const { player, settings } = this;
    const { lead, voice, glint } = settings;
    if (!type || !player.alive || player.sheltered || this.isTaken(enemy)) return 0;
    if (this.sight?.enemy.foresight.waiting) this.sight.glint.dismiss();
    this.sight = { enemy, type, at: enemy.time, glint: world.effects.add(new SenseGlint(player, enemy, type, glint, world)) };
    player.body.nudge();
    world.sound(voice.sound, { pitch: voice.pitch[type], gain: voice.gain[type] });
    player.scroll?.onSense();
    return lead;
  }

  onDefense() {
    const { sight, player, settings } = this;
    if (!sight || sight.type === 'normal' || sight.enemy.time - sight.at > settings.answer) return;
    this.sight = null;
    player.scroll?.onForeseen();
  }
}

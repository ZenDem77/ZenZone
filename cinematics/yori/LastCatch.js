import { YORI_REST, YORI_MOTION, YORI_POSES } from '../../data/yori/look.js';
import { YoriPoses } from '../../entities/yori/YoriPoses.js';
import { YoriArt } from '../../render/bosses/YoriArt.js';
import { Easing } from '../Easing.js';
import { PashBow } from '../pash/PashBow.js';

export class LastCatch extends PashBow {
  constructor(boss, world) {
    super(boss, world);
    boss.letGo();
    boss.angle = 0;
    boss.arrival = { share: 0, from: YORI_REST.blade.from, turns: YORI_REST.blade.turns, spare: Math.min(3, boss.onBack) };
    this.stage();
  }

  get settings() {
    return YORI_REST;
  }

  sigh() {
    this.world.sound('yoriDeath', { at: this.boss });
  }

  splash() {
    this.world.sound('yoriSink', { at: this.boss });
  }

  stage() {
    const { boss } = this;
    const { at, land } = YORI_REST.blade;
    boss.arrival.share = Easing.clamp01((this.age - at) / (land - at));
    const pose = YoriPoses.facing(YORI_POSES.waiting, boss.angle);
    const down = this.ramp(YORI_REST.down);
    const { lift, squash, lean } = YORI_POSES.nod;
    boss.figure.staged = { ...pose, lift: lift * down, squash: 1 + (squash - 1) * down, lean: lean * down, open: [boss.arrival.share < 1 ? 1 : 0, 0], stiff: YORI_MOTION.springs.rest };
  }

  pose(dt) {
    const { boss, world } = this;
    const before = boss.arrival.share;
    this.stage();
    if (before < 1 && boss.arrival.share >= 1) world.sound('yoriCatch', { at: boss });
    boss.figure.update(dt);
  }

  render(ctx) {
    super.render(ctx);
    YoriArt.arriving(ctx, this.boss);
  }
}

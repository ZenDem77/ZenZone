import { SCROLL_COLORS } from '../data/katana/scroll.js';
import { STAGE_NIGHT } from '../data/katana/scrollScenes.js';
import { LINE_CUTS } from '../data/katana/slashes.js';
import { KatanaArt } from '../effects/katana/KatanaArt.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class StageNight {
  constructor(stage) {
    this.stage = stage;
    this.age = 0;
    this.cuts = 0;
    this.done = false;
    this.random = new SeededRandom(STAGE_NIGHT.seed);
  }

  get alive() {
    return this.age < STAGE_NIGHT.click + STAGE_NIGHT.dawn;
  }

  get hidesPlayer() {
    return this.age > STAGE_NIGHT.dusk && this.age < STAGE_NIGHT.home;
  }

  get darkness() {
    const { dusk, click, dawn, most } = STAGE_NIGHT;
    if (this.age < dusk) return most * (this.age / dusk);
    return this.age < click ? most : most * (1 - Math.min(1, (this.age - click) / dawn));
  }

  update(realDt) {
    const { cuts, first, every, home, click } = STAGE_NIGHT;
    const before = this.age;
    this.age += realDt;
    while (this.cuts < cuts && this.age >= first + this.cuts * every) this.strike(this.cuts++);
    const { player } = this.stage;
    if (before < home && this.age >= home) player.body.play('sheathe', this.stage.clock, player.aimAngle);
    if (this.done || this.age < click) return;
    this.done = true;
    this.land();
  }

  strike(index) {
    const { player } = this.stage;
    const angle = index * STAGE_NIGHT.turn + this.random.range(-0.2, 0.2);
    const reach = this.random.range(...STAGE_NIGHT.reach);
    const side = this.random.range(-46, 46);
    const middle = { x: player.x - Math.sin(angle) * side, y: player.y + Math.cos(angle) * side };
    KatanaArt.line({ x: middle.x - Math.cos(angle) * reach, y: middle.y - Math.sin(angle) * reach }, { x: middle.x + Math.cos(angle) * reach, y: middle.y + Math.sin(angle) * reach }, LINE_CUTS.lunge, this.stage, { dust: 5 });
  }

  land() {
    const { stage } = this;
    const { player } = stage;
    stage.enemies.forEach((foe) => KatanaArt.sliced(foe, STAGE_NIGHT.mark, { heavy: true, late: false, main: true }, stage));
    player.body.rest();
    player.fillMoon();
    stage.camera.zoomPunch(STAGE_NIGHT.zoom);
    stage.camera.shake(STAGE_NIGHT.shake);
  }

  render(ctx) {
    const { left, top, right, bottom } = this.stage.camera.visibleBounds();
    ctx.save();
    ctx.globalAlpha *= this.darkness;
    ctx.fillStyle = SCROLL_COLORS.dark;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.restore();
  }
}

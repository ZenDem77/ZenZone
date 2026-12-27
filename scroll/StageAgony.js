import { AgonyFlat } from '../cinematics/agony/AgonyFlat.js';
import { EyeLids } from '../cinematics/agony/EyeLids.js';
import { Easing } from '../cinematics/Easing.js';
import { CONFIG } from '../data/config.js';
import { AGONY_BURST, AGONY_TIMES } from '../data/reaper/agony.js';
import { BloodSpray } from '../effects/reaper/BloodSpray.js';

export class StageAgony {
  constructor(stage) {
    this.stage = stage;
    this.time = 0;
    this.landed = false;
    this.times = AGONY_TIMES.flatQuick;
    this.flat = new AgonyFlat(this.times);
  }

  get finished() {
    return this.time >= this.times.seconds;
  }

  get covers() {
    return this.time >= this.times.dark && this.time < this.times.open;
  }

  get lids() {
    const { dark, open, seconds } = this.times;
    if (this.time < dark) return 1 - Easing.in(Easing.clamp01(this.time / dark));
    return Easing.inOut(Easing.clamp01((this.time - open) / (seconds - open)));
  }

  update(realDt) {
    this.time += realDt;
    if (!this.landed && this.time >= this.times.land) this.land();
  }

  land() {
    const { stage } = this;
    const { player } = stage;
    this.landed = true;
    player.ultimate?.land(stage.clock);
    BloodSpray.throw(stage, { x: player.x, y: player.y, angle: 0, radius: player.radius * 0.5 }, AGONY_BURST);
    stage.camera.shake(CONFIG.ultimate.shake);
  }

  fit(ctx, draw) {
    const { width, height } = this.stage.size;
    const scale = Math.max(width / CONFIG.canvas.width, height / CONFIG.canvas.height);
    ctx.save();
    ctx.translate((width - CONFIG.canvas.width * scale) / 2, (height - CONFIG.canvas.height * scale) / 2);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  renderCover(ctx) {
    const { blink, shut } = this.times;
    this.fit(ctx, () => {
      if (this.time < shut) this.flat.render(ctx, this.time);
      EyeLids.render(ctx, this.time < blink ? 1 : 1 - Easing.in(Easing.clamp01((this.time - blink) / (shut - blink))));
    });
  }

  renderScreen(ctx) {
    this.fit(ctx, () => EyeLids.render(ctx, this.lids));
  }

  hidesPlayer() {
    return false;
  }

  renderUnder() {}

  renderOver() {}
}

import { KIYO_FEEL } from '../data/kiyo/feel.js';

const { omens: OMENS } = KIYO_FEEL;
const { ripples: RIPPLES, birds: BIRDS } = OMENS;

export class LakeOmens {
  constructor(lair) {
    this.lair = lair;
    this.reset();
  }

  reset() {
    this.level = 0;
    this.ripples = [];
    this.rippleIn = 0;
    this.birdsIn = 0;
    this.warned = false;
  }

  get loudness() {
    return 1 - OMENS.soften * this.level;
  }

  get silent() {
    return this.level > OMENS.silent;
  }

  due(world) {
    const { lair } = this;
    if (!lair.log.seen || lair.awake || world.cinematic) return false;
    if (lair.stage !== 'calm') return true;
    return !lair.glimpse && lair.glimpseIn < OMENS.before && lair.inView(world.camera.visibleBounds());
  }

  update(dt, world) {
    const due = this.due(world);
    this.birdsIn = Math.max(0, this.birdsIn - dt);
    if (due && !this.warned) this.begin(world);
    this.warned = due;
    this.level = Math.max(0, Math.min(1, this.level + (due ? dt / OMENS.rise : -dt / OMENS.fall)));
    this.updateRipples(dt, due, world.player);
  }

  begin(world) {
    world.sound('kiyoOmen', { at: this.lair.lake });
    this.rippleIn = 0;
    if (this.birdsIn > 0) return;
    this.birdsIn = BIRDS.wait;
    world.wildlife?.flee(this.lair.lake, world.player, BIRDS, world);
  }

  updateRipples(dt, due, player) {
    const { every, speed, from, to } = RIPPLES;
    const { lake } = this.lair;
    this.ripples.forEach((ripple) => { ripple.gone += speed * dt; });
    this.ripples = this.ripples.filter(({ gone, long }) => gone < long);
    this.rippleIn -= dt;
    if (!due || this.rippleIn > 0) return;
    this.rippleIn = every;
    const toward = Math.atan2(player.y - lake.y, player.x - lake.x);
    const away = Math.hypot(player.x - lake.x, player.y - lake.y);
    const long = Math.max(120, Math.min(from, away - to));
    const start = away - to - long;
    this.ripples.push({ x: lake.x + Math.cos(toward) * start, y: lake.y + Math.sin(toward) * start, toward, long, gone: 0 });
  }

  crest({ x, y, toward, gone }) {
    return { x: x + Math.cos(toward) * gone, y: y + Math.sin(toward) * gone };
  }

  render(ctx) {
    const { wide, line, opacity, color } = RIPPLES;
    if (this.ripples.length === 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (const { x, y, toward, gone, long } of this.ripples) {
      const share = gone / long;
      ctx.globalAlpha = opacity * Math.sin(Math.PI * Math.min(1, share * 0.94 + 0.03));
      ctx.lineWidth = line * (0.6 + 0.6 * share);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, gone), toward - wide * (1 - share * 0.45), toward + wide * (1 - share * 0.45));
      ctx.stroke();
    }
    ctx.restore();
  }
}

import { KIYO_FEEL } from '../data/kiyo/feel.js';
import { Snag } from '../entities/kiyo/Snag.js';
import { LakeWaves } from '../render/kiyo/LakeWaves.js';
import { SnagArt } from '../render/kiyo/SnagArt.js';
import { Whirlpool } from '../render/kiyo/Whirlpool.js';

const { storm: STORM, whirl: WHIRL, snags: SNAGS } = KIYO_FEEL;

export class LakeStorm {
  constructor(lair) {
    this.lair = lair;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.rough = 0;
    this.torn = 0;
    this.whirl = { x: 0, y: 0, strength: 0, turn: 0 };
    this.snags = SNAGS.list.map((look) => new Snag(this.lair.lake, look));
  }

  get pulling() {
    const { head } = this.lair;
    if (!head) return null;
    if (head.state === 'windup' && head.moveId === 'dragUnder') return head.source;
    return head.grip?.dragTo ? head.grip.player : null;
  }

  update(dt, world) {
    const { lair, whirl, pulling } = this;
    this.time += dt;
    const before = this.rough;
    this.rough = Math.max(0, Math.min(1, this.rough + (lair.darkens ? dt / STORM.rise : -dt / STORM.calm)));
    if (before === 0 && this.rough > 0) this.begin(world);
    this.torn = Math.max(this.torn, this.rough);
    if (this.torn > 0 && this.rough === 0 && !lair.inView(world.camera.visibleBounds())) this.torn = 0;
    if (pulling) Object.assign(whirl, { x: pulling.x, y: pulling.y });
    whirl.strength += ((pulling ? 1 : 0) - whirl.strength) * (1 - Math.exp(-WHIRL.rate * dt));
    if (whirl.strength < 0.002) whirl.strength = 0;
    whirl.turn += dt * (WHIRL.spin + WHIRL.faster * whirl.strength);
    this.snags.forEach((snag) => snag.update(dt, world));
  }

  begin(world) {
    world.sound('kiyoStorm', { at: this.lair.lake });
    this.snags.forEach((snag, index) => snag.topple(SNAGS.wait + index * SNAGS.gap));
  }

  tossed(pad) {
    const { x, y, turn } = this.drawn(pad);
    const { bob, turn: roll, torn, notch } = STORM.pads;
    const wave = this.time * 2.3 + pad.phase * 5;
    const ripped = (Math.sin(pad.phase * 91.7) + 1) / 2 < torn ? this.torn * notch : 0;
    return { x: x + Math.sin(wave) * bob * this.rough, y: y + Math.cos(wave * 0.8) * bob * this.rough, turn: turn + Math.sin(wave * 0.7) * roll * this.rough, torn: ripped };
  }

  drawn({ x, y }) {
    const { whirl } = this;
    const [dx, dy] = [x - whirl.x, y - whirl.y];
    const away = Math.hypot(dx, dy);
    if (whirl.strength === 0 || away >= WHIRL.reach) return { x: 0, y: 0, turn: 0 };
    const near = (1 - away / WHIRL.reach) ** 0.7 * whirl.strength;
    const angle = Math.atan2(dy, dx) + near * WHIRL.turn;
    const left = away * (1 - WHIRL.pull * near);
    return { x: whirl.x + Math.cos(angle) * left - x, y: whirl.y + Math.sin(angle) * left - y, turn: near * WHIRL.turn * 1.6 };
  }

  renderWater(ctx) {
    const { lake } = this.lair;
    LakeWaves.render(ctx, lake, this.time, this.rough);
    Whirlpool.render(ctx, this.whirl);
  }

  renderSnags(ctx, line, front, opacity = 1) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    this.snags.filter(({ y, down }) => (down === 0 && y > line) === front).forEach((snag) => SnagArt.render(ctx, snag, this.time, this.rough));
    ctx.restore();
  }
}

import { CompanionBrain } from '../ai/CompanionBrain.js';
import { COMPANION } from '../data/companion.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Comfort } from '../systems/Comfort.js';

const clamp = (value, reach = 1) => Math.max(-reach, Math.min(reach, value));

export class Companion {
  constructor() {
    this.random = new SeededRandom(COMPANION.seed);
    this.brain = new CompanionBrain(this);
    this.x = 0;
    this.y = 0;
    this.time = 0;
    this.placed = false;
    this.reset();
  }

  reset() {
    this.placed = false;
    this.opacity = 1;
    this.look = { x: 0, y: 0 };
    this.tilt = 0;
    this.pose = { mood: 'follow', face: 'open' };
    this.hopAge = Infinity;
    this.spinAge = Infinity;
    this.laughAge = Infinity;
    this.flakes = [];
    this.flakeIn = 0;
    this.puppet = null;
    this.brain.reset();
  }

  static isHere({ game }) {
    return Boolean(game.run?.companion.found);
  }

  static isShown(world) {
    return Companion.isHere(world) && !Comfort.hideCompanion;
  }

  get inCombat() {
    return this.pose.mood === 'combat';
  }

  place({ x, y }) {
    this.x = x;
    this.y = y;
    this.placed = true;
  }

  hop() {
    this.hopAge = 0;
  }

  spin() {
    this.spinAge = 0;
  }

  laugh() {
    this.laughAge = 0;
  }

  update(dt, world) {
    this.time += dt;
    this.hopAge += dt;
    this.spinAge += dt;
    this.laughAge += dt;
    this.pose = this.puppet ?? this.brain.decide(dt, world);
    this.move(dt);
    const wanted = this.pose.opacity ?? 1;
    this.opacity += (wanted - this.opacity) * (1 - Math.exp(-COMPANION.combat.fade * dt));
    this.updateFlakes(dt, world.game.run.companion.soulbound);
  }

  move(dt) {
    const { x, y, ease = COMPANION.follow.ease, look } = this.pose;
    const gap = Math.hypot(x - this.x, y - this.y);
    if (!this.placed || (!this.puppet && gap > COMPANION.follow.far)) this.place({ x, y });
    const share = 1 - Math.exp(-ease * dt);
    const dx = (x - this.x) * share;
    const dy = (y - this.y) * share;
    this.x += dx;
    this.y += dy;
    const toward = look ? { x: look.x - this.x, y: look.y - this.y } : { x: x - this.x, y: y - this.y };
    const reach = Math.max(24, Math.hypot(toward.x, toward.y));
    const turn = 1 - Math.exp(-7 * dt);
    this.look.x += (toward.x / reach - this.look.x) * turn;
    this.look.y += (toward.y / reach - this.look.y) * turn;
    this.tilt += (clamp(dx / Math.max(dt, 1e-3) / 500, 0.35) - this.tilt) * turn;
  }

  updateFlakes(dt, soulbound) {
    const { every, life, fall, drift, size, finalSize, finalLife } = COMPANION.trail;
    this.flakeIn -= dt;
    while (this.flakeIn <= 0) {
      this.flakeIn += soulbound ? every * 0.6 : every;
      this.flakes.push({ x: this.x + this.random.range(-6, 6), y: this.y + this.random.range(2, 9), age: 0, life: soulbound ? finalLife : life, size: this.random.range(...(soulbound ? finalSize : size)), phase: this.random.range(0, 6) });
    }
    this.flakes.forEach((flake) => {
      flake.age += dt;
      flake.y += fall * dt;
      flake.x += Math.sin(flake.age * 3 + flake.phase) * drift * dt;
    });
    this.flakes = this.flakes.filter((flake) => flake.age < flake.life);
  }

  get lift() {
    const { bob } = COMPANION.follow;
    const { time, height } = COMPANION.hop;
    const hopping = this.hopAge < time ? Math.sin((this.hopAge / time) * Math.PI) * height : 0;
    const floating = this.pose.still ? 0.8 : bob.amount;
    return hopping + Math.sin(this.time * bob.rate) * floating;
  }

  get spinOffset() {
    const { time, radius, turns } = COMPANION.spin;
    if (this.spinAge >= time) return null;
    const share = this.spinAge / time;
    const angle = share * turns * Math.PI * 2 - Math.PI / 2;
    const reach = radius * Math.sin(share * Math.PI) ** 0.5;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.6 };
  }

  get face() {
    if (this.laughAge < COMPANION.laugh.face || this.hopAge < COMPANION.hop.time || this.spinAge < COMPANION.spin.time) return 'happy';
    return this.pose.face ?? 'open';
  }

  render(ctx, world, extra = {}) {
    if (!this.placed) return;
    const { colors } = COMPANION;
    const offset = this.spinOffset;
    const center = offset ? world.player : null;
    ctx.save();
    ctx.fillStyle = colors.flake;
    this.flakes.forEach(({ x, y, age, life, size }) => {
      ctx.globalAlpha = this.opacity * 0.8 * (1 - age / life);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    CompanionRenderer.render(ctx, {
      x: center ? center.x + offset.x : this.x,
      y: (center ? center.y + offset.y : this.y) - this.lift,
      time: this.time,
      opacity: this.opacity,
      face: this.face,
      look: this.look,
      shake: this.pose.shake ?? 0,
      tilt: this.tilt,
      squash: this.pose.squash ?? 0,
      violet: this.pose.violet ?? 0,
      form: CompanionRenderer.form(world.game.run),
      ...extra,
    });
  }
}

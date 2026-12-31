import { COMPANION } from '../../data/companion.js';
import { MEMORY_RULES, NIGHT } from '../../data/memories.js';
import { RESIDENTS } from '../../data/residents.js';
import { RESIDENT_RULES } from '../../data/settlements.js';
import { NIGHT_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CampRenderer } from '../../render/CampRenderer.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { FlowerRenderer } from '../../render/FlowerRenderer.js';
import { ResidentRenderer } from '../../render/ResidentRenderer.js';
import { Song } from '../../systems/Song.js';
import { OutlinedText } from '../../ui/OutlinedText.js';
import { ThemePanel } from '../../ui/ThemePanel.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { DialogueBox } from '../DialogueBox.js';
import { Easing } from '../Easing.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';

export class NightPlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    Object.assign(this.hero, NIGHT.hero);
    this.guests = stage.guests.map((id, index) => {
      const [x, y] = NIGHT.seats[index];
      return { id, spec: RESIDENTS.find((resident) => resident.id === id), x: NIGHT.fire.x + x, y: NIGHT.fire.y + y, heard: false };
    });
    this.ground = new MemoryGround('dusk', { clear: ({ x, y }) => y > 170 || x > 960 });
    this.box = null;
    this.flower = null;
    this.lap = 0;
    this.lapAge = 0;
    this.snow = { x: NIGHT.hero.x + 34, y: NIGHT.hero.y - 34 };
  }

  get score() {
    return this.leaving === null ? Song.score('night', this.stage.notes) : null;
  }

  get beds() {
    return { campfire: { level: 0.8 }, nightWind: { level: 0.4 }, portalHum: { level: 0.12 } };
  }

  get back() {
    return MEMORY_RULES.bars.color;
  }

  get nearGuest() {
    const reach = this.guests.filter((guest) => MemoryPlay.near(guest, this.hero, MEMORY_RULES.talk));
    return reach.sort((a, b) => Number(a.heard) - Number(b.heard) || Math.hypot(a.x - this.hero.x, a.y - this.hero.y) - Math.hypot(b.x - this.hero.x, b.y - this.hero.y))[0] ?? null;
  }

  get walking() {
    return !this.box && this.phase !== 'sleep';
  }

  get guide() {
    if (!this.walking) return null;
    return this.text(STORY_PROMPTS.everyone, { count: this.guests.filter(({ heard }) => heard).length, max: this.guests.length });
  }

  get prompt() {
    if (!this.walking) return null;
    return this.nearGuest ? STORY_PROMPTS.talk : null;
  }

  play(dt, input) {
    if (this.flower) this.flower.age += dt;
    this.floatSnow(dt);
    if (this.phase === 'sleep') {
      MemoryPlay.toward(this.hero, NIGHT.seat, 90 * dt);
      if (this.phaseAge > NIGHT.sleep) this.end();
      return;
    }
    if (this.box) {
      this.box.update(dt, input);
      if (!this.box.finished) return;
      this.box = null;
      if (this.guests.every(({ heard }) => heard)) this.enter('sleep');
      return;
    }
    this.walk(dt, MemoryPlay.wish(input), NIGHT.bounds, 190);
    const gap = Math.hypot(this.hero.x - NIGHT.fire.x, this.hero.y - NIGHT.fire.y);
    if (gap < 66) {
      this.hero.x = NIGHT.fire.x + ((this.hero.x - NIGHT.fire.x || 1) / (gap || 1)) * 66;
      this.hero.y = NIGHT.fire.y + ((this.hero.y - NIGHT.fire.y || 1) / (gap || 1)) * 66;
    }
    if (MemoryPlay.acted(input) && this.nearGuest) this.listen(this.nearGuest);
  }

  listen(guest) {
    const line = NIGHT_LINES[guest.id] ?? { face: 'talk', text: guest.spec.again };
    this.box = new DialogueBox([{ who: guest.id, ...line }], { simple: this.stage.simple, canSkip: this.stage.canSkip, sound: (name, options) => this.stage.sound(name, options) });
    this.hero.stride = 0;
    if (guest.id === 'sunniva' && !guest.heard) this.stage.sound('soupPour');
    if (guest.id === 'ebba' && !this.flower) {
      this.flower = { x: guest.x, y: guest.y, age: 0 };
      this.stage.sound('flowerLaid');
    }
    guest.heard = true;
  }

  floatSnow(dt) {
    this.lapAge += dt;
    if (this.lapAge > NIGHT.lap && this.phase !== 'sleep') {
      this.lapAge = 0;
      this.lap = (this.lap + 1) % (this.guests.length + 1);
    }
    const host = this.guests[this.lap - 1];
    const goal = this.phase === 'sleep' ? { x: NIGHT.seat.x + 60, y: NIGHT.seat.y - 40 } : host ? { x: host.x + 4, y: host.y + 24 } : { x: this.hero.x + 36, y: this.hero.y - 36 };
    const share = 1 - Math.exp(-2.4 * dt);
    this.snow.x += (goal.x - this.snow.x) * share;
    this.snow.y += (goal.y - this.snow.y) * share;
  }

  actors() {
    return [
      ...this.ground.trees.map((tree) => ({ y: tree.y, draw: (ctx) => this.ground.tree(ctx, tree, this.time) })),
      ...this.guests.map((guest) => ({ y: guest.y, draw: (ctx) => this.renderGuest(ctx, guest) })),
      { y: this.hero.y, draw: (ctx) => this.renderHero(ctx) },
    ];
  }

  renderGuest(ctx, guest) {
    const asleep = this.phase === 'sleep' && this.phaseAge > 1 + this.guests.indexOf(guest) * 0.35;
    const talking = this.box?.line.who === guest.id && this.box;
    const target = talking ? this.hero : NIGHT.fire;
    const scale = MEMORY_RULES.scale * (guest.spec.size ?? 1);
    ctx.save();
    ctx.translate(guest.x, guest.y + (asleep ? Math.sin(this.time * 1.1 + guest.x) * 1.4 : 0));
    ctx.fillStyle = 'rgba(8, 6, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(asleep ? 0.14 * Math.sign(NIGHT.fire.x - guest.x || 1) : 0);
    ResidentRenderer.figure(ctx, { ...guest.spec, tool: 'none' }, RESIDENT_RULES.radius * scale, { face: asleep ? 'closed' : talking ? talking.line.face : 'relieved', time: this.time + guest.x, speaking: Boolean(talking) && talking.speaking, gaze: this.lookAt(guest, target), side: 1 });
    ctx.restore();
  }

  renderHero(ctx) {
    const { hero } = this.stage;
    const { x, y, stride } = this.hero;
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(stride)) * 4);
    ctx.scale(MEMORY_RULES.scale, MEMORY_RULES.scale);
    ctx.fillStyle = 'rgba(8, 6, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, hero.radius * 0.85, hero.radius, hero.radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    hero.aimAngle = Math.atan2(NIGHT.fire.y - y, NIGHT.fire.x - x);
    hero.render(ctx, this.time);
    ctx.restore();
  }

  renderUnder(ctx) {
    const { portal, fire } = NIGHT;
    GlowDisc.render(ctx, portal.x, portal.y, portal.radius * (3.6 + Math.sin(this.time * 1.3) * 0.3), portal.color, 0.5);
    ctx.save();
    ctx.strokeStyle = portal.color;
    ctx.lineWidth = 5;
    ctx.fillStyle = '#1a1038';
    ctx.beginPath();
    ctx.ellipse(portal.x, portal.y, portal.radius * 0.8, portal.radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(fire.x, fire.y);
    ctx.scale(1.4, 1.4);
    CampRenderer.fire(ctx, { x: 0, y: 0 }, this.time, true);
    ctx.restore();
  }

  renderOver(ctx) {
    const { portal } = NIGHT;
    const asleep = this.phase === 'sleep';
    const look = asleep ? { x: 1, y: -0.6 } : { x: Math.cos(this.time * 0.5), y: 0 };
    if (this.stage.snowIsHere) CompanionRenderer.render(ctx, { x: this.snow.x, y: this.snow.y + Math.sin(this.time * COMPANION.follow.bob.rate) * 3, time: this.time, scale: 1.25, face: asleep && portal ? 'open' : 'happy', look, form: this.stage.form });
    if (this.flower && this.flower.age < 3) {
      const share = Easing.inOut(Easing.clamp01(this.flower.age / 1.2));
      ctx.save();
      ctx.globalAlpha = 1 - Easing.clamp01((this.flower.age - 2.3) / 0.7);
      FlowerRenderer.flower(ctx, this.flower.x + (this.hero.x - this.flower.x) * share, this.flower.y - 50 + (this.hero.y - this.flower.y) * share, 0.1, 1.5);
      ctx.restore();
    }
    if (!this.walking) return;
    this.guests.filter(({ heard }) => !heard).forEach((waiting) => this.renderMark(ctx, waiting));
    const guest = this.nearGuest;
    if (!guest) return;
    ctx.save();
    ctx.textAlign = 'center';
    OutlinedText.render(ctx, guest.spec.name, guest.x, guest.y - 58, 17);
    ctx.restore();
  }

  renderMark(ctx, { x, y }) {
    const { lift, size, bob, rate, color, edge, line } = NIGHT.mark;
    const top = y - lift + Math.sin(this.time * rate + x) * bob;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.lineJoin = 'round';
    ThemePanel.gem(ctx, x, top, size);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  renderScreen(ctx) {
    super.renderScreen(ctx);
    this.box?.render(ctx);
  }

  renderWeather(ctx) {
    if (this.phase === 'sleep') CinematicOverlay.renderFill(ctx, '#0a0718', 0.45 * Easing.clamp01(this.phaseAge / NIGHT.sleep));
  }
}

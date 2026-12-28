import { COMPANION } from '../data/companion.js';
import { CONFIG } from '../data/config.js';
import { BondSystem } from '../systems/BondSystem.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class CompanionBrain {
  constructor(body) {
    this.body = body;
    this.reset();
  }

  reset() {
    this.stillFor = 0;
    this.last = null;
    this.visit = null;
    this.visitIn = COMPANION.curious.every[0];
    this.pointIn = COMPANION.point.every / 2;
    this.pointing = null;
    this.hopIn = 0;
    this.laughIn = COMPANION.laugh.gap / 3;
    this.mood = 'follow';
    this.greetFor = 0;
    this.whimperIn = 0;
    this.side = -1;
  }

  greet() {
    this.greetFor = COMPANION.greet.time;
  }

  static threats({ enemies, player, staged = false }) {
    const { restlessStates } = CONFIG.audio.ambience;
    if (staged) return [];
    return enemies.filter((enemy) => enemy.alive && restlessStates.includes(enemy.state) && distance(enemy, player) < COMPANION.follow.far * 3.4);
  }

  decide(dt, world) {
    const { player } = world;
    this.watchPlayer(dt, world);
    for (const timer of ['hopIn', 'laughIn', 'greetFor', 'whimperIn']) this[timer] = Math.max(0, this[timer] - dt);
    const choice = this.choose(dt, world);
    if (choice.mood !== this.mood) this.enterMood(choice.mood, world);
    if (Math.abs(Math.cos(player.aimAngle)) > 0.25) this.side = Math.cos(player.aimAngle) > 0 ? -1 : 1;
    return choice;
  }

  enterMood(mood, world) {
    this.mood = mood;
    if (mood !== 'curious') this.visit = null;
    if (mood === 'hide' || mood === 'tremble') world.sound('snowWhimper', { at: this.body });
    if (mood === 'dread' && this.whimperIn === 0) {
      this.whimperIn = COMPANION.dread.whimper;
      world.sound('snowWhimper', { at: this.body });
    }
    if (mood === 'nap') world.sound('snowYawn', { at: this.body });
    if (mood === 'curious' || mood === 'point') world.sound('snowChirp', { at: this.body });
    if (mood === 'rest') world.sound('snowHum', { at: this.body });
  }

  watchPlayer(dt, world) {
    const { player } = world;
    const { defends, dodges } = player.counters;
    const now = { x: player.x, y: player.y, saves: defends + dodges.red + dodges.gold, level: player.level, player };
    const before = this.last?.player === player ? this.last : now;
    this.stillFor = distance(now, before) > 40 * dt || player.heavy.charging ? 0 : this.stillFor + dt;
    if (now.saves > before.saves && this.hopIn === 0) {
      this.hopIn = COMPANION.hop.gap;
      this.body.hop();
      world.effects.sparks(this.body.x, this.body.y, COMPANION.colors.glow, COMPANION.hop.sparks);
      world.sound('snowTrill', { at: this.body });
    }
    if (now.level > before.level) this.cheer(world);
    this.last = now;
  }

  cheer(world) {
    this.body.spin();
    if (!this.laugh(world)) world.sound('snowTrill', { at: this.body });
  }

  laugh(world) {
    if (this.laughIn > 0) return false;
    this.laughIn = COMPANION.laugh.gap;
    this.body.laugh();
    world.sound('snowLaugh', { at: this.body });
    return true;
  }

  beside(player, back, lift, extra = {}) {
    return { x: player.x + this.side * back, y: player.y - lift, ...extra };
  }

  choose(dt, world) {
    const { player } = world;
    if (world.dying) return { mood: 'fallen', x: player.x + COMPANION.fallen.x, y: player.y + COMPANION.fallen.y, ease: COMPANION.fallen.ease, face: 'sad', look: player, still: true };
    const mourned = world.mourned?.();
    if (mourned) return this.mourn(player, mourned);
    const threats = CompanionBrain.threats(world);
    const dread = world.dread?.();
    if (dread && (dread.close || threats.length === 0)) return { ...dread.pose, mood: 'dread', face: 'wide', still: true };
    if (threats.length > 0) return this.takeCover(player, threats);
    if (this.greetFor > 0) return { mood: 'greet', x: player.x, y: player.y - COMPANION.greet.lift, look: player, face: this.greetFor > COMPANION.greet.time / 2 ? 'sad' : 'happy' };
    if (player.hp <= player.maxHp * COMPANION.droop.below) return this.beside(player, COMPANION.droop.back, COMPANION.droop.lift, { mood: 'droop', face: 'sad', look: player });
    const { campfire } = world;
    if (campfire?.sitting) return { mood: 'rest', x: campfire.x + COMPANION.rest.x, y: campfire.y + COMPANION.rest.y, face: 'closed', look: campfire, still: true, squash: 0.12, ease: 3 };
    const legend = world.enemies.find((enemy) => enemy.alive && enemy.tierId === 'legend' && distance(enemy, player) < COMPANION.hide.legend);
    if (legend) return this.hideFrom(player, legend);
    const gate = world.frightening?.().find((spot) => distance(spot, player) < COMPANION.gate.near);
    if (gate) return this.beside(player, COMPANION.follow.back, COMPANION.follow.lift, { mood: 'tremble', face: 'wide', look: gate, shake: COMPANION.gate.shake });
    return this.wander(dt, world);
  }

  mourn(player, target) {
    const { ahead, lift } = COMPANION.sad;
    const gap = Math.max(1, distance(player, target));
    return { mood: 'sad', x: player.x + ((target.x - player.x) / gap) * ahead + 20, y: player.y + ((target.y - player.y) / gap) * ahead - lift, ease: 1.6, face: 'sad', look: { x: target.x, y: target.y + 200 } };
  }

  takeCover(player, threats) {
    const { back, lift, ease, opacity } = COMPANION.combat;
    const near = threats.reduce((best, enemy) => (distance(enemy, player) < distance(best, player) ? enemy : best));
    const gap = Math.max(1, distance(near, player));
    return { mood: 'combat', x: player.x - ((near.x - player.x) / gap) * back, y: player.y - ((near.y - player.y) / gap) * back - lift, ease, opacity, look: near };
  }

  hideFrom(player, legend) {
    const { back, lift } = COMPANION.hide;
    const gap = Math.max(1, distance(legend, player));
    return { mood: 'hide', x: player.x - ((legend.x - player.x) / gap) * back, y: player.y - ((legend.y - player.y) / gap) * back - lift, face: 'wide', look: legend, shake: COMPANION.gate.shake };
  }

  wander(dt, world) {
    const { player } = world;
    const { nap, follow } = COMPANION;
    if (this.stillFor >= nap.after) return this.sleep(player);
    const pointed = this.point(dt, world);
    if (pointed) return pointed;
    return this.explore(dt, world) ?? this.beside(player, follow.back, follow.lift, { mood: 'follow', look: { x: player.x + Math.cos(player.aimAngle) * 200, y: player.y + Math.sin(player.aimAngle) * 200 } });
  }

  sleep(player) {
    const { nap } = COMPANION;
    const yawning = this.stillFor < nap.after + nap.yawn;
    return { mood: 'nap', x: player.x + this.side * -nap.x, y: player.y + nap.y, face: 'closed', still: true, squash: yawning ? -0.14 : 0.1, look: player, ease: 3 };
  }

  point(dt, world) {
    const { every, time, lean } = COMPANION.point;
    const { player } = world;
    if (this.pointing) {
      this.pointing.left -= dt;
      if (this.pointing.left <= 0) this.pointing = null;
    } else {
      this.pointIn -= dt;
      if (this.pointIn > 0) return null;
      this.pointIn = every;
      const range = BondSystem.pointRange(world.game.run);
      const target = (world.hiddenPlaces?.() ?? []).map((place) => ({ place, gap: distance(place, player) })).filter(({ gap }) => gap <= range).sort((a, b) => a.gap - b.gap)[0];
      if (target) this.pointing = { place: target.place, left: time };
    }
    if (!this.pointing) return null;
    const { place } = this.pointing;
    const gap = Math.max(1, distance(place, player));
    return { mood: 'point', x: player.x + ((place.x - player.x) / gap) * lean, y: player.y + ((place.y - player.y) / gap) * lean - 12, look: place, ease: 6 };
  }

  explore(dt, world) {
    const { every, stay, speed, reach, spot } = COMPANION.curious;
    const { random } = this.body;
    const { player } = world;
    if (this.visit) {
      this.visit.left -= dt;
      if (this.visit.left <= 0 || distance(this.visit, player) > reach * 1.4) {
        this.visit = null;
        this.visitIn = random.range(...every);
        if (random.next() < COMPANION.laugh.chance) this.laugh(world);
        return null;
      }
      return { mood: 'curious', x: this.visit.x, y: this.visit.y - 22, look: this.visit, ease: speed };
    }
    this.visitIn -= dt;
    if (this.visitIn > 0) return null;
    const near = (world.curiosities?.() ?? []).filter((point) => distance(point, player) < reach);
    const angle = random.range(0, Math.PI * 2);
    const away = random.range(...spot);
    const { x, y } = near.length ? random.pick(near) : { x: player.x + Math.cos(angle) * away, y: player.y + Math.sin(angle) * away };
    this.visit = { x, y, left: stay };
    return null;
  }
}

import { SeededRandom } from '../../render/SeededRandom.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { Shatter } from './Shatter.js';
import { Track } from './Track.js';

const TAU = Math.PI * 2;

export class StitchedFloor {
  constructor(spot, worlds, picture, version) {
    this.x = spot.x;
    this.y = spot.y;
    this.age = 0;
    this.version = version;
    this.settings = FLOOR[version];
    this.room = picture;
    this.grounds = [worlds.meadowGround, worlds.amberGround];
    this.pieces = this.breakUp(new SeededRandom(FLOOR.seed));
    this.rocks = this.throwRocks(new SeededRandom(FLOOR.seed + 1));
    this.picture = this.paint();
    this.baked = false;
  }

  update(realDt) {
    this.age += realDt;
  }

  bake() {
    const ctx = this.picture.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, this.picture.width / 2, this.picture.height / 2);
    this.renderCracks(ctx, 0);
    ctx.restore();
    this.baked = true;
  }

  breakUp(random) {
    const { count, reach, swapped } = this.settings;
    const sites = [];
    while (sites.length < count) {
      const angle = random.range(0, TAU);
      const far = reach * 1.5 * random.next() ** 0.66;
      const site = { x: Math.cos(angle) * far, y: Math.sin(angle) * far * 0.86 };
      const room = reach * (0.07 + 0.1 * (far / reach));
      if (sites.every(({ x, y }) => Math.hypot(x - site.x, y - site.y) > room)) sites.push(site);
    }
    return Shatter.cells(Shatter.circle(reach * 1.7, 40), sites).map(({ site, points }) => {
      const center = Shatter.center(points);
      const far = Math.hypot(site.x, site.y) / reach;
      return { points, center, far, world: far < 1 && random.next() < swapped ? random.int(0, 1) : null, tone: random.range(0, 0.22) * (1 - far * 0.6), drop: { x: random.range(-3, 3), y: random.range(-2, 4) }, turn: random.range(-0.05, 0.05), from: { x: random.range(0, 500), y: random.range(0, 260) } };
    }).filter(({ far }) => far < 1);
  }

  throwRocks(random) {
    return Array.from({ length: FLOOR.rocks }, () => ({ angle: random.range(0, TAU), reach: random.range(60, 330), height: random.range(40, 190), size: random.range(4, 15), spin: random.range(-9, 9), time: random.range(0.5, 1), color: random.pick(FLOOR.rockColors) }));
  }

  paint() {
    const { reach } = this.settings;
    const size = reach * 2.4;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.lineJoin = 'round';
    for (const { points, center, world, tone, drop, turn, from, far } of this.pieces) {
      ctx.save();
      ctx.translate(center.x + drop.x, center.y + drop.y);
      ctx.rotate(turn);
      ctx.translate(-center.x, -center.y);
      ctx.save();
      ctx.translate(0, FLOOR.depth);
      ctx.beginPath();
      Shatter.trace(ctx, points);
      ctx.fillStyle = FLOOR.edge;
      ctx.globalAlpha = 1 - far * 0.7;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      Shatter.trace(ctx, points);
      ctx.save();
      ctx.clip();
      if (world === null) ctx.drawImage(this.room, -this.x, -this.y);
      else ctx.drawImage(this.grounds[world], -reach - from.x, -reach - from.y);
      ctx.fillStyle = FLOOR.shade;
      ctx.globalAlpha = tone;
      ctx.fillRect(-reach * 2, -reach * 2, reach * 4, reach * 4);
      ctx.restore();
      ctx.restore();
    }
    return canvas;
  }

  trace(ctx) {
    ctx.beginPath();
    this.pieces.forEach(({ points }) => Shatter.trace(ctx, points));
  }

  render(ctx) {
    const { age, picture } = this;
    if (!this.baked && age >= FLOOR.cool) this.bake();
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.drawImage(picture, -picture.width / 2, -picture.height / 2);
    if (!this.baked) this.renderCracks(ctx, 1 - Track.smooth(age, 0.1, FLOOR.cool));
    ctx.restore();
    this.renderImpact(ctx);
  }

  renderCracks(ctx, cool) {
    ctx.save();
    ctx.lineJoin = 'round';
    this.trace(ctx);
    ctx.strokeStyle = FLOOR.crack;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    [[FLOOR.glow, 14, 0.05 + 0.45 * cool], [FLOOR.glow, 5, 0.16 + 0.8 * cool], [FLOOR.core, 1.6, 0.1 + 0.9 * cool]].forEach(([color, width, opacity]) => {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (0.7 + 0.5 * cool);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderImpact(ctx) {
    const { age } = this;
    if (age >= FLOOR.settle) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    [[0, 520, 26, FLOOR.core], [0.08, 400, 14, FLOOR.glow]].forEach(([late, reach, width, color]) => {
      const share = Track.ramp(age, late, late + 0.6);
      if (share <= 0 || share >= 1) return;
      ctx.globalAlpha = 1 - share;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (1 - share) + 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, reach * (1 - (1 - share) ** 3), reach * 0.8 * (1 - (1 - share) ** 3), 0, 0, TAU);
      ctx.stroke();
    });
    for (const rock of this.rocks) {
      const share = Math.min(1, age / rock.time);
      const fade = 1 - Track.ramp(age, 0.9, FLOOR.settle);
      const far = rock.reach * (1 - (1 - share) ** 2);
      const lift = rock.height * 4 * share * (1 - share);
      const x = Math.cos(rock.angle) * far;
      const y = Math.sin(rock.angle) * far * 0.82;
      ctx.globalAlpha = 0.3 * fade;
      ctx.fillStyle = '#05020f';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, rock.size, rock.size * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = fade;
      ctx.fillStyle = rock.color;
      ctx.strokeStyle = '#160b2a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let corner = 0; corner < 5; corner++) {
        const turn = rock.spin * share + (corner / 5) * TAU;
        const wide = rock.size * (corner % 2 ? 0.75 : 1.05);
        ctx.lineTo(x + Math.cos(turn) * wide, y - lift + Math.sin(turn) * wide * 0.85);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

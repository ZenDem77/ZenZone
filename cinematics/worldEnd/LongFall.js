import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { INK } from '../../data/worldEnd/ink.js';
import { ZEN_ULTIMATE } from '../../data/zenUltimate.js';
import { Track } from './Track.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const TAU = Math.PI * 2;

export class LongFall {
  constructor(scene) {
    this.scene = scene;
    const random = new SeededRandom(FLAT.seeds.debris);
    const plates = [...scene.meadow.plates.map((plate) => [scene.meadow, plate]), ...scene.amber.plates.map((plate) => [scene.amber, plate])].filter(([, plate]) => plate.size > 0.08 && plate.size < 0.3);
    this.debris = Array.from({ length: 58 }, (_, index) => {
      const [world, plate] = plates[(index * 7) % plates.length];
      return { world, plate, angle: random.range(0, TAU), reach: random.range(0.5, 1.25), speed: random.range(0.7, 1.5), turn: random.range(-3, 3), scale: random.range(0.5, 1.3) };
    });
    this.lines = Array.from({ length: 110 }, () => ({ angle: random.range(0, TAU), phase: random.next(), length: random.range(0.12, 0.5), width: random.range(1, 5), tone: random.int(0, 2) }));
  }

  render(ctx, time) {
    const { light, boom, land } = this.scene.beats;
    const { parried } = this.scene;
    const colors = this.colors();
    const fall = Track.ramp(time, boom, land);
    const { x, y } = ZEN_ULTIMATE.spots.player;
    const spot = { x, y: Track.at([[boom, y - FLAT.drop, 'smooth'], [land, y]], time) };
    ctx.fillStyle = '#05020f';
    ScreenFit.fill(ctx, -ScreenFit.side);
    if (time >= boom) {
      this.scene.space.render(ctx, time, { zoom: 1.6 });
      this.renderRoom(ctx, spot, fall);
      this.renderWave(ctx, spot, time - boom, colors);
      this.renderDebris(ctx, spot, time - boom, fall);
      this.renderLines(ctx, spot, time, colors, parried ? 0.55 : 1, fall);
      this.renderHero(ctx, spot, fall, time, colors);
    }
    const glare = time < boom ? Track.ramp(time, light, light + 0.05) : 1 - Track.smooth(time, boom, boom + 0.55);
    this.renderGlare(ctx, spot, Comfort.flash(glare), time < boom ? Track.ramp(time, light, boom) : 1, colors);
    this.renderLanding(ctx, Track.smooth(time, land - 0.1, land));
  }

  renderLanding(ctx, share) {
    if (share <= 0) return;
    ctx.save();
    ctx.fillStyle = this.colors().core;
    ctx.globalAlpha = Comfort.flash(share * 0.85);
    ScreenFit.fill(ctx, -ScreenFit.side);
    ctx.restore();
  }

  colors() {
    const { parried, ink } = this.scene;
    const { mid, glow, vivid } = ink.painter.heldColors;
    return parried ? { core: '#ffffff', mid, deep: glow, vivid } : { core: '#fbf6ff', mid: '#b58cff', deep: '#5a2bd0', vivid: INK.colors.vivid };
  }

  renderGlare(ctx, { x, y }, strength, share, colors) {
    if (strength <= 0) return;
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.fillStyle = colors.core;
    ScreenFit.fill(ctx, -ScreenFit.side);
    const rim = ctx.createRadialGradient(x, y, 260 + 300 * share, x, y, 900);
    rim.addColorStop(0, `${colors.mid}00`);
    rim.addColorStop(1, colors.mid);
    ctx.globalAlpha = strength * 0.55;
    ctx.fillStyle = rim;
    ScreenFit.fill(ctx, -ScreenFit.side);
    ctx.restore();
  }

  renderRoom(ctx, spot, fall) {
    const { picture } = this.scene;
    const { player } = ZEN_ULTIMATE.spots;
    const scale = Track.at([[0, 0.035, 'in'], [1, 1]], fall ** 0.8);
    const turn = (1 - fall) ** 2 * -1.1;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - fall;
    const glow = ctx.createRadialGradient(0, -180, 0, 0, -180, 1500);
    glow.addColorStop(0, '#8a5cff');
    glow.addColorStop(1, '#8a5cff00');
    ctx.fillStyle = glow;
    ctx.fillRect(-1500, -1680, 3000, 3000);
    ctx.restore();
    ctx.fillStyle = '#efe8ff';
    ctx.globalAlpha = 1 - fall ** 3;
    ctx.fillRect(-player.x - 32, -player.y - 32, picture.width + 64, picture.height + 64);
    ctx.globalAlpha = 1;
    ctx.drawImage(picture, -player.x, -player.y);
    ctx.restore();
  }

  renderWave(ctx, { x, y }, age, colors) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[0, 1, 46], [0.12, 0.8, 22], [0.3, 0.62, 12]].forEach(([late, strength, width], index) => {
      const share = (age - late) / 0.75;
      if (share <= 0 || share >= 1) return;
      const reach = 1000 * (1 - (1 - share) ** 2.4);
      ctx.globalAlpha = (1 - share) * strength;
      ctx.strokeStyle = index ? colors.vivid : colors.deep;
      ctx.lineWidth = width * 2.4 * (1 - share * 0.6);
      ctx.beginPath();
      ctx.arc(x, y, reach, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = index ? colors.vivid : colors.core;
      ctx.lineWidth = width * (1 - share * 0.6);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderDebris(ctx, { x, y }, age, fall) {
    for (const bit of this.debris) {
      const near = (age * bit.speed * 0.9 + bit.reach * 0.7) % 1.5;
      const reach = 120 + 980 * near ** 1.7;
      const size = 150 * bit.scale * (0.25 + near) * (1 - fall ** 4);
      if (size < 4) continue;
      const { world, plate } = bit;
      const radius = size / plate.size / 2;
      ctx.save();
      ctx.translate(x + Math.cos(bit.angle) * reach, y + Math.sin(bit.angle) * reach);
      ctx.rotate(bit.turn * age + bit.angle);
      ctx.globalAlpha = Math.min(1, near * 6) * (1 - fall ** 5);
      ctx.beginPath();
      world.place(ctx, 0, size * 0.12, radius, plate.points);
      ctx.fillStyle = FLAT.plates.edge;
      ctx.fill();
      ctx.strokeStyle = '#ff8a3c';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      world.place(ctx, 0, 0, radius, plate.points);
      ctx.save();
      ctx.clip();
      ctx.drawImage(world.disc, (-plate.center.x - 1) * radius, (-plate.center.y - 1) * radius, radius * 2, radius * 2);
      ctx.restore();
      ctx.strokeStyle = FLAT.palette.ink;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderLines(ctx, { x, y }, time, colors, strength, fall) {
    const tones = [colors.core, colors.mid, this.scene.parried ? colors.mid : '#ffb067'];
    ctx.save();
    ctx.lineCap = 'round';
    for (const line of this.lines) {
      const life = (time * 1.7 + line.phase) % 1;
      const from = 90 + 900 * life ** 1.5;
      const long = 900 * line.length * (0.2 + life);
      ctx.globalAlpha = Math.sin(life * Math.PI) * 0.8 * strength * (1 - fall ** 6);
      ctx.strokeStyle = tones[line.tone];
      ctx.lineWidth = line.width * (0.4 + life);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(line.angle) * from, y + Math.sin(line.angle) * from);
      ctx.lineTo(x + Math.cos(line.angle) * (from + long), y + Math.sin(line.angle) * (from + long));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderHero(ctx, { x, y }, fall, time, colors) {
    const { hero, parried } = this.scene;
    const scale = 1 + 1.5 * (1 - fall) ** 1.4;
    const heat = Math.sin(Math.min(1, fall * 1.15) * Math.PI) ** 0.5;
    const spin = parried ? 0 : (1 - fall) ** 2 * 4.2;
    this.renderFlame(ctx, x, y, hero.radius * scale, time, heat * (parried ? 0.5 : 1), parried ? [colors.deep, colors.mid, colors.core] : ['#a3201a', '#ff7a2e', '#ffe3a0']);
    hero.render(ctx, x, y, scale, { time, angle: -Math.PI / 2 + spin });
  }

  renderFlame(ctx, x, y, radius, time, heat, colors) {
    if (heat <= 0) return;
    ctx.save();
    colors.forEach((color, layer) => {
      const reach = radius * (4.6 - layer * 1.25) * (0.6 + 0.5 * heat);
      ctx.globalAlpha = heat * (0.75 + layer * 0.12);
      ctx.fillStyle = color;
      ctx.beginPath();
      const tips = 17;
      for (let index = 0; index <= tips * 2; index++) {
        const angle = (index / (tips * 2)) * TAU + time * (layer % 2 ? 1.6 : -1.2);
        const flick = 0.75 + 0.35 * Math.sin(time * 27 + index * 5.3 + layer) + 0.2 * Math.sin(time * 41 + index * 2.1);
        const far = index % 2 ? reach * flick * (0.72 + 0.4 * Math.abs(Math.sin(index * 1.9))) : radius * (1.1 + 0.35 * (2 - layer));
        ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
      }
      ctx.fill();
    });
    ctx.restore();
  }
}

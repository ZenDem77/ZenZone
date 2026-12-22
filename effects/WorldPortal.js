import { CONFIG } from '../data/config.js';
import { GlowDisc } from './GlowDisc.js';

const TAU = Math.PI * 2;

export class WorldPortal {
  static get settings() {
    return CONFIG.worldPortal;
  }

  static spot(room) {
    return { x: room.width / 2, y: room.height - WorldPortal.settings.fromBottom };
  }

  static render(ctx, spot, opening, time, theme) {
    if (opening <= 0) return;
    const { radius } = WorldPortal.settings;
    const colors = WorldPortal.settings.themes[theme];
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.scale(opening, opening);
    WorldPortal.renderPool(ctx, radius, colors);
    WorldPortal.renderRunes(ctx, radius, colors, time);
    ctx.save();
    WorldPortal.traceRim(ctx, radius, time);
    ctx.clip();
    WorldPortal.renderVortex(ctx, radius, colors, time);
    ctx.restore();
    WorldPortal.renderRim(ctx, radius, colors, time);
    WorldPortal.renderMotes(ctx, radius, colors, time);
    ctx.restore();
  }

  static renderPool(ctx, radius, { glow }) {
    const { reach, opacity } = WorldPortal.settings.pool;
    GlowDisc.render(ctx, 0, 0, radius * reach, glow, opacity);
  }

  static traceRim(ctx, radius, time) {
    const { points, amount, rate } = WorldPortal.settings.ripple;
    ctx.beginPath();
    for (let index = 0; index < points; index++) {
      const angle = (index / points) * TAU;
      const wave = Math.sin(angle * 5 + time * rate) + Math.sin(angle * 3 - time * rate * 0.7);
      const reach = radius * (1 + wave * amount);
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    ctx.closePath();
  }

  static renderVortex(ctx, radius, { core, middle, deep, arm }, time) {
    const { arms, layers } = WorldPortal.settings;
    const reach = radius * 1.1;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    gradient.addColorStop(0, core);
    gradient.addColorStop(0.3, middle);
    gradient.addColorStop(1, deep);
    ctx.fillStyle = gradient;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.fillStyle = arm;
    for (const layer of layers) {
      ctx.globalAlpha = layer.opacity;
      for (let index = 0; index < arms; index++) {
        WorldPortal.traceArm(ctx, reach, (index / arms) * TAU + layer.offset - time * layer.spin, layer);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    GlowDisc.render(ctx, 0, 0, radius * WorldPortal.settings.coreSize, core, 1);
  }

  static traceArm(ctx, reach, angle, { twist, width }) {
    const { armSteps } = WorldPortal.settings;
    const point = (share, offset) => {
      const turn = angle - twist * Math.sqrt(share) + offset;
      ctx.lineTo(Math.cos(turn) * reach * share, Math.sin(turn) * reach * share);
    };
    ctx.beginPath();
    for (let step = 0; step <= armSteps; step++) point(step / armSteps, 0);
    for (let step = armSteps; step >= 0; step--) point(step / armSteps, width * (step / armSteps));
    ctx.closePath();
  }

  static renderRim(ctx, radius, { rim, glow, core }, time) {
    const { width, blur, coreWidth } = WorldPortal.settings.rim;
    ctx.save();
    WorldPortal.traceRim(ctx, radius, time);
    ctx.shadowColor = glow;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = rim;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = core;
    ctx.lineWidth = coreWidth;
    ctx.stroke();
    ctx.restore();
  }

  static renderRunes(ctx, radius, { rim }, time) {
    const { count, reach, size, spin, opacity, width } = WorldPortal.settings.runes;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.rotate(time * spin);
    ctx.strokeStyle = rim;
    ctx.fillStyle = rim;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius * reach, 0, TAU);
    ctx.stroke();
    for (let index = 0; index < count; index++) {
      ctx.save();
      ctx.rotate((index / count) * TAU);
      ctx.translate(radius * reach, 0);
      ctx.beginPath();
      const long = index % 2 ? size * 0.6 : size;
      ctx.moveTo(long, 0);
      ctx.lineTo(0, long * 0.55);
      ctx.lineTo(-long, 0);
      ctx.lineTo(0, -long * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  static renderMotes(ctx, radius, { mote }, time) {
    const { count, from, period, turns, size } = WorldPortal.settings.motes;
    ctx.save();
    ctx.fillStyle = mote;
    for (let index = 0; index < count; index++) {
      const progress = (time / period + (index * 0.618) % 1) % 1;
      const angle = index * 2.4 - turns * TAU * progress * progress;
      const reach = radius * from * (1 - progress);
      ctx.globalAlpha = Math.sin(progress * Math.PI);
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * reach, Math.sin(angle) * reach, size * (1.2 - progress * 0.7), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  static renderSeal(ctx, spot, time, opacity) {
    if (opacity <= 0) return;
    const { radius, seal, themes } = WorldPortal.settings;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.globalAlpha *= opacity * (seal.opacity + seal.pulse * Math.sin(time * seal.rate));
    WorldPortal.renderRunes(ctx, radius * seal.size, themes.arrive, time * seal.spin);
    ctx.strokeStyle = themes.arrive.rim;
    ctx.lineWidth = seal.width;
    ctx.rotate(-time * seal.spin * WorldPortal.settings.runes.spin);
    for (const turn of [0, Math.PI / 4]) {
      ctx.beginPath();
      for (let corner = 0; corner < 4; corner++) {
        const angle = turn + (corner / 4) * TAU;
        ctx.lineTo(Math.cos(angle) * radius * seal.size, Math.sin(angle) * radius * seal.size);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  static renderTraveler(ctx, player, presence, clock, theme) {
    if (presence <= 0) return;
    const { turn, glowReach } = WorldPortal.settings.traveler;
    ctx.save();
    if (presence < 1) {
      ctx.translate(player.x, player.y);
      ctx.rotate((1 - presence) * turn);
      ctx.scale(presence, presence);
      ctx.translate(-player.x, -player.y);
    }
    player.render(ctx, clock);
    ctx.restore();
    GlowDisc.render(ctx, player.x, player.y, player.radius * glowReach, WorldPortal.settings.themes[theme].core, 1 - presence);
  }
}

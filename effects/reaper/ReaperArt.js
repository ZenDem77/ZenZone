import { CONFIG } from '../../data/config.js';
import { SCYTHE_HOOK } from '../../data/reaper/combat.js';
import { BLOOD_GROUND, BLOOD_SPRAY, DRINK_ART, REAPER_COLORS, REAPER_ECHO, REAPER_LINES, REAPER_SLASHES, WOUND_ART } from '../../data/reaper/slashes.js';
import { WoundSystem } from '../../systems/WoundSystem.js';
import { KatanaArt } from '../katana/KatanaArt.js';
import { LineCut } from '../katana/LineCut.js';
import { SlashCut } from '../katana/SlashCut.js';
import { BloodGround } from './BloodGround.js';
import { BloodSpikes } from './BloodSpikes.js';
import { BloodSpray } from './BloodSpray.js';
import { DrinkScar } from './DrinkScar.js';
import { ReaperGhost } from './ReaperGhost.js';
import { VanishSmear } from './VanishSmear.js';

const DEGREES = Math.PI / 180;

export class ReaperArt {
  static shape(move, wild) {
    return (wild && REAPER_SLASHES[`wild${move[0].toUpperCase()}${move.slice(1)}`]) || REAPER_SLASHES[move];
  }

  static lead(move) {
    return REAPER_SLASHES[move].lead;
  }

  static slash(player, { move, reach, arcDegrees, wild }, angle, world) {
    const shape = ReaperArt.shape(move, wild);
    const far = player.radius + reach;
    const seed = KatanaArt.seed();
    const place = { x: player.x, y: player.y, angle, shape, anchor: player };
    if (wild) {
      const { wait, reach: longer, strength, turn } = REAPER_ECHO;
      world.effects.add(new SlashCut({ ...place, angle: angle - Math.sign(shape.sweep[1] - shape.sweep[0]) * turn, reach: far * longer, seed: seed + 7, wait, strength, colors: REAPER_COLORS.blood }));
    }
    world.effects.add(new SlashCut({ ...place, reach: far, seed, colors: REAPER_COLORS.bone }));
    KatanaArt.sweepGround(player, angle, far, arcDegrees * DEGREES * 0.5, world);
  }

  static spray(world, enemy, angle, settings) {
    BloodSpray.throw(world, { x: enemy.x, y: enemy.y, angle, radius: enemy.radius * 0.45 }, settings);
  }

  static mark(enemy, line, settings, colors, world, share = 1) {
    const reach = enemy.radius * settings.over * share;
    const [from, to] = [-1, 1].map((side) => ({ x: Math.cos(line) * reach * side, y: Math.sin(line) * reach * side }));
    world.effects.add(new LineCut({ from, to, anchor: enemy, settings, seed: KatanaArt.seed(), colors }));
  }

  static sliced(player, enemy, line, { main, heavy }, world) {
    ReaperArt.mark(enemy, line, heavy ? REAPER_LINES.heavy : REAPER_LINES.mark, REAPER_COLORS.drink, world, main ? 1 : 0.8);
    const kind = !enemy.alive ? 'death' : heavy ? 'heavy' : main ? 'normal' : 'side';
    ReaperArt.spray(world, enemy, Math.atan2(enemy.y - player.y, enemy.x - player.x), BLOOD_SPRAY[main || kind === 'death' ? kind : 'side']);
  }

  static openWound(player, enemy, world) {
    const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    ReaperArt.spray(world, enemy, angle + 0.5, BLOOD_SPRAY.wound);
    ReaperArt.spray(world, enemy, angle - 0.6, BLOOD_SPRAY.heavy);
  }

  static drip(enemy, world) {
    const { size } = BLOOD_GROUND;
    const angle = Math.random() * Math.PI * 2;
    const far = enemy.radius * Math.random() * 0.5;
    BloodGround.of(world.effects).land(enemy.x + Math.cos(angle) * far, enemy.y + Math.sin(angle) * far + enemy.radius * 0.4, size[0] + Math.random() * 2.4, angle);
  }

  static rush(player, from, to, world) {
    const { color, line } = DRINK_ART.ghost;
    for (let index = 0; index < 3; index++) {
      const share = index / 3;
      world.effects.add(new ReaperGhost(player, { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, life: 0.24, opacity: 0.22 + share * 0.3, wait: share * 0.1, color, line }));
    }
  }

  static vanish(player, { center }, world) {
    world.effects.add(new VanishSmear(player, center, player.radius));
    world.effects.gust(player.x, player.y, 60, 0.2);
  }

  static drinkCut({ player, center, area, wild, done, lines }, enemies, angle, last, world) {
    const { cut, ghost, shadow } = DRINK_ART;
    const reach = area * cut.reach * (last ? 1.1 : 0.8 + 0.2 * Math.sin(done * 2.1));
    const off = area * cut.off * Math.sin(done * 1.7);
    const middle = { x: center.x - Math.sin(angle) * off, y: center.y + Math.cos(angle) * off };
    const at = (side) => ({ x: middle.x + Math.cos(angle) * reach * side, y: middle.y + Math.sin(angle) * reach * side });
    lines.push([at(-1), at(1)]);
    const settings = last ? REAPER_LINES.drinkLast : REAPER_LINES.drink;
    world.effects.add(new LineCut({ from: at(-1), to: at(1), settings, seed: KatanaArt.seed(), colors: REAPER_COLORS.drink, dust: last ? 12 : 4 }));
    const { moves, ...look } = ghost;
    world.effects.add(new ReaperGhost(player, { ...look, ...at(0.62), facing: angle, move: moves[done % moves.length], drift: 40 }));
    if (wild) {
      const { count, ...dark } = shadow;
      for (let index = 1; index <= count; index++) {
        const turn = angle + (index * Math.PI * 2) / (count + 1);
        const spot = { x: center.x + Math.cos(turn) * area * 0.6, y: center.y + Math.sin(turn) * area * 0.6 };
        world.effects.add(new ReaperGhost(player, { ...dark, ...spot, facing: turn + Math.PI, move: moves[(done + index) % moves.length], drift: 60 }));
      }
    }
    for (const enemy of enemies.slice(0, 6)) ReaperArt.spray(world, enemy, angle, BLOOD_SPRAY.drink);
    world.effects.gust(center.x, center.y, area * 0.4, 0.1);
  }

  static drinkEnd(player, drink, world) {
    const enemies = drink.victims(world);
    const { center, wild, full, area } = drink;
    for (const enemy of enemies.slice(0, 7)) {
      ReaperArt.spray(world, enemy, 0, enemies.length > 3 ? BLOOD_SPRAY.wound : BLOOD_SPRAY.burst);
      if (full) ReaperArt.mark(enemy, Math.random() * Math.PI, REAPER_LINES.heavy, REAPER_COLORS.blood, world);
    }
    if (wild && full) world.effects.add(new BloodSpikes(center, area));
    if (full && world.deathEffects) {
      DrinkScar.leave(drink, KatanaArt.seed(), world);
      world.sound('drinkGround', { at: center });
    }
    const { color, line } = DRINK_ART.ghost;
    world.effects.add(new ReaperGhost(player, { life: 0.3, opacity: 0.4, color, line }));
  }

  static hook(player, { attacker, source, angle, perfect }, world) {
    const { shake, sparks, ring, stop, slow, zoom } = SCYTHE_HOOK;
    const kind = perfect ? 'perfect' : 'normal';
    const from = source.radius ? source : attacker;
    const meet = { x: (player.x + from.x) / 2, y: (player.y + from.y) / 2 };
    world.effects.fanSparks(meet.x, meet.y, angle, REAPER_COLORS.bone.silver, sparks);
    world.effects.ring(meet.x, meet.y, CONFIG.theme.telegraph.gold, ring);
    world.effects.add(new SlashCut({ x: player.x, y: player.y, angle, reach: player.radius + 100, shape: REAPER_SLASHES.hook, seed: KatanaArt.seed(), colors: REAPER_COLORS.bone }));
    world.sound('parry');
    world.sound(perfect ? 'scytheHookPerfect' : 'scytheHook');
    world.game.time.play([{ type: 'stop', duration: stop[kind] }, ...(perfect ? [{ type: 'slow', duration: slow.duration, factor: slow.factor }] : [])]);
    world.camera.zoomPunch(zoom[kind]);
    world.camera.shake(shake[kind]);
  }

  static renderWounds(ctx, enemies) {
    const { long, wide, turn, cross, ink, color, light, beat, fade } = WOUND_ART;
    ctx.save();
    ctx.lineCap = 'round';
    for (const enemy of enemies) {
      const pulse = 0.5 + 0.5 * Math.sin(enemy.time * beat);
      const left = Math.min(1, WoundSystem.left(enemy) / fade);
      const reach = enemy.radius * long * 0.5;
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      for (const [angle, size] of [[turn, 1], [turn + Math.PI * cross, 0.72]]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.globalAlpha = left;
        for (const [style, extra] of [[ink, 3], [color, 0], [light, -wide * 0.62 + pulse * 1.4]]) {
          const half = ((wide + extra) / 2) * size;
          if (half <= 0.2) continue;
          ctx.fillStyle = style;
          ctx.beginPath();
          ctx.moveTo(-reach * size - extra * 0.4, 0);
          ctx.quadraticCurveTo(0, -half * 2, reach * size + extra * 0.4, 0);
          ctx.quadraticCurveTo(0, half * 1.7, -reach * size - extra * 0.4, 0);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

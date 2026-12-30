import { DAGGER_BODY } from '../data/dagger/figure.js';
import { REAPER_BODY } from '../data/reaper/figure.js';
import { ChainLine } from '../entities/dagger/ChainLine.js';
import { DaggerBlades } from '../entities/dagger/DaggerBlades.js';
import { KatanaBlade } from '../entities/katana/KatanaBlade.js';
import { Scythe } from '../entities/reaper/Scythe.js';

const LYING = 0.35;
const DAGGERS = [{ x: -26, y: -9, angle: -0.42 }, { x: -20, y: 10, angle: 0.2 }];
const LOOSE = { x: -86, y: 6 };

export class LaidWeapon {
  static render(ctx, player, x, y, turn = LYING) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(5, 3, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (player.katana) LaidWeapon.katana(ctx, player);
    else if (player.scythe) LaidWeapon.scythe(ctx, player);
    else if (player.dagger) LaidWeapon.dagger(ctx, player);
    else if (player.staff) LaidWeapon.staff(ctx, player);
    else if (player.book) player.book.renderLaid(ctx, player.radius);
    else if (player.bow) LaidWeapon.bow(ctx, player);
    else LaidWeapon.sword(ctx, player);
    ctx.restore();
  }

  static sword(ctx, player) {
    const sword = player.sword;
    const { radius } = player;
    ctx.translate(-radius * 1.9, 0);
    sword.renderBlade(ctx, radius, player, false, null);
    sword.renderGuard(ctx, radius, false);
    sword.renderGrip(ctx, radius, false);
    sword.renderPommel(ctx, radius, false);
  }

  static katana(ctx, { katana: { blade } }) {
    ctx.translate((blade.handle.length - blade.sheath.length) / 2, 0);
    KatanaBlade.renderSheath(ctx, blade, { edge: -1 });
    KatanaBlade.render(ctx, blade, { edge: -1, shown: 0 });
  }

  static scythe(ctx, { scythe: { scythe } }) {
    ctx.translate(-(scythe.head + scythe.butt) / 2, 0);
    Scythe.render(ctx, scythe, { ink: REAPER_BODY.ink, edge: -1 });
  }

  static dagger(ctx, { dagger: { blade, cuff, chain } }) {
    const [from, to] = DAGGERS.map(({ x, y, angle }) => ({ x: x - Math.cos(angle) * 14, y: y - Math.sin(angle) * 14 }));
    ChainLine.along(ctx, ChainLine.curve(from, LOOSE, to), 11, 3.5, chain);
    DAGGERS.forEach((place) => DaggerBlades.render(ctx, { blade, cuff, chain, ink: DAGGER_BODY.ink }, place));
  }

  static staff(ctx, player) {
    player.staff.renderLaid(ctx, player.radius);
  }

  static bow(ctx, player) {
    player.bow.render(ctx, -14, 0, 0, 1e6);
  }
}

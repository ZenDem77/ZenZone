import { REAPER_BODY } from '../data/reaper/figure.js';
import { KatanaBlade } from '../entities/katana/KatanaBlade.js';
import { Scythe } from '../entities/reaper/Scythe.js';

const LYING = 0.35;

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

  static staff(ctx, player) {
    player.staff.renderLaid(ctx, player.radius);
  }

  static bow(ctx, player) {
    player.bow.render(ctx, -14, 0, 0, 1e6);
  }
}

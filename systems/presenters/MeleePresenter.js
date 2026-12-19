import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../CombatSystem.js';

export class MeleePresenter {
  constructor(state) {
    this.state = state;
  }

  handlers() {
    return {
      swordHit: ({ player, enemy }) => this.swordHit(player, enemy),
      meleeHeavyStrike: ({ player }) => this.heavyStrike(player),
      meleeHeavyHit: ({ player, enemy }) => this.heavyHit(player, enemy),
      meleeHeavyAfterimage: ({ player, x, y }) => this.state.effects.afterimage(x, y, player.radius, CONFIG.heavyAttack.color, player.classDef.heavy.dash.afterimages),
      parry: ({ player, clock }) => this.parry(player, clock),
      parrySkid: ({ player, x, y, angle }) => this.state.effects.skidSparks(x, y, angle, CONFIG.theme.telegraph.gold, player.skillConfig.push.sparks),
    };
  }

  swordHit(player, enemy) {
    const sparks = player.attackConfig.sword.hitSparks;
    const direction = CombatSystem.directionBetween(enemy, player);
    this.state.effects.sparks(enemy.x + direction.x * enemy.radius, enemy.y + direction.y * enemy.radius, sparks.color, sparks);
  }

  heavyStrike(player) {
    const { swing } = player.classDef.heavy;
    const { shockwave } = swing;
    this.state.effects.ring(player.x, player.y, CONFIG.heavyAttack.color, {
      startRadius: shockwave.startRadius,
      endRadius: player.reach + shockwave.extraRadius,
      duration: shockwave.duration,
      lineWidth: shockwave.lineWidth,
    });
    this.state.camera.zoomPunch(swing.zoom);
    this.state.camera.shake(swing.shake);
  }

  heavyHit(player, enemy) {
    const { hit } = player.classDef.heavy.dash;
    const { color } = CONFIG.heavyAttack;
    this.state.effects.ring(enemy.x, enemy.y, color, hit.ring);
    this.state.effects.sparks(enemy.x, enemy.y, color, hit.sparks);
  }

  parry(player, clock) {
    const { spark } = player.attackConfig.sword.parry;
    const center = player.sword.center(player, clock);
    this.state.effects.sparks(center.x, center.y, spark.color, spark);
  }
}

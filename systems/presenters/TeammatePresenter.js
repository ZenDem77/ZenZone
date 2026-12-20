import { CONFIG } from '../../data/config.js';

export class TeammatePresenter {
  static personal = ['heavyImpact', 'defense', 'goldImpact', 'wallSlam', 'dashAvoid', 'playerStaggered', 'playerRecovered', 'knockbackScrape'];

  constructor(state) {
    this.state = state;
    this.handlers = {
      defense: ({ player }) => this.state.effects.burst(player.x, player.y, CONFIG.theme.telegraph.gold),
      goldImpact: ({ player }) => this.goldImpact(player),
      wallSlam: ({ player, direction }) => this.wallSlam(player, direction),
      dashAvoid: ({ player, attackType }) => this.dashAvoid(player, attackType),
    };
  }

  static isPersonal(type, data) {
    return TeammatePresenter.personal.includes(type) && Boolean(data?.player);
  }

  handle(type, data) {
    this.handlers[type]?.(data);
  }

  goldImpact(player) {
    const gold = CONFIG.theme.telegraph.gold;
    this.state.effects.burst(player.x, player.y, gold);
    this.state.effects.ring(player.x, player.y, gold, CONFIG.feel.goldImpact.shockwave);
  }

  wallSlam(player, direction) {
    const { wallSlam } = CONFIG.combat;
    const contactX = player.x + direction.x * player.radius;
    const contactY = player.y + direction.y * player.radius;
    this.state.effects.fanSparks(contactX, contactY, Math.atan2(-direction.y, -direction.x), CONFIG.theme.telegraph.gold, wallSlam.sparks);
  }

  dashAvoid(player, attackType) {
    if (attackType === 'normal') this.state.effects.afterimages(player);
    else this.state.effects.rimAfterimages(player, CONFIG.theme.telegraph[attackType]);
  }
}

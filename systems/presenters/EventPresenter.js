import { CONFIG } from '../../data/config.js';
import { VignetteEffect } from '../../effects/VignetteEffect.js';
import { StunStarBurst } from '../../effects/StunStarBurst.js';
import { StunIndicator } from '../../effects/StunIndicator.js';
import { GoldImpactEffect } from '../../effects/GoldImpactEffect.js';
import { ScreenFlashEffect } from '../../effects/ScreenFlashEffect.js';
import { MeleePresenter } from './MeleePresenter.js';
import { RangedPresenter } from './RangedPresenter.js';

export class EventPresenter {
  constructor(state) {
    this.state = state;
    this.impacts = new WeakMap();
    this.handlers = {
      ...this.ownHandlers(),
      ...new MeleePresenter(state).handlers(),
      ...new RangedPresenter(state).handlers(),
    };
  }

  handle(type, data) {
    this.handlers[type]?.(data);
  }

  ownHandlers() {
    return {
      sound: ({ name }) => this.state.sound(name),
      damage: (data) => this.state.damageNumbers.spawn({ ...data, player: this.state.player }),
      heavyImpact: ({ shake }) => shake && this.state.camera.shake(shake),
      defense: ({ player }) => this.defense(player),
      goldImpact: ({ player, direction, amount }) => this.goldImpact(player, direction, amount),
      playerStaggered: ({ player, duration }) => this.playerStaggered(player, duration),
      playerRecovered: ({ player }) => this.playerRecovered(player),
      knockbackLaunch: ({ x, y, angle }) => this.state.effects.fanSparks(x, y, angle, CONFIG.theme.telegraph.gold, CONFIG.combat.knockback.sparks),
      knockbackDust: ({ x, y, angle }) => this.state.effects.fanSparks(x, y, angle + Math.PI, CONFIG.combat.knockback.dust.color, CONFIG.combat.knockback.dust),
      knockbackScrape: ({ player, x, y }) => this.impacts.get(player)?.addScrapePoint(x, y),
      wallSlam: ({ player, direction }) => this.wallSlam(player, direction),
      dashAvoid: ({ player, attackType }) => this.dashAvoid(player, attackType),
      enemyDefeated: ({ enemy }) => this.enemyDefeated(enemy),
      enemyAfterimage: ({ enemy, settings }) => this.state.effects.afterimage(enemy.x, enemy.y, enemy.radius, enemy.tier.color, settings),
      legendExploded: (blast) => this.legendExploded(blast),
      splash: ({ x, y }) => this.state.waterEffects.splash(x, y),
      wake: ({ x, y }) => this.state.waterEffects.wake(x, y),
    };
  }

  defense(player) {
    this.state.effects.burst(player.x, player.y, CONFIG.theme.telegraph.gold);
    this.state.camera.zoomPunch(CONFIG.feel.zoom.defend);
    this.state.camera.shake();
  }

  goldImpact(player, direction, amount) {
    const { effects, camera } = this.state;
    const impact = CONFIG.feel.goldImpact;
    const gold = CONFIG.theme.telegraph.gold;
    this.impacts.set(player, effects.add(new GoldImpactEffect(player.x, player.y, player.radius, gold)));
    effects.ring(player.x, player.y, gold, impact.shockwave);
    effects.addScreen(new VignetteEffect(gold, impact.vignette));
    camera.shake(impact.shake);
    camera.kick(direction, impact.kick);
    camera.zoomPunch(impact.zoom);
    this.state.healthBar.impact((player.hp + amount) / player.maxHp, impact.hpBar);
  }

  playerStaggered(player, duration) {
    if (player.staggerType === 'red') this.state.effects.addScreen(new VignetteEffect(player.stunColor, CONFIG.combat.stun.onset.vignette));
    this.state.startStunLoop(duration);
  }

  playerRecovered(player) {
    const { pulse } = CONFIG.combat.staggerIndicator;
    this.state.effects.ring(player.x, player.y, pulse.color, pulse);
    const stars = StunIndicator.starPositions(player.x, player.y, player.radius, CONFIG.combat.stun.stars.count[player.staggerType], player.staggerDuration, player.staggerDuration);
    this.state.effects.add(new StunStarBurst(player.x, player.y, stars, player.stunColor));
    this.state.stopStunLoop();
    this.state.sound('stunRecover');
  }

  wallSlam(player, direction) {
    const { wallSlam } = CONFIG.combat;
    this.state.camera.shake(wallSlam.shake);
    const contactX = player.x + direction.x * player.radius;
    const contactY = player.y + direction.y * player.radius;
    this.state.effects.fanSparks(contactX, contactY, Math.atan2(-direction.y, -direction.x), CONFIG.theme.telegraph.gold, wallSlam.sparks);
    this.state.sound('hit');
  }

  dashAvoid(player, attackType) {
    const { effects, camera } = this.state;
    if (attackType === 'normal') {
      effects.afterimages(player);
      return;
    }
    const color = CONFIG.theme.telegraph[attackType];
    effects.rimAfterimages(player, color);
    effects.dodgeBurst(player.dashOrigin.x, player.dashOrigin.y, color);
    camera.zoomPunch(CONFIG.feel.zoom.dodge);
  }

  enemyDefeated(enemy) {
    this.state.sound('enemyDeath');
    this.state.deathEffects.spawn(enemy);
  }

  legendExploded({ enemy, x, y, radius }) {
    const settings = CONFIG.deathEffects.explosion;
    const { effects, camera } = this.state;
    this.state.deathEffects.explode(enemy, { x, y, radius });
    effects.addScreen(new ScreenFlashEffect(settings.screenFlash));
    effects.ring(x, y, settings.color, {
      startRadius: 0,
      endRadius: radius + settings.ring.extra,
      duration: settings.ring.duration,
      lineWidth: settings.ring.lineWidth,
    });
    camera.shake(settings.shake);
    camera.zoomPunch(settings.zoom);
  }
}

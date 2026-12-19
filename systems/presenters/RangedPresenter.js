import { CONFIG } from '../../data/config.js';
import { ScreenFlashEffect } from '../../effects/ScreenFlashEffect.js';
import { SpeedLinesEffect } from '../../effects/SpeedLinesEffect.js';
import { GlowLineEffect } from '../../effects/GlowLineEffect.js';
import { PierceText } from '../../effects/PierceText.js';

export class RangedPresenter {
  constructor(state) {
    this.state = state;
    this.glows = new WeakMap();
    this.pierceTexts = new WeakMap();
  }

  handlers() {
    return {
      bowHeavyLaunch: ({ player, angle, strength }) => this.heavyLaunch(player, angle, strength),
      evade: ({ player }) => this.state.effects.ghost(player.x, player.y, player.radius, player.classDef.color, player.skillConfig.slide.ghost),
      evadeAfterimage: ({ player, x, y }) => this.state.effects.ghost(x, y, player.radius, player.classDef.color, player.skillConfig.slide.afterimages),
      arrowHit: ({ arrow }) => this.state.effects.sparks(arrow.x, arrow.y, arrow.color, arrow.settings.hitSparks),
      heavyArrowTravel: ({ arrow }) => this.heavyArrowTravel(arrow),
      heavyArrowRing: ({ x, y, strength }) => this.heavyArrowRing(x, y, strength),
      heavyArrowEnd: ({ arrow }) => this.heavyArrowEnd(arrow),
      heavyArrowHit: ({ target, angle, power }) => this.heavyArrowHit(target, angle, power),
      arrowPierce: ({ arrow }) => this.arrowPierce(arrow),
    };
  }

  get arrowSettings() {
    return CONFIG.classHeavy.ranged.arrow;
  }

  heavyLaunch(player, angle, strength) {
    const { effects, camera } = this.state;
    const heavy = player.classDef.heavy;
    const { launch } = heavy;
    const muzzle = { x: player.x + Math.cos(angle) * player.bow.settings.radius, y: player.y + Math.sin(angle) * player.bow.settings.radius };
    effects.addScreen(new ScreenFlashEffect({ ...launch.flash, opacity: launch.flash.opacity * strength }));
    effects.ring(muzzle.x, muzzle.y, CONFIG.heavyAttack.color, { ...launch.ring, endRadius: launch.ring.startRadius + (launch.ring.endRadius - launch.ring.startRadius) * strength });
    const count = Math.max(launch.sparks.colors.length, Math.round(launch.sparks.count * strength));
    launch.sparks.colors.forEach((color, index) => {
      const share = Math.round(count / launch.sparks.colors.length) + (index === 0 ? count % launch.sparks.colors.length : 0);
      effects.fanSparks(muzzle.x, muzzle.y, angle, color, { ...launch.sparks, count: share });
    });
    effects.add(new SpeedLinesEffect(muzzle.x, muzzle.y, angle, heavy.range, launch.speedLines, strength));
    const back = { x: -Math.cos(angle), y: -Math.sin(angle) };
    camera.kick(back, { ...heavy.kick, distance: heavy.kick.distance * strength });
    camera.zoomPunch({ ...heavy.zoom, peak: 1 + (heavy.zoom.peak - 1) * strength });
  }

  heavyArrowTravel(arrow) {
    let glow = this.glows.get(arrow);
    if (!glow) {
      glow = this.state.effects.add(new GlowLineEffect(CONFIG.heavyAttack.color, this.arrowSettings.glowLine));
      glow.addPoint(arrow.origin.x, arrow.origin.y);
      this.glows.set(arrow, glow);
    }
    glow.addPoint(arrow.x, arrow.y);
  }

  heavyArrowRing(x, y, strength) {
    const { travelRing } = this.arrowSettings;
    this.state.effects.ring(x, y, CONFIG.heavyAttack.color, { ...travelRing, endRadius: travelRing.startRadius + (travelRing.endRadius - travelRing.startRadius) * strength });
  }

  heavyArrowEnd(arrow) {
    const glow = this.glows.get(arrow);
    glow?.addPoint(arrow.x, arrow.y);
    glow?.finish();
    const { end } = this.arrowSettings;
    const { strength } = arrow;
    this.state.effects.sparks(arrow.x, arrow.y, CONFIG.heavyAttack.color, { ...end.sparks, count: Math.max(1, Math.round(end.sparks.count * strength)) });
    this.state.effects.ring(arrow.x, arrow.y, CONFIG.heavyAttack.color, { ...end.ring, endRadius: end.ring.startRadius + (end.ring.endRadius - end.ring.startRadius) * strength });
  }

  heavyArrowHit(target, angle, power) {
    const { hit } = this.arrowSettings;
    const color = CONFIG.heavyAttack.color;
    this.state.effects.ring(target.x, target.y, color, { ...hit.ring, endRadius: hit.ring.startRadius + (hit.ring.endRadius - hit.ring.startRadius) * power });
    this.state.effects.fanSparks(target.x, target.y, angle, color, { ...hit.sparks, count: Math.max(1, Math.round(hit.sparks.count * power)) });
  }

  arrowPierce(arrow) {
    this.pierceTexts.get(arrow)?.dismiss();
    this.pierceTexts.set(arrow, this.state.effects.add(new PierceText(arrow.owner, arrow.pierced, this.arrowSettings.pierceText)));
  }
}

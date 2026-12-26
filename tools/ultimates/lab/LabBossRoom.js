import { Easing } from '../../../cinematics/Easing.js';
import { ZEN_ULTIMATE } from '../../../data/zenUltimate.js';
import { OmenArt } from '../../../render/zen/OmenArt.js';
import { BossRoomState } from '../../../states/BossRoomState.js';

export class LabBossRoom extends BossRoomState {
  constructor(game) {
    super(game);
    this.showsGuide = false;
    this.autosaves = false;
    this.omen = null;
    this.lead = null;
    this.held = false;
  }

  enter(params) {
    super.enter(params);
    this.intro.finish(true);
    this.barFillStart = -Infinity;
    this.arrange();
  }

  arrange() {
    this.worldEnd?.halt();
    this.lead?.stop();
    this.omen = null;
    this.held = false;
    this.resetCombat();
    this.settle();
  }

  settle() {
    const { player, boss } = this;
    const { spots } = ZEN_ULTIMATE;
    this.floor = null;
    player.resetMotion();
    Object.assign(player, spots.player, { hp: player.maxHp, aimAngle: -Math.PI / 2 });
    boss.dropSkills();
    Object.assign(boss, spots.zen, { hp: boss.maxHp, dormantUntil: Infinity, state: 'chasing', angle: Math.PI / 2, move: null });
    boss.ultimate.used = false;
    this.camera.follow(player, this.map);
  }

  pause() {}

  canOpenCharacterScreen() {
    return false;
  }

  warn({ score, version }, onReady) {
    this.arrange();
    this.lead = score.player(version, this.game.audio);
    this.sound('worldOmen', { at: this.boss });
    this.omen = { time: 0, onReady };
  }

  begin(set) {
    this.lead?.stop();
    this.holdFight();
    this.ultimateScene = set.open(this, this.boss.ultimate);
  }

  hold(held) {
    this.held = held;
    if (held) this.worldEnd?.halt();
  }

  seek(time) {
    const { worldEnd: scene } = this;
    const { decide, land } = scene.beats;
    this.hold(true);
    if (time < decide) Object.assign(scene, { result: null, pressedAt: null });
    if (time < land && scene.landed) {
      scene.landed = false;
      this.settle();
    }
    scene.time = Math.min(scene.duration, Math.max(0, time));
    scene.settle();
    scene.halt();
  }

  updateCinematic(realDt) {
    if (!this.held) super.updateCinematic(realDt);
  }

  updateRealtime(realDt) {
    super.updateRealtime(realDt);
    if (!this.omen) return;
    this.omen.time += realDt;
    if (this.omen.time < ZEN_ULTIMATE.warning.duration) {
      this.lead.accompany('warning', this.omen.time);
      return;
    }
    const { onReady } = this.omen;
    this.omen = null;
    onReady();
  }

  renderArea(ctx) {
    super.renderArea(ctx);
    if (this.omen) OmenArt.render(ctx, this.boss, Easing.clamp01(this.omen.time / ZEN_ULTIMATE.warning.duration), this.omen.time);
  }

  renderLabels() {}
}

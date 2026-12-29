import { CONFIG } from '../data/config.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { BookPages } from '../systems/BookPages.js';

export class GuideTriggers {
  constructor(guide) {
    this.guide = guide;
    this.reset();
  }

  reset() {
    this.kills = 0;
    this.pickups = null;
  }

  noteKill() {
    this.kills++;
  }

  has(id) {
    return this.guide.record?.has(id) ?? true;
  }

  observe(state) {
    if (!state.observesGuide || !this.guide.record) return;
    const { player } = state;
    const inFight = this.inFight(state);
    const noticing = state.enemies.find((enemy) => enemy.alive && ['alerted', 'chasing'].includes(enemy.state) && state.isOnScreen(enemy));
    if (noticing) this.guide.request('attack', { enemy: noticing });
    if (this.has('attack') && this.heavyReady(state)) this.guide.request('heavy');
    const windup = state.enemies.find((enemy) => this.isNormalWindup(enemy) && state.isOnScreen(enemy));
    if (windup) this.guide.request('dash', { enemy: windup });
    if (player.isStaggered(state.game.clock)) this.guide.request('stun');
    const legend = state.enemies.find((enemy) => enemy.alive && enemy.tierId === 'legend' && state.isOnScreen(enemy));
    if (legend) this.guide.request('legend', { enemy: legend });
    if (this.nearEntrance(state)) this.guide.request('bossEntrance');
    const difficulty = GUIDE_MOMENTS.find((moment) => moment.difficulty === state.game.run.difficulty);
    if (difficulty) this.guide.request(difficulty.id);
    GUIDE_MOMENTS.filter(({ page }) => page && BookPages.isOpen({ id: page }, state.game.run, player)).forEach(({ id }) => this.guide.request(id));
    this.observePickups(player);
    if (player.inventory.entries().some(({ item }) => item.type === 'usable')) this.guide.request('usableItem');
    if (this.canLevel(state)) this.guide.request('levelUp');
    if (player.hp < player.maxHp * CONFIG.guide.triggers.lowHp) this.guide.request('heal');
    if (this.has('levelUp') && this.kills > 0 && !inFight) this.guide.request('lessons');
  }

  nearEntrance(state) {
    const { player, entrance } = state;
    if (state.game.run.bossDefeated) return false;
    return Math.hypot(player.x - entrance.x, player.y - entrance.y) <= CONFIG.guide.triggers.entranceNear && state.isOnScreen(entrance);
  }

  inFight(state) {
    return LevelSystem.levelLock(state.player, state, state.game.clock)?.reason === 'combat';
  }

  heavyReady(state) {
    return this.inFight(state) && state.player.heavy.isReady(state.game.clock);
  }

  canLevel(state) {
    return !LevelSystem.levelLock(state.player, state, state.game.clock) && LevelSystem.canAffordLevel(state.player);
  }

  observePickups(player) {
    const total = player.counters.pickups;
    if (this.pickups === null || total < this.pickups) this.pickups = total;
    if (total <= this.pickups) return;
    this.pickups = total;
    this.guide.request('materials', { point: { x: player.x, y: player.y } });
  }

  observeCue(state, source) {
    if (!state.observesGuide || !this.guide.record || !CONFIG.guide.freezeTypes.includes(source.attackType)) return;
    this.guide.request(source.attackType, { source, at: state.game.clock });
  }

  observeBook(state) {
    if (this.guide.record && this.has('levelUp') && state.characterScreen.onLevelPage()) this.guide.request('levelBook');
  }

  isNormalWindup(enemy) {
    return enemy.alive && enemy.state === 'windup' && enemy.attackType === 'normal';
  }

  canShow(definition, state) {
    if (definition.where === 'book') return Boolean(state.canShowBookGuide?.());
    if (definition.where === 'end') return Boolean(state.canShowEndGuide?.());
    return Boolean(state.canShowGuide?.());
  }

  isValid(entry, state) {
    const { definition, context } = entry;
    if (context.at !== undefined) return context.at === state.game.clock && context.source.alive !== false;
    if (definition.id === 'stun') return state.player.isStaggered(state.game.clock);
    if (definition.id === 'attack' || definition.id === 'legend') return context.enemy.alive && state.isOnScreen(context.enemy);
    if (definition.id === 'dash') return this.isNormalWindup(context.enemy) && state.isOnScreen(context.enemy);
    if (definition.id === 'bossEntrance') return this.nearEntrance(state);
    if (definition.id === 'heavy') return this.heavyReady(state);
    if (definition.id === 'levelUp') return this.canLevel(state);
    if (definition.id === 'lessons') return !this.inFight(state);
    if (definition.id === 'heal') return state.player.hp < state.player.maxHp * CONFIG.guide.triggers.lowHp;
    return true;
  }

  baseline(check, state) {
    return check === 'defend' ? state.player.counters.defends : 0;
  }

  isDone(check, state, baseline) {
    if (check === 'dash') return state.player.isDashing(state.game.clock);
    if (check === 'defend') return state.player.counters.defends > baseline;
    return false;
  }
}

import assert from 'node:assert/strict';
import { zenRoom } from './zenRoom.mjs';
import { DamageSystem } from '../../systems/DamageSystem.js';

export const until = (game, ready, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};

export const arena = (seed = 1, options = {}) => {
  const visit = zenRoom(3, { seed, ...options });
  const { boss, player, state } = visit;
  const hits = [];
  const played = [];
  const { takeDamage } = player;
  player.takeDamage = function (amount, ...rest) {
    hits.push(amount / (DamageSystem.calculate(boss, player, 'normal') * (player.passive?.damageTaken() ?? 1)));
    takeDamage.call(this, amount, ...rest);
    this.hp = this.maxHp;
  };
  const { sound } = state;
  state.sound = (name, given) => { played.push(name); return sound.call(state, name, given); };
  return { ...visit, hits, played };
};

export const place = ({ boss, player, game }, zen = [640, 300], me = [640, 420]) => {
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
  boss.hazards = [];
  Object.assign(boss, { x: zen[0], y: zen[1] });
  Object.assign(player, { x: me[0], y: me[1] });
  boss.brain.refocus(player);
  boss.brain.rest = () => { boss.brain.combo = null; boss.brain.restUntil = Infinity; };
  boss.faceToward(player);
};

export const cast = (visit, id, zen, me) => {
  const { boss, state } = visit;
  place(visit, zen, me);
  boss.brain.combo = { intent: 'test', suits: [], moves: [id] };
  boss.brain.step = 0;
  boss.perform(id, 0, state);
};

export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

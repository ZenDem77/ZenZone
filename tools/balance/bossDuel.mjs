import { newRun, seedRandom } from '../../tests/helpers/headless.mjs';
import { bossRoom } from '../../tests/helpers/bossRoom.mjs';
import { arenaFight } from '../../tests/helpers/moonglass.mjs';
import { lakeVisit, wake } from '../../tests/helpers/kiyo.mjs';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { DaggerBot } from './DaggerBot.mjs';
import { DuelBot, SKILLS } from './DuelBot.mjs';
import { KatanaBot } from './KatanaBot.mjs';
import { PashSense } from './PashSense.mjs';
import { ReaperBot } from './ReaperBot.mjs';

const BOTS = { katana: KatanaBot, scythe: ReaperBot, dagger: DaggerBot };
const REACH = { melee: 95, ranged: 230, summon: 190, mage: 200, katana: 95, scythe: 95, dagger: 95 };
const HEAL = 0.75;

const ready = (player, path) => {
  player.levelCap = 100;
  player.level = 85;
  player.setPath(path, 4);
  player.hp = player.maxHp;
};

const moonglass = (id) => (classId, path, seed, level) => {
  const visit = arenaFight({ classId, path, seed, id, level });
  return { ...visit, foe: visit.state.foe };
};

const dungeon = (id) => (classId, path) => {
  const visit = bossRoom(id, { rank: 'S', classId });
  ready(visit.player, path);
  return { ...visit, foe: visit.boss };
};

const ROOMS = {
  arenaPash: moonglass('pash'),
  arenaYori: moonglass('yori'),
  kiyo: (classId, path, seed) => {
    const visit = wake(lakeVisit({ classId, path, seed }));
    return { ...visit, foe: visit.state.lair.head };
  },
  matt: dungeon('matt'),
  qyrie: dungeon('qyrie'),
  terence: dungeon('terence'),
  frank: dungeon('frank'),
  zen: (classId, path, seed) => {
    const game = newRun(classId, seed);
    const { player } = game.run;
    game.run.difficulty = 3;
    ready(player, path);
    game.changeState('BossRoom', { player });
    const state = game.currentState;
    for (let i = 0; i < 1800 && state.cinematic; i++) game.update();
    return { game, state, player, foe: state.boss };
  },
};

export const bossDuel = ({ classId, path, foe: name, seed, skill = 'decently', limit = 420, level, careful = false }) => {
  seedRandom(seed);
  const { game, state, player, foe } = ROOMS[name](classId, path, seed, level);
  let turn = seed * 7919;
  const random = () => { turn = (turn * 16807 + 11) % 2147483647; return turn / 2147483647; };
  const face = () => Object.assign(game.input.mouse, state.camera.worldToScreen(foe));
  const bot = new (BOTS[classId] ?? DuelBot)({ game, state, player, dummy: foe, face }, SKILLS[skill], random);
  let seen = null;
  const sense = ['arenaPash', 'arenaYori'].includes(name) ? new PashSense(foe, state) : null;
  const plan = (type) => {
    bot.faced++;
    const { answers, perfect } = SKILLS[skill];
    const at = type === 'gold' ? (random() < perfect ? 0.09 : 0.26) : 0.09;
    bot.plan = random() < answers ? { type, slip: false, at } : null;
  };
  bot.sendAttack = () => {
    if (sense) {
      bot.attack = sense.next(game.clock);
      if (bot.attack?.fresh) plan(bot.attack.type);
      return;
    }
    const coming = foe.state === 'windup' && ['red', 'gold'].includes(foe.attackType) ? foe.windupStartedAt : null;
    if (coming === null) {
      bot.attack = null;
      return;
    }
    bot.attack = { type: foe.attackType, landsAt: game.clock + (foe.hitAt - foe.time) };
    if (coming === seen) return;
    seen = coming;
    plan(foe.attackType);
  };
  const start = game.clock;
  let hurt = 0;
  let falls = 0;
  let last = player.hp;
  const stuns = [];
  let down = false;
  const breaths = { all: 0, broken: 0 };
  let breathing = false;
  let coughedAt = foe.coughAt;
  for (let guard = limit * 120; guard > 0 && game.clock - start < limit; guard--) {
    if ((state.lair && state.lair.head !== foe) || (state.storyScene && name !== 'zen') || foe.hp <= 1 || !foe.alive || game.currentState !== state) break;
    if (!state.cinematic) {
      if (careful && foe.storm) game.input.mouse.buttons.clear();
      else bot.tick();
      if (state.lair && !state.lair.lake.contains(player, 110)) {
        const home = Math.atan2(state.lair.lake.y - player.y, state.lair.lake.x - player.x);
        player.x += Math.cos(home) * 4.5;
        player.y += Math.sin(home) * 4.5;
      }
      const leaving = sense?.leaveStorm(player);
      const angle = Math.atan2(player.y - foe.y, player.x - foe.x);
      const far = Math.hypot(player.x - foe.x, player.y - foe.y);
      const reach = REACH[classId];
      if (!leaving && !player.captor && Math.abs(far - reach) > 50 && !foe.diving) {
        const { lake } = state.lair ?? {};
        const step = Math.sign(reach - far) * Math.min(4.5, Math.abs(reach - far));
        const spot = { x: player.x + Math.cos(angle) * step, y: player.y + Math.sin(angle) * step, radius: player.radius };
        if (!lake || lake.contains(spot, 90)) Object.assign(player, { x: spot.x, y: spot.y });
        state.map.resolveCircle(player);
      }
    }
    game.update();
    if (foe.collapsed && !down) stuns.push({ at: game.clock - start, hp: foe.hp });
    if (!foe.collapsed && down) stuns.at(-1).took = stuns.at(-1).hp - foe.hp;
    down = foe.collapsed;
    if (foe.surge && !breathing) breaths.all++;
    breathing = Boolean(foe.surge);
    if (foe.coughAt !== coughedAt) breaths.broken++;
    coughedAt = foe.coughAt;
    if (player.hp < last) hurt += last - player.hp;
    if (player.hp < player.maxHp * HEAL) {
      falls++;
      player.hp = player.maxHp;
    }
    last = player.hp;
  }
  return { stars: state.stars?.result?.(!foe.alive), breaths, facts: state.stars && { defends: state.stars.facts.defends, stunHits: state.stars.facts.stunHits }, seconds: game.clock - start, left: foe.hp / foe.maxHp, hurt: hurt / player.maxHp, falls, faced: bot.faced, done: bot.done ?? null, stuns: stuns.map(({ at, hp, took = hp }) => ({ at, took: took / foe.maxHp })) };
};

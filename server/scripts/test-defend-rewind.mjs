import { CONFIG } from '../../data/config.js';
import { getClass } from '../../data/classes.js';
import { MapWorld } from '../../world/MapWorld.js';
import { PlayerFactory } from '../../world/PlayerFactory.js';
import { InputFrame } from '../../world/InputFrame.js';
import { TimeSystem } from '../../systems/TimeSystem.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DefendRewind } from '../../systems/DefendRewind.js';

const dt = 1 / CONFIG.loop.updatesPerSecond;
const hitAt = 2;
let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};

const fight = ({ classId = 'melee', lag = null, pressView = null, rewind = true }) => {
  const time = new TimeSystem();
  const world = new MapWorld(time, 5);
  world.setDifficulty(CONFIG.difficulty.levels[0], 1);
  const { x, y } = world.map.center;
  world.player = PlayerFactory.create(getClass(classId), x, y);
  world.spawn();
  const enemy = world.enemies[0];
  world.enemies = [enemy];
  world.projectiles = [];
  enemy.x = x + 60;
  enemy.y = y;
  enemy.update = () => {};
  let clock = 0;
  enemy.goldHitIn = () => (clock <= hitAt ? hitAt - clock : Infinity);
  if (rewind) world.defendRewind = new DefendRewind();
  const player = world.player;
  const startHp = player.hp;
  let pressed = false;
  let struck = false;
  for (let tick = 0; tick < 5 / dt; tick++) {
    const viewClock = lag === null ? null : clock - lag;
    const view = viewClock ?? clock;
    const press = pressView !== null && !pressed && view >= pressView - 1e-9;
    if (press) pressed = true;
    world.step(dt, clock, new InputFrame({ aim: { x: enemy.x, y: enemy.y }, presses: press ? { defend: clock } : {}, viewClock }));
    if (!struck && clock >= hitAt - 1e-9) {
      struck = true;
      CombatSystem.resolveHit(enemy, player, { attackType: 'gold', clock, world });
    }
    clock += dt;
  }
  return { defended: player.counters.defends > 0, hit: player.hp < startHp, pending: world.defendRewind?.pending.length ?? 0 };
};

const describe = (result) => `${result.defended ? 'defended' : result.hit ? 'hit' : 'nothing'}`;
const expect = (label, options, wanted) => {
  const result = fight(options);
  check(label, wanted === 'defended' ? result.defended && !result.hit : result.hit && !result.defended, describe(result));
  check(`${label}: nothing left held`, result.pending === 0);
};

for (const classId of ['melee', 'ranged']) {
  console.log(`-- ${classId}`);
  expect('offline: press 0.2 s before the hit defends', { classId, rewind: false, pressView: hitAt - 0.2 }, 'defended');
  expect('offline: press after the hit is too late', { classId, rewind: false, pressView: hitAt + 0.05 }, 'hit');
  expect('0.15 s lag: press 0.05 s before the hit as seen still defends', { classId, lag: 0.15, pressView: hitAt - 0.05 }, 'defended');
  expect('control: same late press without rewind is lost', { classId, lag: 0.15, rewind: false, pressView: hitAt - 0.05 }, 'hit');
  expect('0.15 s lag: press 0.3 s before the hit as seen defends', { classId, lag: 0.15, pressView: hitAt - 0.3 }, 'defended');
  expect('0.15 s lag: press after seeing the hit land is too late', { classId, lag: 0.15, pressView: hitAt + 0.02 }, 'hit');
  expect('0.15 s lag: press 0.45 s early as seen whiffs (window does not grow)', { classId, lag: 0.15, pressView: hitAt - 0.45 }, 'hit');
  expect('0.3 s lag: rewind is capped, a late press 0.02 s before as seen is lost', { classId, lag: 0.3, pressView: hitAt - 0.02 }, 'hit');
  expect('0.3 s lag: a press well inside the window still defends', { classId, lag: 0.3, pressView: hitAt - 0.25 }, 'defended');
  expect('no press: the held hit lands once seen', { classId, lag: 0.15 }, 'hit');
}

console.log(failures ? `\n${failures} check(s) failed` : '\nDefend rewind test passed');
process.exit(failures ? 1 : 0);

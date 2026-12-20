import { SoloGame } from '../../world/SoloGame.js';
import { InputFrame } from '../../world/InputFrame.js';
import { CONFIG } from '../../data/config.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const step = 1 / CONFIG.loop.updatesPerSecond;
const record = {
  slot: 1,
  version: CONFIG.save.version,
  classId: 'melee',
  level: 10,
  levelProgress: 0,
  inventory: {},
  difficulty: 1,
  playtime: 0,
  bossesDefeated: [],
  coopBossesDefeated: {},
  checkpoints: { 1: { level: 10, levelProgress: 0, inventory: {} } },
  moment: null,
  updateNotice: false,
};

const game = new SoloGame(record, 3);
for (let i = 0; i < 30; i++) game.update(new InputFrame());
const stopFor = 0.2;
game.time.play([{ type: 'stop', duration: stopFor }]);
const clockAtStop = game.clock;
game.update(new InputFrame({ move: { x: 1, y: 0 }, presses: { dash: game.clock } }));
check('clock is frozen during hit-stop', game.clock === clockAtStop);
check('dash pressed during hit-stop has not happened yet', !game.player.isDashing(game.clock));
let ticks = 0;
while (game.clock === clockAtStop && ticks < 60) {
  game.update(new InputFrame({ move: { x: 1, y: 0 } }));
  ticks++;
}
check('hit-stop lasts its duration on the server', Math.abs(ticks * step - stopFor) < step * 2, `${(ticks * step).toFixed(3)} s`);
check('dash pressed during hit-stop fires when time resumes', game.player.lastDashAt >= clockAtStop - 1e-9, `dash at ${game.player.lastDashAt?.toFixed(3)}`);

game.setPaused(true);
game.update(new InputFrame({ presses: { heal: game.clock } }));
game.setPaused(false);
const healBefore = game.player.healSkill.startedAt ?? null;
game.update(new InputFrame());
check('presses during pause are dropped, as in the browser', (game.player.healSkill.startedAt ?? null) === healBefore);

game.enterBossRoom();
game.finishIntro();
const room = game.world;
room.focus.slowFrom = 1;
room.focus.slowAge = 0;
room.focus.phase = 'windup';
room.focus.update = () => {};
const clockBefore = game.clock;
for (let i = 0; i < 30; i++) game.update(new InputFrame());
const advanced = game.clock - clockBefore;
check('boss gold focus slows the server game speed', advanced < 30 * step * 0.9, `${advanced.toFixed(3)} s of game time in ${(30 * step).toFixed(3)} s`);
check('snapshot speed carries the focus slow-motion', game.speed < 1 && game.focusScale === room.focus.timeScale, `speed ${game.speed.toFixed(3)}`);
check('defend windows scale with focus on the server', room.focusScale() === room.focus.timeScale);

console.log(failures ? `\n${failures} check(s) failed` : '\nSolo time test passed');
process.exit(failures ? 1 : 0);

import { enter, meet } from './pash.mjs';

const ALL = {
  oneFinger: { long: [0.25, 0.6, 0.95, 1.2, 1.4, 1.65, 1.9, 2.12, 2.23, 2.36, 2.5, 2.75, 3.05, 3.3], short: [0.3, 0.52, 0.8, 0.98, 1.3, 1.7] },
  throughMirror: { long: [0.25, 0.5, 0.78, 0.87, 0.93, 1.05, 1.2, 1.4, 1.7, 1.92, 2.05, 2.24, 2.4, 2.65, 2.95, 3.2], short: [0.3, 0.43, 0.7, 0.98, 1.25, 1.6] },
};
const PATHS = {
  melee: ['barbarian', 'berserker', 'warbringer'], ranged: ['windrunner', 'tempest', 'stormlord'], summon: null, mage: null,
  katana: ['duelist', 'blademaster', 'kensei'], scythe: ['laughing', 'psycho', 'death'], dagger: ['shadowbound', 'stormbound', 'umbra'],
};
const { SHOT_CLASSES: classes = 'melee', SHOT_KINDS: kinds = 'oneFinger,throughMirror', SHOT_LENGTHS: lengths = 'long', SHOT_BEATS: beats = '' } = process.env;

const ready = async (path) => {
  const { getClass } = await import('/data/classes.js');
  const { classDef } = window.game.run.player;
  if (path) return path;
  const [first] = getClass(classDef.id).paths;
  const next = [first.id, first.next.id, first.next.finals?.[0]?.id ?? first.finals[0].id];
  window.game.run.player.setPath(next, 4);
  return next;
};

const load = async () => {
  const state = window.game.currentState;
  const { LoadingScreen } = await import('/ui/LoadingScreen.js');
  for (const step of state.breath.steps(state)) while (step() === LoadingScreen.WAIT) await new Promise((done) => { setTimeout(done, 5); });
};

const begin = (phase, short) => {
  const state = window.game.currentState;
  state.intro?.skip();
  window.step(0.1);
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  boss.brain.restUntil = Infinity;
  Object.assign(boss, { x: map.center.x, y: map.center.y - 60, phase, robed: phase === 1 });
  if (short) ['oneFinger', 'throughMirror'].forEach((kind) => boss.scenesSeen.add(kind));
  window.step(1.6);
  Object.assign(player, { x: boss.x + 110, y: boss.y + 220, guardUntil: -Infinity });
  state.startBreath(boss);
  return { solid: state.ultimateScene.isSolid, why: state.breath.trouble?.message ?? '', level: JSON.stringify(state.breath.picture?.level ?? null) };
};

export default async (page) => {
  await page.open();
  for (const classId of classes.split(',')) {
    await page.evaluate(enter, classId, PATHS[classId] ?? []);
    await page.evaluate(ready, PATHS[classId]);
    await page.evaluate(() => { window.game.timeOf = (action) => { action(); return 0; }; });
    await page.evaluate(meet);
    await page.evaluate(load);
    for (const kind of kinds.split(',')) for (const length of lengths.split(',')) {
      const { solid, why, level } = await page.evaluate(begin, kind === 'oneFinger' ? 1 : 2, length === 'short');
      console.log(classId, kind, length, solid ? `3D ${level}` : `2D ${why}`);
      let now = 0;
      for (const at of beats ? beats.split(',').map(Number) : ALL[kind][length]) {
        await page.evaluate((time) => window.step(time), at - now);
        now = at;
        await page.shot(`${classId}-${kind}-${length}-${at.toFixed(2)}`);
      }
    }
  }
};

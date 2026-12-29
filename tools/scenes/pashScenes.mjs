import { enter, meet } from './pash.mjs';

const CASTS = [['melee', ['barbarian', 'berserker']], ['ranged', ['windrunner', 'tempest']]];
const BEATS = {
  oneFinger: { long: [0.2, 0.7, 1.25, 1.95, 2.12, 2.24, 2.36, 2.55, 2.85, 3.1, 3.4, 3.58], short: [0.3, 0.8, 0.98, 1.3, 1.9] },
  throughMirror: { long: [0.3, 0.68, 0.82, 0.92, 1.05, 1.4, 1.8, 1.93, 2.08, 2.24, 2.5, 2.8, 3.2, 3.5], short: [0.3, 0.7, 0.98, 1.3, 1.9] },
};

const begin = (phase, short) => {
  const state = window.game.currentState;
  state.intro?.skip();
  window.step(0.1);
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  boss.brain.restUntil = Infinity;
  Object.assign(boss, { x: map.center.x, y: map.center.y - 60, phase, robed: phase === 1 });
  Object.assign(player, { x: boss.x + 110, y: boss.y + 220 });
  if (short) ['oneFinger', 'throughMirror'].forEach((kind) => boss.scenesSeen.add(kind));
  window.step(1.6);
  Object.assign(player, { x: boss.x + 110, y: boss.y + 220, guardUntil: -Infinity });
  state.startBreath(boss);
};

export default async (page) => {
  await page.open();
  for (const [classId, path] of CASTS) {
    await page.evaluate(enter, classId, path);
    await page.evaluate(meet);
    for (const [index, kind] of ['oneFinger', 'throughMirror'].entries()) {
      for (const [length, beats] of Object.entries(BEATS[kind])) {
        await page.evaluate(begin, index + 1, length === 'short');
        let now = 0;
        for (const at of beats) {
          await page.evaluate((time) => window.step(time), at - now);
          now = at;
          await page.shot(`${classId}-${index + 1}-${length}-${at.toFixed(2)}`);
        }
      }
    }
  }
};

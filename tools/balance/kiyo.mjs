import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { runAll } from './pool.mjs';

const SEEDS = [1, 2, 3];
const FOES = process.argv.slice(2).length ? process.argv.slice(2) : ['frank', 'kiyo', 'zen'];
const finals = CLASSES.flatMap(({ id, paths }) => paths.map((branch) => ({ classId: id, path: ClassSystem.fullPath(branch, 3) })));
const jobs = finals.flatMap((entry) => FOES.flatMap((foe) => SEEDS.map((seed) => ({ kind: 'boss', ...entry, foe, seed }))));
const results = await runAll(jobs);
const mean = (list, key) => list.reduce((sum, entry) => sum + entry[key], 0) / list.length;
const rows = finals.map(({ classId, path }) => {
  const row = { class: `${classId} ${path.at(-1)}` };
  for (const foe of FOES) {
    const mine = results.filter((_, index) => jobs[index].classId === classId && jobs[index].path === path && jobs[index].foe === foe);
    Object.assign(row, { [`${foe} s`]: Math.round(mean(mine, 'seconds')), [`${foe} left`]: `${Math.round(mean(mine, 'left') * 100)}%`, [`${foe} hurt`]: mean(mine, 'hurt').toFixed(1) });
  }
  return row;
});
console.table(rows);
FOES.forEach((foe) => {
  const mine = results.filter((_, index) => jobs[index].foe === foe);
  console.log(`${foe}: ${mean(mine, 'seconds').toFixed(0)}s, health lost ${mean(mine, 'hurt').toFixed(2)} bars, ${(mean(mine, 'hurt') / mean(mine, 'seconds') * 60).toFixed(2)} a minute`);
});

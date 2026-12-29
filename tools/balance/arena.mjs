import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { runAll } from './pool.mjs';

const fights = Number(process.argv[2] ?? 20);
const skill = process.argv[3] ?? 'decently';
const FOES = process.argv[4]?.split(',') ?? ['arenaPash', 'arenaMatt', 'arenaFrank'];
const level = Number(process.argv[5] ?? 85);
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
const span = (list, fact) => `${Math.min(...list.map(({ facts }) => facts[fact]))}-${Math.max(...list.map(({ facts }) => facts[fact]))}`;
const sum = (list, key) => list.reduce((total, { breaths }) => total + breaths[key], 0);
const jobs = CLASSES.flatMap(({ id, paths }) => FOES.flatMap((foe) => Array.from({ length: fights }, (_, index) => ({ kind: 'boss', classId: id, path: ClassSystem.fullPath(paths[index % paths.length], 3), foe, seed: index + 1, skill, level, limit: 300 }))));
const results = await runAll(jobs);
for (const foe of FOES) {
  console.log(foe, skill, `level ${level}`);
  console.table(CLASSES.map(({ id }) => {
    const mine = results.filter((_, index) => jobs[index].classId === id && jobs[index].foe === foe);
    return {
      class: id,
      seconds: Math.round(mean(mine.map(({ seconds }) => seconds))),
      shortest: Math.round(Math.min(...mine.map(({ seconds }) => seconds))),
      longest: Math.round(Math.max(...mine.map(({ seconds }) => seconds))),
      won: mine.filter(({ left }) => left <= 0).length,
      'first stun': Math.round(mean(mine.map(({ stuns, seconds }) => stuns[0]?.at ?? seconds))),
      'between stuns': Math.round(mean(mine.flatMap(({ stuns }) => stuns.slice(1).map(({ at }, index) => at - stuns[index].at)))),
      stuns: mean(mine.map(({ stuns }) => stuns.length)).toFixed(1),
      fewest: Math.min(...mine.map(({ stuns }) => stuns.length)),
      'HP per stun': `${Math.round(mean(mine.flatMap(({ stuns }) => stuns.map(({ took }) => took))) * 100)}%`,
      'stars 1/2/3': [0, 1, 2].map((star) => mine.filter(({ stars }) => stars[star]).length).join('/'),
      'breaths broken': `${sum(mine, 'broken')}/${sum(mine, 'all')}`,
      'defends (least-most)': span(mine, 'defends'),
      'best stun hits': span(mine, 'stunHits'),
      'bars lost': mean(mine.map(({ hurt }) => hurt)).toFixed(1),
    };
  }));
}

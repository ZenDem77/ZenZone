import '../tests/helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { runAll } from './balance/pool.mjs';
import { CONDITIONS, SCENES } from './balance/simulate.mjs';
import { SKILLS } from './balance/DuelBot.mjs';

const SECONDS = 60;
const SEEDS = [1, 2, 3];
const LEVEL = CONFIG.classUpgrades.levels[1];
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const args = process.argv.slice(2);
const only = args.filter((arg) => arg !== 'levels');
const classes = CLASSES.filter(({ id }) => !only.length || only.includes(id));

const buildsOf = (classDef) => [
  { path: [], rank: 0, step: 'Base' },
  ...classDef.paths.flatMap((branch) => [
    { path: [branch.id], rank: 0, step: 'First step' },
    { path: [branch.id], rank: 2, step: 'First step, 2 minors' },
    { path: [branch.id, branch.next.id], rank: 0, step: 'Second step' },
    { path: [branch.id, branch.next.id], rank: 4, step: 'Second step, 4 minors' },
    ...ClassSystem.fullPaths(branch, 3).map((path) => ({ path, rank: 4, step: 'Final class, 4 minors' })),
  ]),
];
const nameOf = (classDef, { path, rank }) => `${path.at(-1) ?? classDef.name}${rank ? ` +${rank} minors` : ''}`;

const standing = async () => {
  const jobs = classes.filter(({ ownGuide }) => !ownGuide).flatMap((classDef) => buildsOf(classDef).flatMap((build) => Object.keys(SCENES).flatMap((scene) => Object.keys(CONDITIONS).map((condition) => ({ kind: 'stand', classId: classDef.id, ...build, scene, condition, seconds: SECONDS })))));
  if (jobs.length === 0) return;
  const results = await runAll(jobs);
  const rows = {};
  const charges = {};
  const base = {};
  jobs.forEach(({ classId, path, rank, scene, condition }, index) => {
    const key = `${scene} ${condition}`;
    const { value, first } = results[index];
    const row = nameOf(CLASSES.find(({ id }) => id === classId), { path, rank });
    base[`${classId} ${key}`] ??= value;
    const from = base[`${classId} ${key}`];
    rows[row] = { ...rows[row], [key]: `${value.toFixed(2)} (${value >= from ? '+' : ''}${Math.round((value / from - 1) * 100)}%)` };
    if (path.length === 3) charges[path[2]] = { ...charges[path[2]], [key]: first === null ? `over ${SECONDS}s` : `${first.toFixed(0)}s` };
  });
  console.log(`Normal hits of damage per second over ${SECONDS}s of standing still and attacking at level ${LEVEL}.`);
  console.log('"skilled" plays at 50% HP and lands a parry or perfect dodge every 6s.');
  console.table(rows);
  console.log('Time until the first ultimate, starting from an empty charge.');
  console.table(charges);
};

const levels = async () => {
  const jobs = CLASSES.flatMap((classDef) => buildsOf(classDef).flatMap((build) => Object.keys(SCENES).flatMap((scene) => Object.keys(SKILLS).flatMap((skill) => SEEDS.map((seed) => ({ kind: 'duel', classId: classDef.id, ...build, scene, skill, seed, seconds: 90 }))))));
  const results = await runAll(jobs);
  const values = new Map();
  jobs.forEach(({ classId, path, rank, step, scene, skill }, index) => {
    const key = JSON.stringify([classId, path, rank, step, scene, skill]);
    values.set(key, [...(values.get(key) ?? []), results[index].value]);
  });
  const entries = [...values].map(([key, list]) => {
    const [classId, path, rank, step, scene, skill] = JSON.parse(key);
    return { classId, path, rank, step, scene, skill, value: average(list) };
  });
  const own = CLASSES.filter(({ ownGuide }) => ownGuide).map(({ id }) => id);
  for (const scene of Object.keys(SCENES)) {
    const rows = {};
    for (const { classId, path, rank, step, skill, value } of entries.filter((entry) => entry.scene === scene && own.includes(entry.classId))) {
      const normal = average(entries.filter((entry) => entry.scene === scene && entry.step === step && entry.skill === skill && !own.includes(entry.classId)).map((entry) => entry.value));
      const row = nameOf(CLASSES.find(({ id }) => id === classId), { path, rank });
      rows[row] = { ...rows[row], [skill]: `${value.toFixed(2)} of ${normal.toFixed(2)} (${Math.round((value / normal) * 100)}%)` };
    }
    console.log(`${scene}: a red or gold attack every 6s, compared with the average of the other classes played equally well.`);
    console.table(rows);
  }
  if (args.includes('all')) console.table(Object.fromEntries(entries.map(({ classId, path, rank, scene, skill, value }) => [`${classId} ${path.at(-1) ?? ''} ${rank} ${scene} ${skill}`, value.toFixed(2)])));
};

if (args.includes('levels')) await levels();
else await standing();

import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const NAMES = ['map', 'crowd', 'boss', 'dungeon', 'kiyo', 'arena', 'yori', 'touch', 'extremes', 'saves', 'menus', 'screens', 'lessons', 'domain', 'memories', 'quests', 'echoes', 'items', 'upgrades', 'trip', 'glitches'];
const options = Object.fromEntries(process.argv.slice(2).map((option) => option.replace(/^--/, '').split('=')));
const plans = options.plans?.split(',') ?? NAMES;
const seconds = Number(options.seconds ?? 50);
const first = Number(options.seed ?? 1);
const processes = Number(options.processes ?? Math.max(plans.length, os.availableParallelism() - 3));

const launch = (plan, seed, step) => new Promise((resolve) => {
  const child = spawn(process.execPath, ['--stack-size=2000', path.join(import.meta.dirname, 'worker.mjs'), plan, seed, step, options.only ? 1 : seconds, ...(options.only ? ['only'] : [])], { env: { ...process.env, HUNT_CLASS: options.class ?? '', HUNT_PLACE: options.place ?? '' } });
  let text = '';
  let errors = '';
  let silent = false;
  const limit = setTimeout(() => { silent = true; child.kill(); }, (seconds + 60) * 1000);
  child.stdout.on('data', (chunk) => { text += chunk; });
  child.stderr.on('data', (chunk) => { errors += chunk; });
  child.on('close', () => {
    clearTimeout(limit);
    try {
      resolve(JSON.parse(text.slice(text.indexOf('{"plan"'))));
    } catch {
      resolve({ plan, runs: 0, ticks: 0, slowest: 0, failures: [{ plan, seed, problem: silent ? 'FROZEN: a run never ended' : `worker died: ${errors.slice(-600)}` }] });
    }
  });
});

const jobs = options.only
  ? [launch(plans[0], Number(options.only), 1)]
  : Array.from({ length: processes }, (_, index) => {
    const lane = Math.floor(index / plans.length);
    const plan = plans[index % plans.length];
    const lanes = Math.ceil((processes - (index % plans.length)) / plans.length);
    return launch(plan, first + lane, lanes);
  });
const results = await Promise.all(jobs);
const totals = {};
for (const { plan, runs, ticks, slowest, failures } of results) {
  const total = totals[plan] ??= { runs: 0, failed: 0, minutesPlayed: 0, slowestMs: 0 };
  total.runs += runs;
  total.failed += failures.length;
  total.minutesPlayed += Math.round(ticks / 3600);
  total.slowestMs = Math.max(total.slowestMs, Math.round(slowest));
}
console.table(totals);
if (options.coverage) {
  const seen = {};
  for (const { plan, seen: list = {} } of results) {
    seen[plan] ??= {};
    for (const [name, amount] of Object.entries(list)) seen[plan][name] = (seen[plan][name] ?? 0) + amount;
  }
  for (const [plan, list] of Object.entries(seen)) console.log(plan, JSON.stringify(list));
}
const groups = new Map();
for (const failure of results.flatMap(({ failures }) => failures)) {
  const sign = failure.problem.replace(/-?\d+(\.\d+)?(e[+-]?\d+)?/g, '#').slice(0, 220);
  groups.set(sign, [...(groups.get(sign) ?? []), failure]);
}
for (const [, list] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
  const [example] = list;
  console.log(`\n${list.length}x ${example.problem.slice(0, 700)}\n   seeds ${list.slice(0, 6).map(({ plan, seed }) => `${plan}:${seed}`).join(' ')} | ${example.about} | ${example.state} tick ${example.tick}\n   last: ${example.log?.slice(-6).join(' ')}`);
  if (options.only) console.log(example.save ?? '');
}
process.exitCode = groups.size > 0 ? 1 : 0;

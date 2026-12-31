import fs from 'node:fs';
import { DaggerWatch } from './DaggerWatch.mjs';
import { ODD_PLANS } from './oddPlans.mjs';
import { PLANS as USUAL_PLANS } from './plans.mjs';

const PLANS = { ...USUAL_PLANS, ...ODD_PLANS };
const [plan, from, step, budget, only] = process.argv.slice(2);
const until = performance.now() + Number(budget) * 1000;
const trace = (error) => (error.stack ?? String(error)).split('\n').slice(0, 6).map((line) => line.trim().replace(/file:\/\/\/.*?ZenZone\//, '')).join(' | ');
const results = { plan, runs: 0, ticks: 0, slowest: 0, seen: {}, failures: [] };

for (let seed = Number(from); performance.now() < until; seed += Number(step)) {
  const started = performance.now();
  let setup = null;
  let problem = null;
  try {
    const prepared = PLANS[plan](seed);
    setup = prepared.setup;
    problem = prepared.go();
  } catch (error) {
    problem = trace(error);
  }
  results.runs++;
  results.ticks += setup?.tick ?? 0;
  results.slowest = Math.max(results.slowest, performance.now() - started);
  const note = (name, amount) => { results.seen[name] = (results.seen[name] ?? 0) + (amount || 0); };
  const counters = setup?.player?.counters;
  if (counters) {
    const { dodges, ...rest } = counters;
    Object.entries({ ...rest, dodges: dodges.normal + dodges.red + dodges.gold }).forEach(([name, amount]) => note(name, amount));
  }
  for (const name of setup?.game.sceneNames ?? []) note(name, 1);
  note('lightning calls', DaggerWatch.calls);
  DaggerWatch.calls = 0;
  note('playedMinutes', (setup?.played ?? 0) / 3600);
  note(`end in ${setup?.game.currentStateName}`, 1);
  if (problem) results.failures.push({ plan, seed, tick: setup?.tick, about: setup?.about, state: setup?.game.currentStateName, problem, log: setup?.bot?.log, save: only ? setup?.save : undefined });
  if (only) break;
}
fs.writeSync(1, JSON.stringify(results));
process.exit();

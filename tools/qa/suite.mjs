import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const lanes = Number(process.argv[2] ?? 8);
const SPLIT = {
  'ultimates3d.test.mjs': ['breaks the ground|leaves a scar', 'carries on in 2D|takes its slow motion', 'Moonless Night|flying rocks|debris made|see-through|adds nothing'],
  'moonless3d.test.mjs': ['beat', ' the .* the '],
};
const files = fs.readdirSync(path.join(root, 'tests')).filter((name) => name.endsWith('.test.mjs'))
  .sort((a, b) => fs.statSync(path.join(root, 'tests', b)).size - fs.statSync(path.join(root, 'tests', a)).size);
const skip = (patterns) => patterns.flatMap((pattern) => ['--test-skip-pattern', pattern]);
const slow = Object.entries(SPLIT).flatMap(([file, patterns]) => [
  ...patterns.map((pattern, index) => ({ file, options: ['--test-name-pattern', pattern, ...skip(patterns.slice(0, index))] })),
  { file, options: skip(patterns) },
]);
const queue = [...slow, ...files.filter((file) => !SPLIT[file]).map((file) => ({ file, options: [] }))];
const total = { pass: 0, fail: 0 };
const times = [];
const failed = [];

const run = ({ file, options }) => new Promise((resolve) => {
  const started = Date.now();
  let output = '';
  const child = spawn(process.execPath, ['--test', '--test-reporter=tap', ...options, path.join('tests', file)], { cwd: root });
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  child.on('exit', (code) => {
    const count = (word) => Number(output.match(new RegExp(`^# ${word} (\\d+)`, 'm'))?.[1] ?? 0);
    total.pass += count('pass');
    total.fail += count('fail');
    if (code !== 0) failed.push(`${file}\n${output.split('\n').filter((line) => /not ok|error:/.test(line)).slice(0, 8).join('\n')}`);
    times.push({ file, seconds: Math.round((Date.now() - started) / 1000) });
    resolve();
  });
});

const started = Date.now();
await Promise.all(Array.from({ length: lanes }, async () => {
  while (queue.length) await run(queue.shift());
}));
failed.forEach((text) => console.log(`FAILED ${text}`));
console.log(`Slowest: ${times.sort((a, b) => b.seconds - a.seconds).slice(0, 5).map(({ file, seconds }) => `${file} ${seconds}s`).join(', ')}`);
console.log(`Tests: ${total.pass} passed, ${total.fail} failed in ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(failed.length ? 1 : 0);

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const simFolders = ['data', 'entities', 'ai', 'world', 'net'];
const simEntries = ['world/MapWorld.js', 'world/BossRoomWorld.js', 'world/PlayerFactory.js', 'world/InputFrame.js', 'world/SoloGame.js', 'systems/SaveFormat.js'];
const clientOnly = ['world/Camera.js'];
const clientFolders = ['views/', 'effects/', 'ui/', 'render/', 'states/', 'cinematics/', 'tutorial/', 'animation/', 'systems/presenters/', 'systems/online/', 'vendor/'];
const forbidden = [
  /\bwindow\./, /\bdocument\./, /\blocalStorage\b/, /\bsessionStorage\b/, /\bperformance\./,
  /\bMath\.random\b/, /\bAudioContext\b/, /\brequestAnimationFrame\b/, /\bgetContext\(/, /\bctx\./,
];

const listFiles = (folder) => {
  const full = join(root, folder);
  try {
    return readdirSync(full).flatMap((name) => {
      const path = join(full, name);
      if (statSync(path).isDirectory()) return listFiles(join(folder, name));
      return name.endsWith('.js') ? [join(folder, name)] : [];
    });
  } catch {
    return [];
  }
};

const normalize = (path) => path.split('\\').join('/');
const importsOf = (file) => {
  const source = readFileSync(join(root, file), 'utf8');
  return [...source.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)]
    .map((match) => match[1])
    .filter((spec) => spec.startsWith('.'))
    .map((spec) => normalize(relative(root, resolve(join(root, dirname(file)), spec))));
};

const start = [...simFolders.flatMap(listFiles).map(normalize), ...simEntries].filter((file) => !clientOnly.includes(file));
const seen = new Set();
const queue = [...start];
const problems = [];
while (queue.length) {
  const file = queue.shift();
  if (seen.has(file)) continue;
  seen.add(file);
  if (clientOnly.includes(file) || clientFolders.some((folder) => file.startsWith(folder))) {
    problems.push(`${file}: client code reached from the simulation`);
    continue;
  }
  const lines = readFileSync(join(root, file), 'utf8').split('\n');
  lines.forEach((line, index) => {
    forbidden.forEach((pattern) => {
      if (pattern.test(line)) problems.push(`${file}:${index + 1}: ${line.trim()}`);
    });
  });
  importsOf(file).forEach((next) => queue.push(next));
}

const importers = new Map();
[...seen].forEach((file) => {
  if (clientFolders.some((folder) => file.startsWith(folder))) return;
  importsOf(file).forEach((next) => {
    if (!importers.has(next)) importers.set(next, []);
    importers.get(next).push(file);
  });
});

if (problems.length) {
  console.error(`Simulation check failed (${problems.length}):`);
  problems.forEach((problem) => console.error(`  ${problem}`));
  [...new Set(problems.map((problem) => problem.split(':')[0]))].forEach((file) => {
    const from = importers.get(file);
    if (from) console.error(`  ${file} is imported by ${from.join(', ')}`);
  });
  process.exit(1);
}
console.log(`Simulation check passed: ${seen.size} files.`);
if (process.argv.includes("--list")) [...seen].sort().forEach((file) => console.log(`  ${file}`));

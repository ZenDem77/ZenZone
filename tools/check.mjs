import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const SKIPPED = new Set(['.git', '.claude', 'node_modules', 'tools', 'tests', 'docs', 'assets', 'dist']);
const TEXT_FILES = ['data/tutorial.js', 'data/glossary.js', 'data/guide.js', 'data/ultimateText.js', 'data/crystalText.js', 'data/characterText.js', 'data/menuText.js', 'data/sceneText.js', 'data/dungeonText.js', 'data/dungeons.js', 'data/blessings.js', 'data/residents.js', 'data/settlements.js', 'data/quests.js', 'data/questText.js', 'data/titles.js', 'data/zen.js', 'data/zenUltimate.js', 'data/loading.js', 'data/usableItems.js', 'data/keepsakes.js', 'data/companionText.js', 'data/zenLines.js', 'data/ending.js', 'data/storyText.js', 'data/storyQuest.js', 'data/katana/scrollChapters.js', 'data/dagger/scrollChapters.js', 'data/dagger/comboList.js', 'data/katana/comboPage.js', 'data/katana/scrollPage.js', 'data/katana/yard.js', 'data/reaper/comboList.js', 'data/reaper/scrollChapters.js', 'data/reaper/temper.js', 'data/touch.js', 'data/journalText.js', 'data/patchNotesView.js'];
const CALL_PLACEHOLDERS = new Set(['links', 'most', 'shadowPct', 'sparkCut', 'surgeCut', 'blackCut', 'followTime', 'followPerfect', 'followPlain', 'doubleTime', 'doubleStun', 'doubleRest', 'doubles', 'echoPct', 'chainTime', 'snapCut', 'lateCut', 'lateTime', 'chainWait', 'wireHold', 'wireBonus', 'wireTime', 'wireFade', 'missTime', 'missRest', 'domainTime', 'domainBonusPct', 'gallowsTime', 'executionPct', 'lastCut1', 'lastCut2', 'lastCut3', 'lastCut4', 'slipCut', 'time', 'spent', 'refund', 'names', 'difficulty', 'slot', 'progress', 'lowPct', 'lowHits', 'tiredPct', 'cost', 'cap', 'worn', 'limit', 'count', 'name', 'step', 'steps', 'number', 'speed', 'bossLevel', 'bossGoal', 'page', 'pages', 'chargePct', 'seconds', 'skillName', 'skillPath', 'skillText', 'skillCooldown', 'practiceCooldown', 'ultimateName', 'finalName', 'ultimateText', 'rank', 'level', 'rooms', 'room', 'held', 'max', 'amount', 'amountPct', 'belowPct', 'bossTitle', 'quest', 'goal', 'giver', 'place', 'trust', 'bonusPct', 'meters', 'maxQuests', 'points', 'crystals', 'skill', 'exp', 'prey', 'part', 'tier', 'need', 'captive', 'wave', 'left', 'tossKey', 'itemName', 'state', 'friend', 'bond', 'pickup', 'campfirePct', 'fromLevel', 'eliteLevel', 'legendLevel', 'easedLevel', 'deletedLimit', 'ago', 'restart', 'crescentCut', 'halfCut', 'fullCut', 'lungeWindow', 'lungeReach', 'perfectWindow', 'perfectStun', 'threadPct', 'threadMost', 'threadTime', 'flickerReach', 'flickerUses', 'flickerWindow', 'flickerSlipCut', 'flickerAdded', 'flickerCut', 'nightReach', 'nightCut', 'senseLead', 'unseenReach', 'lostRed', 'lostGold', 'label', 'grace', 'costPct', 'halfPct', 'fullPct', 'floorPct', 'halfHits', 'fullHits', 'healPct', 'hookStun', 'woundTime', 'woundPct', 'lastCut', 'hastePct', 'hasteMost', 'burst', 'encoreTime', 'agonyTime', 'agonyReductionPct', 'agonyStunPct', 'agonyDamagePct', 'streakPct', 'streakMost', 'streakTime']);
const DYNAMIC_KEYS = new Set(['rim', 'deep', 'medium', 'low']);
const ONLY_IN = [
  { pattern: /\blocalStorage\b/, files: ['systems/SaveSystem.js'], rule: 'saving goes through SaveSystem' },
  { pattern: /\.takeDamage\(/, files: ['systems/DamageSystem.js'], rule: 'damage goes through DamageSystem' },
  { pattern: /performance\.now|Date\.now|new Date\(/, files: ['Game.js'], rule: 'wall-clock time is read only in Game.js' },
  { pattern: /\bdrawImage\([^)]*\.(png|jpe?g|webp|svg)|new Image\(/, files: [], rule: 'no image files' },
];

const problems = new Set();
const report = (file, message) => problems.add(`${file}: ${message}`);
const runNode = (args) => new Promise((resolve) => {
  const child = spawn(process.execPath, args);
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  child.on('close', (status) => resolve({ status, output }));
});
const load = (file) => import(pathToFileURL(path.join(root, file)).href);

const listFiles = (folder) => fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  if (SKIPPED.has(entry.name)) return [];
  const full = path.join(folder, entry.name);
  if (entry.isDirectory()) return listFiles(full);
  return entry.name.endsWith('.js') ? [path.relative(root, full).replaceAll('\\', '/')] : [];
});

const withoutStrings = (source) => source.replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, "''");
const withoutQuotes = (source) => source.replace(/'(?:\\.|[^'\\\n])*'/g, "''");

const files = listFiles(root);
const sources = new Map(files.map((file) => [file, fs.readFileSync(path.join(root, file), 'utf8')]));

const checkImports = (file, source) => {
  const used = withoutQuotes(source);
  for (const [, names, from] of source.matchAll(/^import (?:\{([^}]*)\} from )?'([^']+)'/gm)) {
    const target = path.posix.join(path.posix.dirname(file), from);
    if (!sources.has(target)) {
      report(file, `import not found: ${from}`);
      continue;
    }
    for (const name of (names ?? '').split(',').map((part) => part.trim()).filter(Boolean)) {
      const [exported, local = exported] = name.split(' as ');
      if (!new RegExp(`export (?:class|const|function) ${exported}\\b`).test(sources.get(target))) report(file, `${target} does not export ${exported}`);
      if (used.match(new RegExp(`\\b${local}\\b`, 'g')).length < 2) report(file, `unused import ${local}`);
    }
  }
};

const tests = fs.readdirSync(path.join(root, 'tests')).filter((name) => name.endsWith('.test.mjs')).map((name) => path.join(root, 'tests', name));
const rulesOnly = process.argv.includes('--rules');
const testRun = rulesOnly ? { status: 0, output: '' } : runNode(['--test', '--test-concurrency=4', '--test-reporter=spec', ...tests]);

const queue = [...files];
const checkSyntax = async () => {
  while (queue.length > 0) {
    const file = queue.shift();
    const { status, output } = await runNode(['--check', path.join(root, file)]);
    if (status !== 0) report(file, `syntax error\n${output}`);
  }
};
await Promise.all(Array.from({ length: Math.max(1, Math.floor(os.availableParallelism() / 2)) }, checkSyntax));

for (const [file, source] of sources) {
  const code = withoutStrings(source);
  if (/\/\/|\/\*/.test(code)) report(file, 'has a comment');
  if ((code.match(/^(export )?class /gm) ?? []).length > 1) report(file, 'has more than one class');
  for (const { pattern, files: allowed, rule } of ONLY_IN) {
    if (pattern.test(code) && !allowed.includes(file)) report(file, rule);
  }
  checkImports(file, source);
}

if (problems.size === 0) {
  const { CONFIG } = await load('data/config.js');
  const { CLASSES } = await load('data/classes.js');
  const { GLOSSARY_TERMS } = await load('data/glossary.js');
  const { TutorialText } = await load('tutorial/TutorialText.js');
  const { RichText } = await load('tutorial/RichText.js');
  const { TouchMode } = await load('systems/TouchMode.js');
  const { KEYBOARD_WORDS } = await load('data/touchWords.js');

  const code = [...sources].filter(([file]) => file !== 'data/config.js').map(([, source]) => source).join('\n');
  const visitKeys = (value, trail) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      const name = Array.isArray(value) ? trail : `${trail}.${key}`;
      if (!Array.isArray(value) && !DYNAMIC_KEYS.has(key) && !new RegExp(`\\b${key}\\b`).test(code)) report('data/config.js', `unused setting ${name}`);
      visitKeys(child, name);
    }
  };
  visitKeys(CONFIG, 'CONFIG');

  const terms = new Set(GLOSSARY_TERMS.map((entry) => entry.id));
  const visitTouch = (file, value, trail) => {
    if (!value || typeof value !== 'object') return;
    if (typeof value.standard === 'string') {
      TouchMode.on = true;
      for (const classDef of CLASSES) {
        for (const simple of [false, true]) {
          const said = TutorialText.pick(value, simple, TutorialText.values(classDef));
          const word = said.match(KEYBOARD_WORDS)?.[0];
          if (word) report(file, `"${word}" is not a touch word at ${trail}: ${said}`);
        }
      }
    }
    for (const [key, child] of Object.entries(value)) visitTouch(file, child, `${trail}.${key}`);
  };
  const visitText = (file, value, trail) => {
    if (!value || typeof value !== 'object') return;
    if (typeof value.standard === 'string') {
      if (typeof value.simple !== 'string') report(file, `no simple version at ${trail}`);
      for (const classDef of CLASSES) {
        for (const text of [value.standard, value.simple ?? '']) {
          const shown = TutorialText.format(text, TutorialText.values(classDef));
          for (const [, key] of shown.matchAll(/\{(\w+)%?\}/g)) if (!CALL_PLACEHOLDERS.has(key)) report(file, `unknown placeholder {${key}} at ${trail}`);
          for (const { term } of RichText.tokens(shown)) if (term && !terms.has(term)) report(file, `no glossary term "${term}" at ${trail}`);
        }
      }
    }
    for (const [key, child] of Object.entries(value)) visitText(file, child, `${trail}.${key}`);
  };
  for (const file of files.filter((name) => name.startsWith('data/'))) for (const [name, value] of Object.entries(await load(file))) if (typeof value !== 'function') visitTouch(file, value, name);
  TouchMode.on = false;
  for (const file of TEXT_FILES) for (const [name, value] of Object.entries(await load(file))) visitText(file, value, name);
}

const branches = spawnSync('git', ['for-each-ref', '--format=%(refname:short)', 'refs/heads', 'refs/remotes/origin'], { cwd: root, encoding: 'utf8' }).stdout ?? '';
const { PATCH_NOTES } = await load('data/patchNotes.js');
const { PatchVersions } = await import('./PatchVersions.mjs');
PatchVersions.missing(branches.split(/\r?\n/), PATCH_NOTES).forEach((version) => report('data/patchNotes.js', `no notes for branch v${version}`));

const design = fs.readFileSync(path.join(root, 'docs/GDD.md'), 'utf8');
if (design.startsWith('PK')) report('docs/GDD.md', 'is a Word file, not Markdown');
const tree = design.match(/```\r?\nindex\.html\r?\n([\s\S]*?)```/)?.[1] ?? '';
const listed = new Set();
const folders = [];
for (const line of tree.split(/\r?\n/).filter(Boolean)) {
  const depth = line.search(/\S/) / 2;
  const name = line.trim();
  folders.length = depth;
  if (name.endsWith('/')) folders.push(name.slice(0, -1));
  else listed.add([...folders, name].join('/'));
}
files.filter((file) => !listed.has(file)).forEach((file) => report('docs/GDD.md', `section 13 does not list ${file}`));
[...listed].filter((file) => !sources.has(file)).forEach((file) => report('docs/GDD.md', `section 13 lists a missing file ${file}`));

const { status, output } = await testRun;
if (problems.size > 0) console.log(`Rules: ${problems.size} problem(s)\n${[...problems].map((problem) => `  ${problem}`).join('\n')}`);
else console.log(`Rules: ${files.length} files OK`);
if (rulesOnly) console.log('Tests: not run, use tools/qa/suite.mjs');
else if (status === 0) console.log(`Tests: ${output.match(/pass (\d+)/)?.[1]} OK`);
else console.log(`Tests: FAILED\n${output}`);
process.exit(problems.size > 0 || status !== 0 ? 1 : 0);

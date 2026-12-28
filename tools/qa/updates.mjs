import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openBrowser, wait } from './browser.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'zenzone-update-'));
const release = path.join(folder, 'dist');
const results = [];
const check = (name, passed, detail = '') => results.push({ name, passed: Boolean(passed), detail });
const build = () => execFileSync(process.execPath, [path.join(root, 'tools/release.mjs'), release]);
const until = async (page, code, ms = 40000) => {
  for (let left = ms; left > 0; left -= 200) {
    if (await page.evaluate(code).catch(() => false)) return true;
    await wait(200);
  }
  return false;
};
const publish = (number) => {
  const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);
  const file = path.join(release, 'index.html');
  const old = fs.readFileSync(file, 'utf8');
  const next = old.replace(/name="release" content="\w+"/, `name="release" content="new${number}"`);
  const worker = path.join(release, 'sw.js');
  const text = fs.readFileSync(worker, 'utf8').replace(hash(old), hash(next)).replace(/^const RELEASE = '\w+'/m, `const RELEASE = 'new${number}'`);
  fs.writeFileSync(file, next);
  fs.writeFileSync(worker, text);
};
const current = "document.querySelector('meta[name=release]').content";
const waiting = 'navigator.serviceWorker.getRegistration().then((found) => Boolean(found?.waiting))';

build();
const page = await openBrowser({ folder: release });
try {
  check('the first release is stored', await until(page, 'navigator.serviceWorker.getRegistration().then((found) => Boolean(found?.active))'));
  await page.send('Page.reload');
  await until(page, 'Boolean(navigator.serviceWorker.controller)');
  publish(1);
  await page.send('Page.reload');
  check('an old game finds the new release when it opens', await until(page, waiting));
  await wait(2500);
  check('it still shows the old release until the player agrees', await page.evaluate(`${current} !== 'new1'`));
  if (process.argv[2]) await page.shot(path.join(process.argv[2], 'update.png'));
  const at = await page.evaluate(() => {
    const { x, y, width, height } = document.querySelector('canvas').getBoundingClientRect();
    return { x: x + width * 0.4, y: y + height * 0.59 };
  });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
    await wait(120);
  }
  check('Update now brings the new release', await until(page, `${current} === 'new1'`));
  check('no errors', page.problems.length === 0, page.problems.slice(0, 3).join(' | '));
} finally {
  await page.close();
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
results.filter(({ passed }) => !passed).forEach(({ name, detail }) => console.log(`FAILED ${name} ${detail}`));
console.log(`Update checks: ${results.filter(({ passed }) => passed).length} of ${results.length} passed`);
process.exit(results.every(({ passed }) => passed) ? 0 : 1);

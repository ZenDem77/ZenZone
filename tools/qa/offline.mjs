import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openBrowser, wait } from './browser.mjs';

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'zenzone-release-'));
const release = path.join(folder, 'dist');
const REOPENS = 10;
const results = [];
const check = (name, passed, detail = '') => results.push({ name, passed: Boolean(passed), detail });
const until = async (page, code, ms = 30000) => {
  for (let left = ms; left > 0; left -= 200) {
    if (await (typeof code === 'function' ? code() : page.evaluate(code).catch(() => false))) return true;
    await wait(200);
  }
  return false;
};
console.log(execFileSync(process.execPath, [path.join(import.meta.dirname, '../release.mjs'), release], { encoding: 'utf8' }).trim());
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const offline = async () => {
  const page = await openBrowser({ folder: release });
  try {
    const drawn = () => page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return false;
      const { data } = canvas.getContext('2d').getImageData(100, 100, 300, 200);
      return new Set(Array.from({ length: 400 }, (_, index) => data[index * 599])).size > 5;
    }).catch(() => false);
    check('the release opens to the menu', await until(page, drawn));
    check('the offline copy is saved', await until(page, "navigator.serviceWorker.getRegistration().then((found) => Boolean(found?.active))"));
    await page.send('Page.reload');
    await wait(1500);
    page.server.closeAllConnections();
    await new Promise((resolve) => page.server.close(resolve));
    page.problems.length = 0;
    await page.send('Page.reload');
    check('the game opens with no internet', await until(page, drawn));
    let opened = 0;
    for (let i = 0; i < REOPENS; i++) {
      await page.send('Page.navigate', { url: 'about:blank' });
      await page.send('Page.navigate', { url: page.url });
      if (await until(page, drawn, 6000)) opened++;
    }
    check(`the game opens ${REOPENS} more times in a row`, opened === REOPENS, `${opened} of ${REOPENS}`);
    const errors = page.problems.filter((problem) => !/sw\.js|service worker/i.test(problem));
    check('no errors with no internet', errors.length === 0, errors.slice(0, 3).join(' | '));
  } finally {
    await page.close();
  }
};
const download = async (name, userAgent) => {
  const page = await openBrowser({ folder: release, mobile: true, width: 412, height: 915, dpr: 2, userAgent });
  try {
    await wait(5500);
    const seen = await page.evaluate(() => ({ canvas: Boolean(document.querySelector('canvas')), text: document.querySelector('#install')?.innerText ?? '', wide: document.documentElement.scrollWidth, view: window.innerWidth }));
    check(`${name} sees the download page, not the game`, !seen.canvas && seen.text.length > 40, seen.text.slice(0, 160));
    check(`${name} page is not wider than the screen`, seen.wide <= seen.view + 1, `${seen.wide} of ${seen.view}`);
    if (process.argv[2]) await page.shot(path.join(process.argv[2], `install-${name}.png`));
    check(`${name} page has no errors`, page.problems.length === 0, page.problems.slice(0, 2).join(' | '));
  } finally {
    await page.close();
  }
};
const blocked = async () => {
  const page = await openBrowser();
  try {
    await page.evaluate(() => { for (const name of ['getItem', 'setItem', 'removeItem']) Storage.prototype[name] = () => { throw new DOMException('blocked', 'SecurityError'); }; });
    await page.start();
    const at = await page.evaluate(() => {
      const { game } = window;
      game.running = false;
      game.loading.instant = true;
      game.startRun('mage', 1, 'QA');
      for (let i = 0; i < 300; i++) { game.update(); if (i % 30 === 0) game.render(); }
      game.saveRun();
      const failed = game.saveFailed;
      game.exitRun(true);
      game.exitRun(true);
      return { failed, name: game.currentStateName };
    });
    check('blocked storage: the game plays, says saving failed and can still be left', at.failed && at.name === 'Menu', JSON.stringify(at));
    check('blocked storage: no errors', page.problems.length === 0, page.problems.slice(0, 2).join(' | '));
  } finally {
    await page.close();
  }
};
const jobs = await Promise.allSettled([offline(), download('android', ANDROID), download('iphone', IPHONE), blocked()]);
jobs.filter(({ status }) => status === 'rejected').forEach(({ reason }) => check('the test itself ran', false, reason.message));
fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
results.filter(({ passed }) => !passed).forEach(({ name, detail }) => console.log(`FAILED ${name} ${detail}`));
console.log(`Release checks: ${results.filter(({ passed }) => passed).length} of ${results.length} passed`);
process.exit(results.every(({ passed }) => passed) ? 0 : 1);

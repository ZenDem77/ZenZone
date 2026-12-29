import path from 'node:path';
import { openBrowser, wait } from './browser.mjs';

const out = process.argv[2] ?? path.join(process.env.TEMP, 'zenzone-qa');
const only = process.argv[3]?.split(',');
const results = [];
const check = (group, name, passed, detail = '') => results.push({ group, name, passed: Boolean(passed), detail: String(detail) });
const read = (page) => page.evaluate(() => {
  const { game } = window;
  const state = game.currentState;
  const { player } = state;
  return { name: game.currentStateName, paused: Boolean(state.paused), loading: game.loading.active, x: player?.x, y: player?.y, hp: player?.hp, clock: game.clock, dash: player?.dashCharges, attack: player?.nextAttackAt, held: [...game.input.keysDown], buttons: game.input.mouse.buttons.size };
});
const until = async (page, test, ms = 15000) => {
  for (let left = ms; left > 0; left -= 100) {
    if (await page.evaluate(test)) return true;
    await wait(100);
  }
  return false;
};
const toMap = async (page) => {
  await page.start();
  await page.evaluate(() => { window.game.startRun('melee', 1, 'QA'); window.game.run.guide.skipped = true; window.game.guide.reset(); });
  const arrived = await until(page, () => window.game.currentStateName === 'Map' && !window.game.loading.active);
  await page.evaluate(() => { const state = window.game.currentState; state.enemies = []; state.spawner.update = () => {}; });
  return arrived;
};
const place = (page, x, y) => page.evaluate((px, py) => {
  const box = window.game.canvas.getBoundingClientRect();
  return { x: box.left + (px / 1280) * box.width, y: box.top + (py / 720) * box.height };
}, x, y);

const desktop = async (name) => {
  const page = await openBrowser({ name });
  const group = `${name} desktop`;
  try {
    check(group, 'game loads and reaches the map', await toMap(page));
    let before = await read(page);
    await page.key('KeyD', 500);
    let after = await read(page);
    check(group, 'D walks right', after.x > before.x + 40, `${before.x} to ${after.x}`);
    before = await read(page);
    await page.click(900, 360);
    await wait(150);
    after = await read(page);
    check(group, 'click attacks', after.attack > before.attack, after.attack);
    before = await read(page);
    await page.click(900, 360, 'right');
    await wait(100);
    after = await read(page);
    check(group, 'right click dashes', after.dash < before.dash || Math.hypot(after.x - before.x, after.y - before.y) > 40, after.dash);
    await page.key('Escape');
    await wait(150);
    check(group, 'Escape pauses', (await read(page)).paused);
    for (let i = 0; i < 2; i++) {
      await page.key('Escape');
      await wait(600);
    }
    for (let i = 0; i < 21; i++) {
      await page.key('Escape', 40);
      await wait(40);
    }
    await wait(150);
    check(group, '21 quick Escape presses end unpaused', !(await read(page)).paused);
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd' });
    await wait(100);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await wait(200);
    after = await read(page);
    check(group, 'losing focus pauses and lets go of keys', after.paused && after.held.length === 0, JSON.stringify(after.held));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
    await page.key('Escape');
    await wait(100);
    for (const code of ['KeyC', 'KeyB', 'KeyM']) {
      await page.key(code);
      await wait(700);
      check(group, `${code} opens its page`, (await read(page)).paused);
      await page.key('Escape');
      await wait(700);
      check(group, `${code} page closes with Escape`, !(await read(page)).paused);
    }
    for (const [w, h, dpr] of [[1920, 1080, 1], [1024, 600, 1], [800, 1000, 1], [3440, 1440, 1], [1366, 768, 1.25], [640, 360, 2], [2560, 1440, 1.5]]) {
      await page.size(w, h, dpr);
      await wait(250);
      const box = await page.evaluate(() => { const { left, top, right, bottom, width, height } = window.game.canvas.getBoundingClientRect(); return { left, top, right, bottom, width, height, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight }; });
      check(group, `fits ${w}x${h} at ${dpr}`, box.left >= -1 && box.top >= -1 && box.right <= w + 1 && box.bottom <= h + 1 && Math.abs(box.width / box.height - 16 / 9) < 0.02 && box.sw <= w && box.sh <= h, JSON.stringify(box));
      const target = await place(page, 640, 200);
      await page.mouse('mouseMoved', target.x, target.y);
      await wait(60);
      const seen = await page.evaluate(() => ({ ...window.game.input.mouse, buttons: 0 }));
      check(group, `mouse lands right at ${w}x${h}`, Math.abs(seen.x - 640) < 3 && Math.abs(seen.y - 200) < 3, JSON.stringify(seen));
    }
    await page.size(1280, 720);
    const kept = await page.evaluate(() => { const { player } = window.game.run; player.inventory.add('shard1', 7); window.game.saveRun(); return { x: player.x, count: player.inventory.count('shard1') }; });
    await page.send('Page.reload');
    await page.start();
    await page.evaluate(() => window.game.continueRun(1));
    await until(page, () => !window.game.loading.active);
    const back = await page.evaluate(() => { const { player } = window.game.run; return { x: player.x, count: player.inventory.count('shard1') }; });
    check(group, 'a page reload keeps the save', back.count === kept.count && Math.abs(back.x - kept.x) < 1, JSON.stringify([kept, back]));
    await page.shot(path.join(out, `${name}-desktop.png`));
    check(group, 'no browser errors', page.problems.length === 0, page.problems.slice(0, 3).join(' | '));
  } finally {
    await page.close();
  }
};

const phone = async (name, width, height, dpr) => {
  const userAgent = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36';
  const page = await openBrowser({ name, width, height, dpr, mobile: true, userAgent });
  const group = `phone ${width}x${height}`;
  try {
    check(group, 'game loads and reaches the map', await toMap(page));
    check(group, 'starts with touch controls', await page.evaluate(async () => (await import('/systems/TouchMode.js')).TouchMode.on));
    const stick = await place(page, 220, 500);
    let before = await read(page);
    await page.touch('touchStart', [{ ...stick, id: 1 }]);
    await page.touch('touchMove', [{ x: stick.x + 40, y: stick.y, id: 1 }]);
    await wait(500);
    const spot = await page.evaluate(async () => (await import('/ui/SkillCluster.js')).SkillCluster.place('dash'));
    const dash = await place(page, spot.x, spot.y);
    await page.touch('touchStart', [{ x: stick.x + 40, y: stick.y, id: 1 }, { ...dash, id: 2 }]);
    await wait(80);
    let after = await read(page);
    check(group, 'stick walks', after.x > before.x + 30, `${before.x} to ${after.x}`);
    check(group, 'dash works with the other thumb', after.dash < 2, after.dash);
    await page.touch('touchCancel', []);
    await wait(100);
    before = await read(page);
    await wait(250);
    after = await read(page);
    check(group, 'a cancelled touch stops walking', Math.hypot(after.x - before.x, after.y - before.y) < 2, `${after.x - before.x}`);
    await page.size(height, width, dpr);
    await until(page, () => window.game.turned, 3000);
    check(group, 'turning upright pauses', (await read(page)).paused && await page.evaluate(() => window.game.turned));
    await page.shot(path.join(out, `phone-${width}-upright.png`));
    await page.size(width, height, dpr);
    await wait(400);
    check(group, 'turning back returns to the paused game', (await read(page)).paused && !(await page.evaluate(() => window.game.turned)));
    await page.shot(path.join(out, `phone-${width}.png`));
    const clock = (await read(page)).clock;
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const audio = await page.evaluate(() => window.game.audio.context?.state ?? 'none');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await wait(200);
    check(group, 'going to the background and back keeps the game', (await read(page)).clock === clock, audio);
    check(group, 'no browser errors', page.problems.length === 0, page.problems.slice(0, 3).join(' | '));
  } finally {
    await page.close();
  }
};

const JOBS = { chrome: () => desktop('chrome'), edge: () => desktop('edge'), phone16: () => phone('chrome', 854, 480, 2), phone20: () => phone('edge', 915, 412, 2.6), tablet: () => phone('chrome', 1180, 820, 2) };
await Promise.all(Object.entries(JOBS).filter(([id]) => !only || only.includes(id)).map(async ([id, job]) => {
  try {
    await job();
  } catch (error) {
    check(id, 'the test itself ran', false, error.message.split('\n')[0]);
  }
}));
results.filter(({ passed }) => !passed).forEach(({ group, name, detail }) => console.log(`FAILED ${group}: ${name} ${detail.slice(0, 400)}`));
console.log(`Live browser checks: ${results.filter(({ passed }) => passed).length} of ${results.length} passed`);
process.exit(results.every(({ passed }) => passed) ? 0 : 1);

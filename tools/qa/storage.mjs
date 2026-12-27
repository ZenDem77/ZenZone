import { openBrowser, wait } from './browser.mjs';

const results = [];
const check = (name, passed, detail = '') => results.push({ name, passed: Boolean(passed), detail });

const full = async () => {
  const page = await openBrowser();
  try {
    await page.start();
    const at = await page.evaluate(() => {
      const { game } = window;
      Object.assign(game, { running: false });
      game.loading.instant = true;
      game.startRun('mage', 1, 'QA');
      for (let i = 0; i < 120; i++) game.update();
      game.saveRun();
      const before = localStorage.getItem('zenzone-slot-1') ?? Object.entries(localStorage).map(([, value]) => value).sort((a, b) => b.length - a.length)[0];
      let filled = 0;
      for (let size = 1 << 20; size >= 1;) {
        try {
          localStorage.setItem(`junk${filled}`, 'x'.repeat(size));
          filled += 1;
        } catch {
          size = Math.floor(size / 2);
        }
      }
      game.run.player.inventory.add?.('emberShard', 5);
      game.run.name = 'A much longer name than before';
      game.run.story.padding = 'y'.repeat(100);
      game.saveRun();
      const failed = game.saveFailed;
      const kept = Object.entries(localStorage).some(([key, value]) => !key.startsWith('junk') && value === before);
      for (let i = 0; i < filled; i++) localStorage.removeItem(`junk${i}`);
      game.saveRun();
      return { failed, kept, filled, recovered: !game.saveFailed };
    });
    check('full storage: saving again works once there is room', at.recovered, JSON.stringify(at));
    check('full storage: the last good save is kept or the new one is written', at.kept || !at.failed, JSON.stringify(at));
    check('full storage: no errors', page.problems.length === 0, page.problems[0]);
    console.log('full storage', at);
  } finally {
    await page.close();
  }
};

const tabs = async () => {
  const page = await openBrowser();
  try {
    await page.start();
    const at = await page.evaluate(async () => {
      const frame = Object.assign(document.createElement('iframe'), { src: '/?second' });
      document.body.append(frame);
      await new Promise((resolve) => { frame.onload = resolve; });
      const second = await frame.contentWindow.eval("import('/Game.js').then(({ Game }) => { const game = new Game(Object.assign(document.body.appendChild(document.createElement('canvas')), { id: 'other' })); return game; })");
      const first = window.game;
      for (const game of [first, second]) Object.assign(game, { running: false }).loading.instant = true;
      first.startRun('melee', 1, 'QA');
      first.saveRun();
      const loaded = second.continueRun(1);
      await new Promise((resolve) => setTimeout(resolve, 300));
      const stopped = first.otherTab.active && !second.otherTab.active;
      second.run.player.level = 12;
      second.saveRun();
      first.run.player.level = 7;
      first.saveRun();
      const { SaveSystem } = await import('/systems/SaveSystem.js');
      const { level } = SaveSystem.load(1);
      first.leaveOtherTab('play');
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { loaded, stopped, level, taken: first.run.player.level, swapped: second.otherTab.active && !first.otherTab.active };
    });
    console.log('two tabs', at);
    check('two tabs: the older one stops by itself', at.stopped);
    check('two tabs: newer progress is kept', at.level === 12, at.level);
    check('two tabs: Play here loads the newest save and stops the other', at.taken === 12 && at.swapped, JSON.stringify(at));
    check('two tabs: both open the save without errors', at.loaded && page.problems.length === 0, page.problems[0]);
  } finally {
    await page.close();
  }
};

const fullscreen = async () => {
  const page = await openBrowser();
  try {
    await page.start();
    const read = () => page.evaluate(() => Boolean(document.fullscreenElement));
    await page.evaluate(async () => {
      const { Fullscreen } = await import('/systems/Fullscreen.js');
      const button = Object.assign(document.body.appendChild(document.createElement('button')), { id: 'full' });
      button.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px;z-index:99999';
      button.addEventListener('click', () => { window.asked = document.fullscreenEnabled; Fullscreen.toggle(); });
      const real = Element.prototype.requestFullscreen;
      Element.prototype.requestFullscreen = function ask(options) {
        return real.call(this, options).catch((error) => { window.refused = error.message; throw error; });
      };
    });
    const toggle = async () => {
      await page.click(100, 100);
      await wait(900);
      return read();
    };
    const on = await toggle();
    const off = await toggle();
    const refused = await page.evaluate('window.refused ?? null');
    if (refused) console.log(`BLOCKED fullscreen: this browser refuses it without a window (${refused})`);
    else check('fullscreen turns on and off', on && !off, `on ${on} off ${off} allowed ${await page.evaluate("window.asked")}`);
    check('fullscreen: no errors', page.problems.length === 0, page.problems[0]);
  } finally {
    await page.close();
  }
};

const jobs = await Promise.allSettled([full(), tabs(), fullscreen()]);
jobs.filter(({ status }) => status === 'rejected').forEach(({ reason }) => check('the test itself ran', false, reason.message));
results.filter(({ passed }) => !passed).forEach(({ name, detail }) => console.log(`FAILED ${name} ${detail}`));
console.log(`Storage checks: ${results.filter(({ passed }) => passed).length} of ${results.length} passed`);
process.exit(results.every(({ passed }) => passed) ? 0 : 1);

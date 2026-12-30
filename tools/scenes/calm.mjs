const LOOKS = {
  katana: [[], ['duelist'], ['duelist', 'blademaster'], ['duelist', 'blademaster', 'kensei']],
  scythe: [[], ['laughing'], ['laughing', 'psycho'], ['laughing', 'psycho', 'death']],
  dagger: [[], ['shadowbound'], ['shadowbound', 'stormbound'], ['shadowbound', 'stormbound', 'umbra']],
};
const SIZE = 260;
const PICTURES = 180;
const CLEAR = 40;

const measure = async ({ classId, path, size, pictures, clear }) => {
  let clock = 1000;
  performance.now = () => clock;
  const { game } = window;
  game.startRun(classId, 1, 'Test');
  if (game.run.guide) game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  const state = game.currentState;
  const { player } = state;
  Object.assign(player, { levelCap: 100, level: 90 });
  if (path.length > 0) player.setPath(path, 4);
  player.hp = player.maxHp;
  Object.assign(state, { grantTitles: () => {}, camps: null, enemies: [] });
  state.spawner.update = () => {};
  player.moon?.set?.(6);
  player.blood?.set?.(1);
  player.current?.set?.(1);
  const step = (seconds) => {
    for (let tick = 0; tick < Math.round(seconds * 60); tick++) {
      clock += 1000 / 60;
      game.update();
    }
    game.render();
  };
  step(4);
  const canvas = document.querySelector('canvas');
  const small = document.createElement('canvas');
  small.width = size;
  small.height = size;
  const ctx = small.getContext('2d', { willReadFrequently: true });
  let before = null;
  let sum = 0;
  let most = 0;
  for (let picture = 0; picture <= pictures; picture++) {
    step(1 / 30);
    ctx.drawImage(canvas, canvas.width / 2 - size / 2, canvas.height / 2 - size / 2, size, size, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const light = new Float32Array(size * size);
    for (let at = 0; at < light.length; at++) light[at] = data[at * 4] * 0.2126 + data[at * 4 + 1] * 0.7152 + data[at * 4 + 2] * 0.0722;
    if (before) {
      let changed = 0;
      for (let at = 0; at < light.length; at++) if (Math.abs(light[at] - before[at]) > clear) changed++;
      sum += changed;
      most = Math.max(most, changed);
    }
    before = light;
  }
  return { average: Math.round(sum / pictures), most };
};

export default async (page) => {
  const only = process.env.CLASSES?.split(',');
  for (const [classId, paths] of Object.entries(LOOKS)) {
    if (only && !only.includes(classId)) continue;
    for (const path of paths) {
      const options = { classId, path, size: SIZE, pictures: PICTURES, clear: CLEAR };
      await page.open();
      const { average, most } = await page.evaluate(measure, options);
      console.log(`${classId} ${path.at(-1) ?? 'first step'}: ${average} pixels change per picture, ${most} at most`);
      await page.shot(`calm-${classId}-${path.length}`);
    }
  }
};

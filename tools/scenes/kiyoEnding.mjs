const BEATS = [0.9, 2.6, 3.5, 4.4, 5, 5.5, 5.9, 6.3, 6.7, 7.1];

const open = async () => {
  const [{ DeepPicture }, { DeepFlat }, { DEEP }] = await Promise.all([import(new URL('/cinematics/kiyo/DeepPicture.js', location.href)), import(new URL('/cinematics/kiyo/DeepFlat.js', location.href)), import(new URL('/data/kiyo/deep.js', location.href))]);
  const picture = new DeepPicture(DEEP.levels[1]);
  DeepPicture.programNames.forEach((name) => picture.compile(name));
  picture.build();
  while (!picture.settle()) await new Promise((done) => { setTimeout(done, 20); });
  Object.assign(window, { deepPicture: picture, DeepFlat });
};

const solid = (beat) => {
  const { ctx } = window.game;
  ctx.drawImage(window.deepPicture.render(beat), 0, 0, ctx.canvas.width, ctx.canvas.height);
};

const flat = (beat) => window.DeepFlat.render(window.game.ctx, beat);

export default async (page) => {
  await page.open();
  await page.evaluate(open);
  for (const [name, draw] of [['solid', solid], ['flat', flat]]) {
    for (const beat of BEATS) {
      await page.evaluate(draw, beat);
      await page.shot(`${name}-${beat.toFixed(1)}`);
    }
  }
};

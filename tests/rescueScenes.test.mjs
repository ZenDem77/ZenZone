import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap, until } from './helpers/adventure.mjs';
import { PSYCHO, arena } from './helpers/reaper.mjs';
import { recorder } from './helpers/recorder.mjs';
import { CONFIG } from '../data/config.js';
import { SOUNDS } from '../data/sounds.js';
import { RECORDINGS } from '../data/recordings.js';
import { BLESSINGS } from '../data/blessings.js';
import { TITLES } from '../data/titles.js';
import { BannerScene } from '../cinematics/BannerScene.js';
import { DawnScene } from '../cinematics/DawnScene.js';
import { GrinScene } from '../cinematics/GrinScene.js';
import { RescueScene } from '../cinematics/RescueScene.js';
import { TotemScene } from '../cinematics/TotemScene.js';
import { BlessingSystem } from '../systems/BlessingSystem.js';
import { Comfort } from '../systems/Comfort.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const TICK = 1 / 60;

const inDungeon = (setup) => {
  const { player } = setup;
  new BlessingSystem(player, { held: {}, offers: 0 }).attach();
  return setup;
};

const CASES = {
  notDoneYet: {
    Scene: GrinScene,
    make: () => arena(PSYCHO, { blood: 0.18 }),
    share: ({ player }) => player.notDoneYet.settings.share,
    guard: ({ player }) => player.notDoneYet.settings.guard,
    shout: ({ player }) => player.notDoneYet.settings.shout,
    sounds: ['heartbeat', 'grinBlood', 'grinOpen', 'grinCut'],
  },
  secondDawn: {
    Scene: DawnScene,
    make: () => {
      const setup = inDungeon(onMap(3, 80));
      setup.player.blessings.add('secondDawn');
      return setup;
    },
    share: () => BLESSINGS.secondDawn.amount,
    guard: () => BLESSINGS.secondDawn.guard,
    shout: () => 'Second Dawn',
    sounds: ['heartbeat', 'dawnNight', 'dawnRise', 'dawnBreak'],
  },
  lastOneStanding: {
    Scene: BannerScene,
    make: () => {
      const setup = inDungeon(onMap(3, 80));
      const { titles } = setup.game.run;
      titles.earn('lastOneStanding');
      titles.worn = ['lastOneStanding'];
      setup.player.title.refresh();
      return setup;
    },
    share: () => TITLES.lastOneStanding.amount,
    guard: () => TITLES.lastOneStanding.guard,
    shout: () => 'Last One Standing',
    sounds: ['heartbeat', 'bannerField', 'bannerPlant', 'bannerFly'],
  },
};

const strike = ({ game, state, player }) => {
  Object.assign(player, { guardUntil: -Infinity, invincibleUntil: -Infinity });
  DamageSystem.deal(null, player, { clock: game.clock, flat: 1e9, world: state });
};

const saved = (id) => {
  const setup = CASES[id].make();
  const { game, state, player } = setup;
  player.inventory.remove('totem', player.inventory.count('totem'));
  state.enemies = [];
  state.spawner.update = () => {};
  setup.played = [];
  const { sound } = state;
  state.sound = (name, options) => {
    setup.played.push(name);
    return sound.call(state, name, options);
  };
  strike(setup);
  run(game, TICK);
  return setup;
};

for (const [id, wanted] of Object.entries(CASES)) {
  test(`${id}: the game stands still for its own scene of about two seconds, then he is safe`, () => {
    const setup = saved(id);
    const { game, state, player, played } = setup;
    assert.ok(state.storyScene instanceof wanted.Scene);
    const { duration } = state.storyScene;
    assert.ok(duration >= 1.8 && duration <= 2.2);
    const { clock } = game;
    let frames = 0;
    for (; state.storyScene && frames < 300; frames++) {
      assert.equal(game.clock, clock);
      run(game, TICK);
      state.render(recorder());
    }
    assert.ok(Math.abs(frames * TICK - duration) < 0.06);
    assert.equal(player.hp, player.maxHp * wanted.share(setup));
    assert.ok(player.guardUntil >= clock + wanted.guard(setup) - 1e-6);
    assert.equal(player.feedback?.text, wanted.shout(setup));
    assert.deepEqual(played.filter((name) => wanted.sounds.includes(name)), wanted.sounds);
    for (const name of wanted.sounds.slice(1)) assert.ok(SOUNDS[name] && RECORDINGS[name], name);
  });

  test(`${id}: held keys go on after it, and it flashes once and less with Reduced Flashes`, () => {
    const { game, state } = saved(id);
    const flashes = (setup) => {
      const seen = [];
      const scene = setup.state.storyScene;
      while (setup.state.storyScene) {
        seen.push(scene.flash);
        run(setup.game, TICK);
      }
      return seen;
    };
    game.input.keysDown.add('KeyD');
    const bright = flashes({ game, state });
    assert.ok(game.input.keysDown.has('KeyD'));
    assert.equal(bright.filter((value, index) => value > 0 && !bright[index - 1]).length, 1);
    const calm = saved(id);
    Comfort.reduceFlashes = true;
    const quiet = flashes(calm);
    Comfort.reduceFlashes = false;
    assert.ok(Math.max(...quiet) < Math.max(...bright) * 0.3);
  });
}

test('every rescue has a scene of its own, and all share one base', () => {
  const scenes = [TotemScene, ...Object.values(CASES).map(({ Scene }) => Scene)];
  assert.equal(new Set(scenes).size, 4);
  for (const Scene of scenes) assert.ok(Scene.prototype instanceof RescueScene);
});

test('on a wide phone screen the scenes stay in the middle', () => {
  const { width } = CONFIG.canvas;
  const { state } = saved('secondDawn');
  CONFIG.canvas.width = 1500;
  const { middle } = state.storyScene;
  CONFIG.canvas.width = width;
  assert.equal(middle, 750);
});

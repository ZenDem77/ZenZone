import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { arena, clicks, dash, foe, guard, hold, release, STEPS, strike, tap, wait } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';
import { CONFIG } from '../data/config.js';
import { SOUNDS } from '../data/sounds.js';
import { RECORDINGS } from '../data/recordings.js';
import { DAGGER_ATTACK, DAGGER_HEAVY, DAGGER_SHADOWS } from '../data/dagger/combat.js';
import { DAGGER_DIM, DAGGER_GAUGE, DAGGER_PRINT } from '../data/dagger/effects.js';
import { DAGGER_SOUNDS } from '../data/dagger/sounds.js';
import { BoltFlash } from '../effects/dagger/BoltFlash.js';
import { CutLight } from '../effects/dagger/CutLight.js';
import { LinkGauge } from '../effects/dagger/LinkGauge.js';
import { Comfort } from '../systems/Comfort.js';

const TICK = 1 / 60;
const LINK = 1 / 3;
const root = path.resolve(import.meta.dirname, '..');

const collect = ({ game, state }, type) => {
  const started = [];
  const { effects } = state;
  const add = effects.add.bind(effects);
  effects.add = (effect) => {
    if (effect instanceof type) started.push({ at: game.clock, effect });
    return add(effect);
  };
  return started;
};

const listen = ({ game }) => {
  const played = [];
  game.audio.play = (name, options) => { played.push({ name, options, at: game.clock }); };
  return played;
};

const heavy = (setup, links) => {
  setup.player.current.set(links * LINK);
  hold(setup);
  wait(setup, DAGGER_HEAVY.phases[links].time + 0.06);
  release(setup);
  wait(setup, 1);
};

const surging = (enemy, state) => {
  Object.assign(enemy, { attackType: 'blue', attackStyle: 'surge' });
  enemy.beginWindup();
  assert.ok(enemy.surge && enemy.state === 'windup', state);
};

const draw = ({ game, state, player }) => {
  const ctx = recorder();
  player.renderHeavyPreview(ctx, game.clock, state);
  state.effects.renderUnder(ctx);
  player.renderSigns(ctx, game.clock, state);
  state.effects.renderWorld(ctx);
  player.render(ctx, game.clock);
  state.effects.renderOver(ctx);
  player.renderFeedback(ctx, game.clock);
  return ctx.seen;
};

test('lightning follows the table of the spec: none for clicks 1 to 3, one for click 4, then one, three and one', () => {
  const setup = arena(STEPS.umbra);
  foe(setup, 90);
  const bolts = collect(setup, BoltFlash);
  const each = [];
  clicks(setup, 4, () => {
    each.push(bolts.length);
    bolts.length = 0;
  });
  assert.deepEqual(each, [0, 0, 0, 1]);
  const sizes = [1, 2, 3].map((links) => {
    bolts.length = 0;
    heavy(setup, links);
    assert.equal(bolts.length, [0, 1, 3, 1][links], `${links} links`);
    assert.equal(new Set(bolts.map(({ at }) => at)).size, bolts.length, 'two bolts started in the same moment');
    return bolts[0].effect.bolt.size;
  });
  assert.ok(sizes[2] > sizes[0] * 2, 'Black Bolt is not the big one');
  heavy(setup, 0);
  bolts.length = 0;
  wait(setup, 1);
  assert.equal(bolts.length, 0);
});

test('shadows and follow-ups are thin cuts without lightning', () => {
  const setup = arena(STEPS.umbra);
  const enemy = foe(setup, 90);
  const bolts = collect(setup, BoltFlash);
  const cuts = collect(setup, CutLight);
  clicks(setup, 2);
  wait(setup, 0.5);
  assert.equal(cuts.length, 4, 'one for click 1, two for click 2 and one for its shadow');
  guard(setup);
  strike(setup, enemy, 'gold');
  wait(setup, 0.3);
  cuts.length = 0;
  clicks(setup, 1);
  assert.ok(setup.player.thrown.shown > 0, 'no chain while the dagger is in the enemy');
  clicks(setup, 1);
  assert.ok(cuts.length >= 2);
  assert.equal(bolts.length, 0);
  wait(setup, 0.4);
  assert.equal(setup.player.thrown.shown, 0, 'the chain stayed after the second click');
});

test('every cut is seen at the moment it hits, and in the air without an enemy', () => {
  const setup = arena([]);
  const enemy = foe(setup, 90);
  const cuts = collect(setup, CutLight);
  const hits = [];
  const { struck } = enemy;
  enemy.struck = (...given) => {
    hits.push(setup.game.clock);
    return struck.call(enemy, ...given);
  };
  tap(setup);
  wait(setup, 0.3);
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].at, hits[0]);
  setup.state.enemies = [];
  setup.player.string.reset();
  wait(setup, 1);
  cuts.length = 0;
  tap(setup);
  wait(setup, 0.3);
  assert.equal(cuts.length, 1);
});

test('the bar floats on the side away from the target and never covers it', () => {
  const player = { x: 400, y: 300, radius: 26.67, aimAngle: 0 };
  for (let turn = 0; turn < 36; turn++) {
    const angle = (turn / 36) * Math.PI * 2;
    const target = { x: 400 + Math.cos(angle) * 60, y: 300 + Math.sin(angle) * 60, radius: 30 };
    const spots = LinkGauge.spots(player, Math.atan2(target.y - player.y, target.x - player.x));
    assert.equal(spots.length, 3);
    for (const { x, y } of spots) {
      assert.ok((x - player.x) * (target.x - player.x) + (y - player.y) * (target.y - player.y) < 0, `${turn}: on the side of the target`);
      assert.ok(Math.hypot(x - target.x, y - target.y) > target.radius + DAGGER_GAUGE.size * 2, `${turn}: over the target`);
      assert.ok(Math.hypot(x - player.x, y - player.y) > player.radius + DAGGER_GAUGE.size, `${turn}: over the player`);
    }
  }
  const setup = arena(STEPS.umbra, { current: 0.5 });
  foe(setup, 0, 120);
  wait(setup, 1);
  const { gauge } = setup.player;
  assert.ok(Math.abs(Math.sin(gauge.angle) - 1) < 0.05, 'the bar does not turn with the target');
  assert.ok(gauge.shown > 0.9);
  setup.state.enemies = [];
  setup.player.current.set(0);
  wait(setup, 4);
  assert.ok(gauge.shown < 0.1, 'an empty bar stays on the screen without a fight');
});

test('each link shows its own share, and a full bar is one strike and then calm', () => {
  const setup = arena(STEPS.umbra, { current: 0.9 });
  foe(setup, 90);
  wait(setup, 0.5);
  assert.deepEqual(LinkGauge.shares(0.5).map((share) => Math.round(share * 100)), [100, 50, 0]);
  const played = listen(setup);
  const names = () => played.map(({ name }) => name).filter((name) => name.startsWith('link'));
  setup.player.current.set(0);
  wait(setup, 0.1);
  assert.deepEqual(names(), []);
  for (const [share, wanted] of [[0.2, []], [0.34, ['linkOne']], [0.7, ['linkOne', 'linkTwo']], [1, ['linkOne', 'linkTwo', 'linkFull']]]) {
    setup.player.current.set(share);
    wait(setup, 0.1);
    assert.deepEqual(names(), wanted);
  }
  wait(setup, 3);
  assert.deepEqual(names(), ['linkOne', 'linkTwo', 'linkFull'], 'a full bar keeps making noise');
});

test('while a blue attack charges, everything of the class drops to 35%', () => {
  const setup = arena(STEPS.umbra, { current: 1 });
  const { player, state } = setup;
  const enemy = foe(setup, 90);
  assert.equal(player.dimmed(state), 1);
  surging(enemy, state);
  assert.equal(player.dimmed(state), DAGGER_DIM.share);
  assert.equal(DAGGER_DIM.share, 0.35);
  wait(setup, 0.4);
  assert.ok(Math.abs(player.hushed - 0.35) < 0.02);
  const strongest = (hushed) => {
    const ctx = recorder();
    const bolt = new BoltFlash({ x: 0, y: 0 }, { x: 100, y: 0 }, { seed: 3, owner: { hushed } });
    bolt.render(ctx);
    return ctx.seen.most;
  };
  assert.ok(Math.abs(strongest(0.35) / strongest(1) - 0.35) < 0.01);
  enemy.alive = false;
  state.enemies = [];
  wait(setup, 0.5);
  assert.ok(player.hushed > 0.98);
});

test('no color of the class is the blue of the warning', () => {
  const parse = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const warning = parse(CONFIG.theme.telegraph.blue);
  const folder = path.join(root, 'data/dagger');
  for (const file of fs.readdirSync(folder)) {
    const colors = fs.readFileSync(path.join(folder, file), 'utf8').match(/#[\da-f]{6}/gi) ?? [];
    const least = ['effects.js', 'signs.js', 'domain.js'].includes(file) ? 60 : 45;
    for (const color of colors) assert.ok(Math.hypot(...parse(color).map((value, index) => value - warning[index])) > least, `${file}: ${color}`);
  }
});

test('nothing closed is ever drawn around an enemy, and every picture has valid numbers', () => {
  for (const [name, steps] of Object.entries(STEPS)) {
    for (const reduced of [false, true]) {
      const setup = arena(steps, { current: 1 });
      Comfort.reduceFlashes = reduced;
      const enemy = foe(setup, 90);
      foe(setup, 150, 60);
      const watch = (seconds) => {
        for (let left = Math.round(seconds / TICK); left > 0; left--) {
          wait(setup, TICK);
          for (const { x, y, radius } of draw(setup).round) {
            const theirs = Math.hypot(x - setup.player.x, y - setup.player.y) < setup.player.radius;
            const around = !theirs && Math.hypot(x - enemy.x, y - enemy.y) < enemy.radius * 0.7 && radius > enemy.radius * 0.8;
            assert.ok(!around, `${name}: a circle of ${radius.toFixed(0)} around the enemy`);
          }
        }
      };
      for (let click = 0; click < 4; click++) {
        tap(setup);
        watch(0.34);
      }
      guard(setup);
      strike(setup, enemy, 'gold');
      watch(0.2);
      for (let click = 0; click < 2; click++) {
        tap(setup);
        watch(0.34);
      }
      dash(setup);
      watch(0.2);
      for (const links of [3, 2, 1, 0]) {
        setup.player.current.set(links * LINK);
        hold(setup);
        watch(DAGGER_HEAVY.phases[links].time + 0.05);
        setup.game.input.mouse.buttons.delete('Mouse0');
        watch(0.7);
      }
    }
  }
  Comfort.reduceFlashes = false;
});

test('shadows stand flat and dark below the enemies, in the pose of their strike', () => {
  const setup = arena(STEPS.umbra);
  foe(setup, 90);
  clicks(setup, 1);
  tap(setup);
  wait(setup, 0.04);
  const [shadow] = setup.player.shadows.list;
  assert.equal(shadow.id, 'left');
  const { print } = shadow;
  assert.ok(print.pose && Number.isFinite(print.facing));
  assert.ok(print.at.x === shadow.x && print.at.y === shadow.y);
  const under = recorder();
  print.renderUnder(under);
  assert.ok(under.seen.count > 0 && under.seen.most <= DAGGER_PRINT.opacity + 1e-9);
  assert.equal(print.render, undefined, 'a shadow is drawn above the enemies');
  wait(setup, DAGGER_SHADOWS.after + DAGGER_PRINT.burn + 0.1);
  assert.ok(!print.alive);
});

test('Black Bolt looks into the eyes for 0.2s, and the zoom follows the Screen Shake setting', () => {
  const peaks = [0, 1].map((shake) => {
    const setup = arena(STEPS.umbra, { current: 1 });
    Comfort.shake = shake;
    foe(setup, 200);
    const zooms = [];
    const { camera } = setup.state;
    const { zoomPunch } = camera;
    camera.zoomPunch = (profile, at) => {
      zooms.push({ profile, at });
      zoomPunch.call(camera, profile, at);
    };
    hold(setup);
    wait(setup, 0.8);
    const eye = setup.player.body.eye(setup.game.clock);
    release(setup);
    const [first] = zooms;
    assert.ok(Math.hypot(first.at.x - eye.x, first.at.y - eye.y) < 6, 'not at the eyes');
    const { clock } = setup.game;
    wait(setup, 0.19);
    assert.ok(setup.game.clock - clock < 0.012, 'time went on');
    wait(setup, 0.1);
    assert.ok(setup.game.clock > clock + 0.05);
    return first.profile.peak;
  });
  Comfort.shake = 1;
  assert.equal(DAGGER_HEAVY.phases[3].eye.freeze, 0.2);
  assert.ok(peaks[0] < peaks[1], 'the zoom ignores the setting');
  assert.ok(peaks[1] > 1.8);
  for (const links of [1, 2]) assert.equal(DAGGER_HEAVY.phases[links].eye, undefined);
});

test('the lane of a held heavy shows where they will land, and nothing of the old charge ring is left', () => {
  const setup = arena(STEPS.umbra, { current: 1 });
  const enemy = foe(setup, 150);
  const rings = [];
  setup.state.effects.ring = (...given) => rings.push(given);
  hold(setup);
  wait(setup, 0.4);
  const { heavyVisual } = setup.player;
  const { to, reaches } = heavyVisual.lane(setup.player, setup.game.clock, setup.state);
  assert.ok(reaches);
  assert.ok(Math.hypot(to.x - enemy.x, to.y - enemy.y) < enemy.radius + setup.player.radius + DAGGER_ATTACK.stand.gap + 2);
  assert.ok(to.x > enemy.x, 'the lane does not go through the enemy');
  wait(setup, 0.5);
  release(setup);
  wait(setup, 0.6);
  assert.equal(rings.length, 0);
  assert.ok(Math.hypot(setup.player.x - to.x, setup.player.y - to.y) < 30, 'they landed somewhere else');
});

test('every sound comes at its moment, and none runs all the time', () => {
  const setup = arena(STEPS.umbra);
  const enemy = foe(setup, 90);
  const played = listen(setup);
  const heardAt = (name) => played.filter((entry) => entry.name === name).map(({ at }) => at);
  const started = setup.game.clock;
  clicks(setup, 3);
  assert.equal(heardAt('daggerRush').length, 1);
  assert.equal(heardAt('daggerCross').length, 2);
  played.length = 0;
  tap(setup);
  wait(setup, 0.3);
  const [[gone], [behind]] = [heardAt('daggerGone'), heardAt('daggerBehind')];
  assert.ok(behind - gone > 0.1 && behind - gone < 0.16, 'click 4 is a gap, then a crack');
  assert.ok(heardAt('daggerBehind').length === 1 && started < gone);
  for (const [links, name] of [[1, 'boltSpark'], [2, 'boltSurge'], [3, 'boltBlack']]) {
    played.length = 0;
    heavy(setup, links);
    assert.equal(heardAt(name).length, 1, name);
    assert.equal(heardAt('boltEye').length, links === 3 ? 1 : 0);
    for (let push = 1; push <= links; push++) assert.equal(heardAt(`boltPush${push}`).length, 1, `push ${push} of ${links}`);
  }
  for (const [perfect, elapsed, name] of [[false, 0.25, 'daggerParry'], [true, 0, 'daggerParryPerfect']]) {
    played.length = 0;
    wait(setup, 1);
    guard(setup, elapsed);
    strike(setup, enemy, 'gold');
    assert.equal(heardAt(name).length, 1, `${perfect} ${played.map((entry) => entry.name)}`);
    clicks(setup, 2);
    assert.equal(heardAt('daggerThrow').length, 1);
    assert.equal(heardAt('daggerBackstab').length, 1);
  }
  assert.equal(setup.player.heldSound(setup.game.clock), null);
  assert.equal(setup.player.hush(setup.game.clock), 0);
});

test('the chain clinks softly with every step', () => {
  const setup = arena([]);
  const played = listen(setup);
  setup.game.input.keysDown.add('KeyD');
  wait(setup, 2);
  setup.game.input.keysDown.delete('KeyD');
  const clinks = played.filter(({ name }) => name === 'chainStep').length;
  const steps = played.filter(({ name }) => name.startsWith('step')).length;
  assert.ok(steps > 3);
  assert.equal(clinks, steps);
  wait(setup, 0.5);
  played.length = 0;
  wait(setup, 2);
  assert.equal(played.filter(({ name }) => name === 'chainStep').length, 0);
});

test('every sound of the class has a recording, and no thunder is a beat', () => {
  for (const name of Object.keys(DAGGER_SOUNDS)) {
    assert.ok(SOUNDS[name], name);
    assert.ok(RECORDINGS[name], `${name} has no recording`);
  }
  const credits = fs.readFileSync(path.join(root, 'assets/audio/dagger/CREDITS.md'), 'utf8');
  for (const file of fs.readdirSync(path.join(root, 'assets/audio/dagger')).filter((name) => name.endsWith('.wav'))) assert.ok(credits.includes(`\`${file}\``), `${file} has no credit`);
});

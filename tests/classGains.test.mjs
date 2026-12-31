import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { ClassLook } from '../render/ClassLook.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { TouchMode } from '../systems/TouchMode.js';
import { ClassTab } from '../ui/character/ClassTab.js';

const RECT = { x: 0, y: 0, width: 640, height: 560 };
const onPage = (classId, path = []) => {
  const game = newRun(classId);
  const { currentState: state, run: { player } } = game;
  player.setPath(path);
  const tab = new ClassTab({ id: 'class', label: 'Class' });
  tab.onOpen({ player });
  const node = (id) => tab.nodes(RECT, player).find(({ stage }) => stage?.id === id);
  return { game, state, player, tab, node, parts: (id, simple = false) => tab.partsFor(node(id), player, simple) };
};
const PASSIVES = CLASSES.flatMap(({ paths }) => paths.flatMap((branch) => ClassSystem.branchStages(branch).flatMap(({ passive, extras }) => [passive, ...Object.values(extras ?? {})]))).filter(Boolean);
const own = new Set(PASSIVES.map(({ label }) => label));
const labels = (parts) => parts.map(({ kind, name }) => `${kind}: ${name}`);

test('every ability of every class carries its own label and shows only where it is gained', () => {
  try {
    for (const touch of [false, true]) {
      TouchMode.on = touch;
      const known = touch ? ['Heavy attack', 'Skill', 'Ultimate'] : ['Heavy attack', 'Skill (E)', 'Ultimate (Q)'];
      for (const { id, paths } of CLASSES) {
        for (const branch of paths) {
          for (const owned of [[], ...branch.finals.flatMap((final) => [1, 2, 3].map((length) => ClassSystem.fullPath(branch, length, final)))]) {
            const page = onPage(id, owned);
            for (const final of branch.finals) {
              for (const simple of [false, true]) {
                const steps = ClassSystem.fullPath(branch, 3, final).map((stage) => page.parts(stage, simple));
                const all = steps.flat();
                assert.ok(steps.every((parts) => parts.length > 0), id);
                assert.equal(new Set(all.map(({ name }) => name)).size, all.length, `${id} shows an ability twice`);
                for (const { kind, name, text } of all) {
                  assert.ok(known.includes(kind) || own.has(kind), `${name}: ${kind}`);
                  assert.ok(text && !/[{}]|undefined|NaN/.test(text), text);
                }
              }
            }
          }
        }
      }
    }
  } finally {
    TouchMode.on = false;
  }
});

test('every passive has a label of its own that says how it works', () => {
  assert.equal(PASSIVES.length, 22);
  assert.equal(own.size, PASSIVES.length);
  for (const { name, label } of PASSIVES) assert.ok(label && label !== name && !/passive|sense/i.test(label), name);
});

test('the special classes show every passive before and after the upgrade', () => {
  for (const path of [[], ['laughing'], ['laughing', 'psycho'], ['laughing', 'psycho', 'death']]) {
    const { parts } = onPage('scythe', path);
    assert.deepEqual(labels(parts('laughing')), ['Frenzy: Hysterics', 'Skill (E): Bloodletting']);
    assert.deepEqual(labels(parts('psycho')), ['Heavy attack: Encore', 'Combo streak: Worse and Worse', 'Tracking: Scent', 'Fear: Dread', 'Last stand: Not Done Yet']);
    assert.deepEqual(labels(parts('death')), ['Ultimate (Q): Agony Divine']);
  }
  for (const path of [[], ['duelist'], ['duelist', 'blademaster', 'kensei']]) {
    assert.deepEqual(labels(onPage('katana', path).parts('duelist')), ['Perfect streak: Unbroken', 'Foresight: Zanshin', 'Stealth: Unseen', 'Auto-dodge: Falling Petal']);
  }
  for (const path of [[], ['shadowbound'], ['shadowbound', 'stormbound', 'umbra']]) {
    const { parts } = onPage('dagger', path);
    assert.deepEqual(labels(parts('shadowbound')), ['Decoy: Second Shadow', 'Speed: Lightspeed', 'Confusion: Never There']);
    assert.deepEqual(labels(parts('stormbound')), ['Skill (E): Shackle', 'Carry over: Long Chain']);
    assert.deepEqual(labels(parts('umbra')), ['Ultimate (Q): Nowhere to Run', 'Second ultimate: Last Link']);
  }
});

test('a click on a tab shows that ability, and another upgrade starts at its first', () => {
  const { game, state, player, tab, node, parts } = onPage('scythe');
  const click = (place) => {
    Object.assign(game.input.mouse, place);
    game.input.pressed.push({ code: 'Mouse0', time: 0 });
    tab.update(game.input, RECT, { player, state });
    game.input.endTick();
  };
  const press = (index) => {
    const { x, y, width, height } = tab.tabRects(tab.detailRect(RECT, player), parts(tab.picked.stage.id).length)[index];
    click({ x: x + width / 2, y: y + height / 2 });
  };
  click(node('psycho'));
  press(3);
  assert.equal(tab.shownPart(), 3);
  click(node('laughing'));
  assert.equal(tab.shownPart(), 0);
  press(1);
  assert.equal(tab.shownPart(), 1);
});

test('each ability of an upgrade has its own tab inside the box, big enough for a finger', () => {
  for (const { id, paths } of CLASSES) {
    for (const branch of paths) {
      const { tab, player, parts } = onPage(id);
      const box = tab.detailRect(RECT, player);
      for (const stage of ClassSystem.branchStages(branch)) {
        const count = parts(stage.id).length;
        const tabs = tab.tabRects(box, count);
        assert.equal(tabs.length, count > 1 ? count : 0);
        tabs.forEach(({ x, y, width, height }, index) => {
          assert.ok(width >= 100 && height >= 48, `${stage.name} ${width} x ${height}`);
          assert.ok(x >= box.x && x + width <= box.x + box.width && y >= box.y && y + height <= box.y + box.height);
          if (index > 0) assert.ok(x > tabs[index - 1].x + tabs[index - 1].width);
        });
      }
    }
  }
});

test('pointing at another upgrade shows its first ability and keeps the chosen tab', () => {
  const { game, state, player, tab, node } = onPage('scythe');
  const point = ({ x, y }) => {
    Object.assign(game.input.mouse, { x, y });
    tab.update(game.input, RECT, { player, state });
  };
  tab.picked = node('psycho');
  tab.part = 3;
  point(node('laughing'));
  assert.equal(tab.shownPart(), 0);
  point({ x: 1, y: 1 });
  assert.equal(tab.shownPart(), 3);
});

test('a long description moves its lines closer and never runs under the buttons below it', () => {
  const { tab, player } = onPage('dagger');
  const box = tab.detailRect(RECT, player);
  const { padding, text, line } = tab.page.detail;
  const [button] = tab.tabRects(box, 3);
  assert.equal(tab.lineStep(box, 3, 2), line);
  for (const lines of [4, 5, 6]) {
    const last = box.y + padding + text + (lines - 1) * tab.lineStep(box, 3, lines);
    assert.ok(last < button.y, `${lines} lines end at ${last}, the buttons start at ${button.y}`);
  }
});

test('the small pictures of classes with a face look down or sideways, never up', () => {
  const { icons } = CONFIG.classLook;
  for (const id of ['scythe', 'dagger']) {
    const classDef = CLASSES.find((entry) => entry.id === id);
    const real = classDef.entity.renderIcon;
    const seen = [];
    classDef.entity.renderIcon = (ctx, look, place) => seen.push(place);
    try {
      ClassLook.renderIcon(null, classDef, [classDef.paths[0].id], 100, 100, 20, 0, 10);
    } finally {
      classDef.entity.renderIcon = real;
    }
    assert.ok(Math.sin(seen[0].angle) > 0, id);
    assert.ok(seen[0].y > 100, `${id} moves toward its face`);
    assert.equal(seen[0].angle, icons[id].angle);
  }
});

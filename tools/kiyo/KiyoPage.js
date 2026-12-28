import { DeepScene } from '../../cinematics/kiyo/DeepScene.js';
import { DeepSet } from '../../cinematics/kiyo/DeepSet.js';
import { DEEP } from '../../data/kiyo/deep.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LabGame } from '../ultimates/lab/LabGame.js';

const TEXT = {
  ready: 'Plays Kiyo’s scenes and the fight. Your saves are never touched here.',
  building: 'Building the 3D version…',
  playing: 'Playing.',
  broken: 'The 3D was stopped. The 2D version is carrying on.',
  failed: 'The 3D version doesn’t work here, so this is the 2D one.',
};
const ENDINGS = ['solid-full', 'solid-short', 'flat-full', 'flat-short'];

export class KiyoPage {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.panel = Object.fromEntries(['sight', 'fight', 'break', 'message', ...ENDINGS].map((id) => [id, document.getElementById(id)]));
  }

  start() {
    const press = (id, action) => this.panel[id].addEventListener('click', () => {
      this.panel[id].blur();
      action();
    });
    this.game.resize();
    press('sight', () => this.visit(false));
    press('fight', () => this.fight());
    press('break', () => this.breakSolid());
    ENDINGS.forEach((id) => press(id, () => this.end(id.startsWith('solid'), id.endsWith('full'))));
    this.say(TEXT.ready);
  }

  say(text) {
    this.panel.message.textContent = text;
  }

  visit(seen) {
    const { game } = this;
    const fresh = !game.running;
    game.enterRoom('melee');
    const { player } = game.run;
    game.run.difficulty = 3;
    Object.assign(player, { levelCap: 100, level: 85 });
    player.hp = player.maxHp;
    game.run.companion.found = true;
    game.run.story.violet = true;
    game.run.story.tell('arrive');
    game.run.kiyo.seen = seen;
    game.changeState('Map', { resume: true, rescale: true, player });
    const state = game.currentState;
    const { lake } = state.lair;
    Object.assign(player, state.lair.nearestShore({ x: lake.x - 1, y: lake.y }));
    state.camera.follow(player, state.map, 0);
    this.say(TEXT.playing);
    if (fresh) {
      game.running = true;
      game.lastFrameTime = performance.now() / 1000;
      requestAnimationFrame((time) => game.frame(time));
    }
    return state;
  }

  fight() {
    const state = this.visit(true);
    state.lair.wake(state);
  }

  async end(solid, full) {
    const state = this.visit(true);
    const set = new DeepSet();
    SceneMode.apply();
    SceneMode.flat = !solid;
    if (solid) {
      this.say(TEXT.building);
      while (!set.ready && SceneMode.status === 'solid') {
        set.tend(this.game);
        await new Promise((done) => { setTimeout(done, 10); });
      }
    }
    this.set = set;
    state.playScene(new DeepScene(state, state.lair, { full, set }));
    this.say(solid && !set.ready ? TEXT.failed : `${TEXT.playing} ${DEEP.times[full ? 'full' : 'short'].duration}s`);
  }

  breakSolid() {
    if (!this.set?.picture) return;
    this.set.picture.render = () => { throw new Error('Stopped on purpose'); };
    this.say(TEXT.broken);
  }
}

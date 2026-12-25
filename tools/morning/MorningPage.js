import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { LabGame } from '../ultimates/lab/LabGame.js';
import { LAB } from '../ultimates/data/lab.js';
import { PageEnding } from './PageEnding.js';

const CLASS_IDS = Object.keys(LAB.classes);

const TEXT = {
  ready: 'Plays the 3D ending scene and its titles. Enter skips a scene and Esc stops. Your saves are never touched here.',
  building: 'Building the 3D version…',
  solid: 'Playing in 3D. “Stop the 3D now” breaks it on purpose: the 2D version should carry on from the same moment.',
  flat: 'Playing in 2D.',
  broken: 'The 3D was stopped. The 2D version is carrying on.',
  failed: 'The 3D version doesn’t work here, so this is the 2D one. Reason: ',
};

export class MorningPage {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.ending = new PageEnding(this.game);
    this.game.states.Ending = this.ending;
    this.ending.onLeave = () => this.rest();
    this.classId = 'melee';
    this.busy = false;
    this.panel = Object.fromEntries(['play-flat', 'play-solid', 'break', ...CLASS_IDS.map((id) => `class-${id}`), 'message'].map((id) => [id, document.getElementById(id)]));
  }

  start() {
    const press = (id, action) => this.panel[id].addEventListener('click', () => {
      this.panel[id].blur();
      action();
    });
    this.game.resize();
    press('play-solid', () => this.play(true));
    press('play-flat', () => this.play(false));
    press('break', () => this.breakSolid());
    CLASS_IDS.forEach((id) => press(`class-${id}`, () => {
      this.classId = id;
      this.refresh();
    }));
    this.rest();
  }

  rest() {
    this.busy = false;
    this.refresh();
    this.say(TEXT.ready);
  }

  say(text) {
    this.panel.message.textContent = text;
  }

  async play(solid) {
    const { game, ending } = this;
    this.busy = true;
    SceneMode.flat = !solid;
    SceneMode.tell();
    this.refresh();
    game.enterRoom(this.classId);
    game.run.companion.found = true;
    ending.morning.free();
    if (solid) {
      this.say(TEXT.building);
      for (const step of ending.morning.steps(game, game.run)) {
        while (step() === LoadingScreen.WAIT) await MorningPage.breathe();
        await MorningPage.breathe();
      }
    }
    const { trouble, ready } = ending.morning;
    game.changeState('Ending', { run: game.run });
    this.say(solid && !ready ? `${TEXT.failed}${trouble?.message ?? ''}` : TEXT[solid ? 'solid' : 'flat']);
    this.refresh();
    game.lastFrameTime = performance.now() / 1000;
    game.running = true;
    requestAnimationFrame((time) => game.frame(time));
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  breakSolid() {
    this.ending.morning.picture.render = () => { throw new Error('Stopped on purpose'); };
    this.say(TEXT.broken);
    this.panel.break.disabled = true;
  }

  refresh() {
    const { panel, busy, classId, ending } = this;
    ['play-flat', 'play-solid', ...CLASS_IDS.map((id) => `class-${id}`)].forEach((id) => { panel[id].disabled = busy; });
    CLASS_IDS.forEach((id) => panel[`class-${id}`].setAttribute('aria-pressed', String(classId === id)));
    panel.break.disabled = !busy || !ending.morning.ready;
  }
}

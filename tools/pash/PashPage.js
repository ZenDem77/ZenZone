import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { LabGame } from '../ultimates/lab/LabGame.js';
import { StageState } from './StageState.js';

const SLOW = 0.3;
const SCENES = { oneFinger: 'One Finger', throughMirror: 'Through the Mirror' };
const TEXT = {
  building: 'Getting the scenes ready…',
  ready: 'Pick a scene to play it. Press it again to see it again. Your saves are never touched here.',
  solid: 'in 3D. “Stop the 3D now” breaks it on purpose: the 2D version should carry on from the same moment.',
  flat: 'in 2D.',
  broken: 'The 3D was stopped. The 2D version is carrying on.',
  failed: 'in 2D, because the 3D version doesn’t work here. Reason:',
};

export class PashPage {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.stage = new StageState(this.game);
    this.game.states.Arena = this.stage;
    this.stage.onLand = () => this.rest();
    this.chosen = { solid: true, short: false, slow: false };
    this.classId = CLASSES[0].id;
    this.met = null;
    this.busy = false;
    this.panel = Object.fromEntries(['oneFinger', 'throughMirror', 'solid', 'short', 'slow', 'break', 'classes', 'message'].map((id) => [id, document.getElementById(id)]));
    this.classes = CLASSES.map(({ id, name }) => ({ id, button: this.classButton(name) }));
  }

  classButton(name) {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = name;
    this.panel.classes.append(button);
    return button;
  }

  static pathOf(classId) {
    const [branch] = CLASSES.find(({ id }) => id === classId).paths;
    return ClassSystem.fullPaths(branch, 3)[0];
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  async start() {
    const press = (button, action) => button.addEventListener('click', () => {
      button.blur();
      action();
      this.refresh();
    });
    SceneMode.tell();
    this.game.resize();
    window.addEventListener('resize', () => this.game.resize());
    Object.keys(SCENES).forEach((kind) => press(this.panel[kind], () => this.play(kind)));
    Object.keys(this.chosen).forEach((id) => press(this.panel[id], () => { this.chosen[id] = !this.chosen[id]; }));
    press(this.panel.break, () => this.breakSolid());
    this.classes.forEach(({ id, button }) => press(button, () => { this.classId = id; }));
    this.busy = true;
    this.refresh();
    await this.prepare();
    this.run();
    this.rest();
  }

  run() {
    const { game } = this;
    game.lastFrameTime = performance.now() / 1000;
    if (game.running) return;
    game.running = true;
    requestAnimationFrame((time) => game.frame(time));
  }

  rest() {
    this.busy = false;
    document.body.classList.remove('playing');
    this.game.resize();
    this.say(TEXT.ready);
    this.refresh();
  }

  say(text) {
    this.panel.message.textContent = text;
  }

  async prepare() {
    const { stage, chosen } = this;
    SceneMode.flat = !chosen.solid;
    if (this.met !== this.classId) {
      this.say(TEXT.building);
      await PashPage.breathe();
      stage.meet(this.classId, PashPage.pathOf(this.classId));
      this.met = this.classId;
    }
    for (const step of stage.sceneWork()) {
      while (step() === LoadingScreen.WAIT) await PashPage.breathe();
      await PashPage.breathe();
    }
  }

  async play(kind) {
    const { stage, chosen } = this;
    this.busy = true;
    await this.prepare();
    stage.speed = chosen.slow ? SLOW : 1;
    document.body.classList.add('playing');
    this.game.resize();
    stage.play({ kind, short: chosen.short });
    const { isSolid } = stage.ultimateScene;
    const how = isSolid ? TEXT.solid : chosen.solid ? `${TEXT.failed} ${stage.breath.trouble?.message ?? 'unknown'}` : TEXT.flat;
    this.say(`${SCENES[kind]} ${how}`);
    this.refresh();
    this.run();
  }

  breakSolid() {
    this.stage.stopSolid();
    this.say(TEXT.broken);
  }

  refresh() {
    const { panel, busy, chosen, classes, classId, stage } = this;
    const all = [...Object.keys(SCENES), ...Object.keys(chosen)].map((id) => panel[id]);
    [...all, ...classes.map(({ button }) => button)].forEach((button) => { button.disabled = busy; });
    Object.entries(chosen).forEach(([id, on]) => panel[id].setAttribute('aria-pressed', String(on)));
    classes.forEach(({ id, button }) => button.setAttribute('aria-pressed', String(id === classId)));
    panel.break.disabled = !busy || !stage.ultimateScene?.view;
  }
}

import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { LabGame } from '../ultimates/lab/LabGame.js';
import { StarStage } from './StarStage.js';

const SLOW = 0.3;
const PLAYS = { answer: 'Sent back', cut: 'Hit', dodge: 'Dodged', self: 'Your turn: answer with parry or evade when the gold ring closes' };
const TEXT = {
  building: 'Getting the arena ready…',
  ready: 'Pick an ending to play the ultimate. Press it again to see it again. Your saves are never touched here.',
  solid: 'In 3D. “Stop the 3D now” breaks it on purpose: the 2D version should carry on from the same moment.',
  flat: 'In 2D.',
  broken: 'The 3D was stopped. The 2D version is carrying on.',
  failed: 'In 2D, because the 3D version doesn’t work here. Reason:',
};

export class YoriPage {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.stage = new StarStage(this.game);
    this.game.states.Arena = this.stage;
    this.stage.onLand = () => this.rest();
    this.chosen = { solid: true, second: false, high: false, slow: false };
    this.classId = CLASSES[0].id;
    this.met = null;
    this.busy = false;
    this.panel = Object.fromEntries([...Object.keys(PLAYS), ...Object.keys(this.chosen), 'break', 'classes', 'message'].map((id) => [id, document.getElementById(id)]));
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
    Object.keys(PLAYS).forEach((kind) => press(this.panel[kind], () => this.play(kind)));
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
    this.panel.message.textContent = TEXT.ready;
    this.refresh();
  }

  async prepare() {
    const { stage, chosen } = this;
    const fresh = this.met !== this.classId;
    SceneMode.flat = !chosen.solid;
    if (fresh) {
      this.panel.message.textContent = TEXT.building;
      await YoriPage.breathe();
      stage.meet(this.classId, YoriPage.pathOf(this.classId));
      this.met = this.classId;
    }
    for (const step of fresh ? stage.loadSteps() : stage.sceneWork()) {
      while (step() === LoadingScreen.WAIT) await YoriPage.breathe();
      await YoriPage.breathe();
    }
  }

  async play(kind) {
    const { stage, chosen } = this;
    this.busy = true;
    await this.prepare();
    stage.speed = chosen.slow ? SLOW : 1;
    document.body.classList.add('playing');
    this.game.resize();
    stage.play({ kind, ...chosen });
    this.panel.message.textContent = `${PLAYS[kind]}. ${this.how}`;
    this.refresh();
    this.run();
  }

  get how() {
    const { stage: { ultimateScene, breath }, chosen } = this;
    if (ultimateScene.isSolid) return TEXT.solid;
    return chosen.solid ? `${TEXT.failed} ${breath.trouble?.message ?? 'unknown'}` : TEXT.flat;
  }

  breakSolid() {
    this.stage.stopSolid();
    this.panel.message.textContent = TEXT.broken;
  }

  refresh() {
    const { panel, busy, chosen, classes, classId, stage } = this;
    const all = [...Object.keys(PLAYS), ...Object.keys(chosen)].map((id) => panel[id]);
    [...all, ...classes.map(({ button }) => button)].forEach((button) => { button.disabled = busy; });
    Object.entries(chosen).forEach(([id, on]) => panel[id].setAttribute('aria-pressed', String(on)));
    classes.forEach(({ id, button }) => button.setAttribute('aria-pressed', String(id === classId)));
    panel.break.disabled = !busy || !stage.breath?.picture || !chosen.solid;
  }
}

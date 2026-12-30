import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { ScoreShelf } from '../../cinematics/ultimates/ScoreShelf.js';
import { LabGame } from '../ultimates/lab/LabGame.js';
import { FieldState } from './FieldState.js';

const LOOKS = ['dawnbringer', 'warbringer', 'astralHunter', 'stormlord', 'wildSovereign', 'titanWarden', 'wildheart', 'cataclyst', 'winterborn', 'kensei', 'death', 'umbra', 'lastLink'];
const SECOND = { lastLink: 'umbra' };
const SLOW = 0.3;
const FOES = [{ type: 'elite', x: 200, y: 0 }, { type: 'common', x: 260, y: 70 }, { type: 'common', x: 170, y: -90 }, { type: 'legend', x: 330, y: -30 }];
const TEXT = {
  ready: 'Pick a class and play its ultimate. Your saves are never touched here.',
  building: 'Building the 3D version…',
  solid: 'Playing in 3D. “Stop the 3D now” breaks it on purpose: the 2D version should carry on from the same moment.',
  flat: 'Playing in 2D.',
  broken: 'The 3D was stopped. The 2D version is carrying on.',
  failed: 'The 3D version doesn’t work here, so this is the 2D one. Reason: ',
};

export class UltimatePage {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.field = new FieldState(this.game);
    this.game.states.Map = this.field;
    this.field.onLand = () => this.rest();
    this.look = LOOKS[0];
    this.slow = false;
    this.busy = false;
    this.shelves = { full: this.game.ultimates.scores, empty: new ScoreShelf() };
    this.panel = Object.fromEntries(['play-solid', 'play-flat', 'break', 'slow', 'message', ...LOOKS.map((id) => `look-${id}`)].map((id) => [id, document.getElementById(id)]));
  }

  start() {
    const press = (id, action) => this.panel[id].addEventListener('click', () => {
      this.panel[id].blur();
      action();
      this.refresh();
    });
    this.game.resize();
    press('play-solid', () => this.play(true));
    press('play-flat', () => this.play(false));
    press('break', () => this.breakSolid());
    press('slow', () => { this.slow = !this.slow; });
    LOOKS.forEach((id) => press(`look-${id}`, () => { this.look = id; }));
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

  arrange() {
    const { classDef, path } = CLASSES.flatMap((entry) => entry.paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3)).map((build) => ({ classDef: entry, path: build }))).find((entry) => entry.path.at(-1) === (SECOND[this.look] ?? this.look));
    this.game.running = false;
    this.game.startRun(classDef.id, 1);
    this.game.run.guide.skipped = true;
    this.game.guide.reset();
    this.field.closeGuide?.();
    this.field.arrange(path, FOES);
  }

  async play(solid) {
    const { game, field } = this;
    const { ultimates } = game;
    this.busy = true;
    SceneMode.flat = !solid;
    SceneMode.tell();
    this.arrange();
    ultimates.tend = () => {};
    if (solid) {
      this.say(TEXT.building);
      ultimates.trouble = null;
      ultimates.scores = this.shelves.full;
      for (const step of ultimates.steps(field)) {
        while (step() === LoadingScreen.WAIT) await UltimatePage.breathe();
        await UltimatePage.breathe();
      }
      const { score } = (SECOND[this.look] ? field.player.ultimate.last : field.player.ultimate).settings.solid;
      if (score) await ultimates.scores.prepare(score);
      if (this.slow) ultimates.scores = this.shelves.empty;
    } else ultimates.free();
    const ready = ultimates.isReady(field);
    field.speed = this.slow ? SLOW : 1;
    if (SECOND[this.look]) field.follow();
    field.cast();
    this.say(solid && !ready ? `${TEXT.failed}${ultimates.trouble?.message ?? ''}` : TEXT[solid ? 'solid' : 'flat']);
    this.refresh();
    game.lastFrameTime = performance.now() / 1000;
    game.running = true;
    requestAnimationFrame((time) => game.frame(time));
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  breakSolid() {
    this.game.ultimates.picture.render = () => { throw new Error('Stopped on purpose'); };
    this.say(TEXT.broken);
  }

  refresh() {
    const { panel, busy, look, slow, game } = this;
    ['play-solid', 'play-flat', 'slow', ...LOOKS.map((id) => `look-${id}`)].forEach((id) => { panel[id].disabled = busy; });
    LOOKS.forEach((id) => panel[`look-${id}`].setAttribute('aria-pressed', String(look === id)));
    panel.slow.setAttribute('aria-pressed', String(slow));
    panel.break.disabled = !busy || !this.field.ultimateScene?.view || game.ultimates.trouble !== null;
  }
}

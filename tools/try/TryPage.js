import { Game } from '../../Game.js';
import { CLASSES } from '../../data/classes.js';
import { ArenaRoster } from '../../systems/ArenaRoster.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const LEVELS = [{ level: 10, difficulty: 1 }, { level: 30, difficulty: 2 }, { level: 60, difficulty: 3 }, { level: 85, difficulty: 3 }];
const PLACES = [['map', 'Open map'], ['pash', 'Master Pash'], ['yori', 'Yori'], ['zen', 'Zen']];
const EXTRAS = [['charged', 'Ultimate always charged'], ['safe', 'HP never runs out']];

export class TryPage {
  constructor() {
    this.classes = CLASSES.filter(({ group }) => group === 'advanced').reverse();
    this.chosen = { classes: this.classes[0].id, steps: 3, places: 'map' };
    this.extras = new Set();
    this.game = null;
  }

  static steps({ paths: [first], name }) {
    const [final] = first.finals;
    return [{ name, path: [] }, { name: first.name, path: [first.id] }, { name: first.next.name, path: [first.id, first.next.id] }, { name: final.name, path: [first.id, first.next.id, final.id] }];
  }

  get classDef() {
    return this.classes.find(({ id }) => id === this.chosen.classes);
  }

  build() {
    this.row('classes', this.classes.map(({ id, name }) => [id, name]));
    this.row('steps', TryPage.steps(this.classDef).map(({ name }, index) => [index, `${name}, level ${LEVELS[index].level}`]));
    this.row('places', PLACES);
    this.buttons('extras', EXTRAS, (id) => this.extras.has(id), (id) => (this.extras.has(id) ? this.extras.delete(id) : this.extras.add(id)));
    document.getElementById('start').onclick = () => this.start();
  }

  row(kind, options) {
    this.buttons(kind, options, (id) => this.chosen[kind] === id, (id) => { this.chosen[kind] = id; });
  }

  buttons(kind, options, isChosen, choose) {
    document.getElementById(kind).replaceChildren(...options.map(([id, label]) => {
      const button = Object.assign(document.createElement('button'), { textContent: label, className: isChosen(id) ? 'chosen' : '' });
      button.onclick = () => {
        choose(id);
        this.build();
      };
      return button;
    }));
  }

  start() {
    const canvas = document.getElementById('game');
    document.getElementById('menu').hidden = true;
    canvas.hidden = false;
    ScreenFit.apply();
    PhoneSizes.apply();
    this.game = new Game(canvas);
    this.game.loading.instant = true;
    this.game.start();
    this.enter();
    setInterval(() => this.help(), 50);
  }

  enter() {
    const { game, classDef, chosen } = this;
    const { level, difficulty } = LEVELS[chosen.steps];
    game.startRun(classDef.id, 1, 'Test');
    game.run.guide.skipped = true;
    game.guide.reset();
    const { player } = game.run;
    game.run.difficulty = difficulty;
    player.levelCap = game.run.settings.levelCap;
    player.level = level;
    player.setPath(TryPage.steps(classDef)[chosen.steps].path, [0, 1, 3, 4][chosen.steps]);
    player.hp = player.maxHp;
    game.changeState('Map', { resume: true, rescale: true, player });
    if (chosen.places === 'zen') game.changeState('BossRoom', { player });
    const entry = ArenaRoster.shown().find(({ id }) => id === chosen.places);
    if (entry) game.currentState.sinkInto(entry);
  }

  help() {
    const { player } = this.game.run ?? {};
    if (!player?.alive) return;
    if (this.extras.has('safe')) player.hp = player.maxHp;
    if (this.extras.has('charged') && player.ultimate && !player.domain) Object.assign(player.ultimate, { charge: 1, readyAt: Math.min(player.ultimate.readyAt, this.game.clock) });
  }
}

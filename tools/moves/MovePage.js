import { getClass } from '../../data/classes.js';
import { LabGame } from '../ultimates/lab/LabGame.js';
import { LOOKS, MOVES, SPEEDS } from './moves.js';
import { MoveState } from './MoveState.js';

const wanted = new URLSearchParams(window.location.search).get('class');
const LEFT = MOVES[wanted] ? wanted : 'katana';
const SIDES = [LEFT, 'melee'];
const STEP = 1 / 60;

export class MovePage {
  constructor(canvases) {
    this.sides = SIDES.map((classId, index) => {
      const game = new LabGame(canvases[index]);
      const field = new MoveState(game);
      game.states.Move = field;
      return { classId, game, field, look: 0 };
    });
    this.move = MOVES[LEFT][0];
    this.speed = 1;
    this.playing = false;
    this.repeats = true;
    this.crowd = false;
    this.heard = 0;
    this.debt = 0;
    this.last = 0;
  }

  start() {
    const make = (parent, items) => {
      const row = document.getElementById(parent);
      return items.map(([label, action, pressed]) => {
        const button = document.createElement('button');
        button.textContent = label;
        button.className = pressed ? 'choice' : '';
        button.addEventListener('click', () => {
          button.blur();
          action();
          this.refresh();
        });
        row.append(button);
        return { button, pressed };
      });
    };
    this.buttons = [
      ...make('classes', Object.keys(MOVES).map((id) => [getClass(id).name, () => { window.location.search = `class=${id}`; }, () => id === LEFT])),
      ...make('moves', MOVES[LEFT].map((move) => [move.name, () => this.play(move), () => this.move === move])),
      ...make('speeds', [
        ...SPEEDS.map(([speed, label]) => [label, () => { this.speed = speed; this.playing = true; }, () => this.playing && this.speed === speed]),
        ['Next frame', () => { this.playing = false; this.tick(); }],
        ['Repeat', () => { this.repeats = !this.repeats; }, () => this.repeats],
        ['More enemies', () => { this.crowd = !this.crowd; this.play(this.move); }, () => this.crowd],
        ['Hear the left', () => this.hear(0), () => this.heard === 0],
        ['Hear the right', () => this.hear(1), () => this.heard === 1],
      ]),
      ...make('looks', this.sides.flatMap((side) => LOOKS[side.classId].map(([label], index) => [label, () => { side.look = index; this.play(this.move); }, () => side.look === index]))),
    ];
    this.sides.forEach(({ game }) => game.resize());
    window.addEventListener('resize', () => this.sides.forEach(({ game }) => game.resize()));
    this.hear(0);
    this.play(this.move);
    this.refresh();
    requestAnimationFrame((time) => this.frame(time));
  }

  hear(index) {
    this.heard = index;
    this.sides.forEach(({ game }, side) => {
      if (side === index) {
        delete game.audio.play;
        delete game.audio.syncBeds;
      } else Object.assign(game.audio, { play: () => null, syncBeds: () => {} });
    });
  }

  play(move) {
    this.move = move;
    this.playing = true;
    this.debt = 0;
    this.sides.forEach((side) => {
      const looks = LOOKS[side.classId];
      if (move.needs) side.look = Math.max(side.look, move.needs);
      side.game.running = false;
      side.game.changeState('Move', { classDef: getClass(side.classId), path: looks[side.look][1], move, crowd: this.crowd });
    });
  }

  tick() {
    this.sides.forEach(({ game }) => game.update());
    if (this.repeats && this.sides.every(({ field }) => field.ended)) this.play(this.move);
  }

  frame(time) {
    requestAnimationFrame((next) => this.frame(next));
    const passed = Math.min(0.1, (time - this.last) / 1000);
    this.last = time;
    if (this.playing) {
      this.debt += passed * this.speed;
      while (this.debt >= STEP) {
        this.debt -= STEP;
        this.tick();
      }
    }
    this.sides.forEach(({ game }) => game.render());
  }

  refresh() {
    this.buttons.forEach(({ button, pressed }) => { if (pressed) button.setAttribute('aria-pressed', String(pressed())); });
  }
}

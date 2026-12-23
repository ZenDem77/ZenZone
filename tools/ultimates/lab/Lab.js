import { LAB } from '../data/lab.js';
import { OnlyOneWorld } from '../../../cinematics/worldEnd/OnlyOneWorld.js';
import { Worldfall } from '../solid/Worldfall.js';
import { Workshop } from './Workshop.js';
import { LabGame } from './LabGame.js';

const VERSIONS = { flat: OnlyOneWorld, solid: Worldfall };

export class Lab {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.workshop = new Workshop(this.game, VERSIONS);
    this.classId = 'melee';
    this.kind = null;
    this.reported = null;
    this.panel = Object.fromEntries(['play-flat', 'play-solid', 'class-melee', 'class-ranged', 'pause', 'seek', 'time', 'message'].map((id) => [id, document.getElementById(id)]));
  }

  get room() {
    return this.game.states.BossRoom;
  }

  get scene() {
    return this.room.worldEnd;
  }

  async start() {
    this.game.begin(this.classId);
    this.listen();
    this.refresh();
    await this.workshop.prepare((text) => this.say(text));
    this.say(LAB.text.ready);
    this.refresh();
    this.watch();
  }

  say(text) {
    this.panel.message.textContent = text;
  }

  listen() {
    const { panel } = this;
    const press = (id, action) => panel[id].addEventListener('click', () => {
      panel[id].blur();
      action();
    });
    press('play-flat', () => this.play('flat'));
    press('play-solid', () => this.play('solid'));
    press('class-melee', () => this.chooseClass('melee'));
    press('class-ranged', () => this.chooseClass('ranged'));
    press('pause', () => this.togglePause());
    panel.seek.addEventListener('input', () => this.seek(Number(panel.seek.value)));
    panel.seek.addEventListener('change', () => panel.seek.blur());
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space') event.preventDefault();
    });
  }

  chooseClass(classId) {
    if (!this.workshop.ready) return;
    this.stop();
    this.classId = classId;
    this.game.enterRoom(classId);
    this.say(LAB.text.ready);
    this.refresh();
  }

  stop() {
    this.room.arrange();
    this.kind = null;
    this.reported = null;
  }

  play(kind) {
    if (!this.workshop.ready) return;
    this.stop();
    this.kind = kind;
    this.say(LAB.text.warning);
    this.room.warn(() => this.begin(kind));
    this.refresh();
  }

  begin(kind) {
    this.room.begin(VERSIONS[kind], this.workshop.assets[kind]);
    this.panel.seek.max = this.scene.duration;
    this.say(LAB.text[kind]);
    this.refresh();
  }

  togglePause() {
    if (!this.scene) return;
    this.room.hold(!this.room.held);
    this.refresh();
  }

  seek(time) {
    if (!this.scene) return;
    this.room.seek(time);
    this.refresh();
  }

  watch() {
    const { scene, panel } = this;
    if (scene) {
      if (document.activeElement !== panel.seek) panel.seek.value = scene.time;
      panel.time.textContent = `${scene.time.toFixed(1)} / ${scene.duration.toFixed(1)}s`;
      this.report(scene);
    } else if (this.kind && !this.room.omen) this.finish();
    requestAnimationFrame(() => this.watch());
  }

  report(scene) {
    if (!scene.landed || this.reported === scene) return;
    this.reported = scene;
    const { player } = this.room;
    const share = Math.round((scene.damage / player.maxHp) * 100);
    const { format } = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
    const lines = scene.parried ? LAB.text.parry : LAB.text.hit;
    const values = { damage: format(scene.damage), share };
    this.say(`${lines.replace(/\{(\w+)\}/g, (_, key) => values[key])}${player.hp <= 1 ? LAB.text.saved : ''}`);
  }

  finish() {
    this.kind = null;
    this.reported = null;
    this.refresh();
  }

  refresh() {
    const { panel, workshop, scene, classId, room } = this;
    const { ready, solidError } = workshop;
    panel['play-flat'].disabled = !ready;
    panel['play-solid'].disabled = !ready || Boolean(solidError);
    panel['class-melee'].disabled = !ready;
    panel['class-ranged'].disabled = !ready;
    panel['class-melee'].setAttribute('aria-pressed', String(classId === 'melee'));
    panel['class-ranged'].setAttribute('aria-pressed', String(classId === 'ranged'));
    panel.pause.disabled = !scene;
    panel.seek.disabled = !scene;
    panel.pause.textContent = scene && room.held ? 'Resume' : 'Pause';
    if (!scene) {
      panel.seek.value = 0;
      panel.time.textContent = '';
    }
  }
}

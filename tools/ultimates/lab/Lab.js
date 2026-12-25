import { LAB } from '../data/lab.js';
import { LabGame } from './LabGame.js';
import { Workshop } from './Workshop.js';

const CLASS_IDS = Object.keys(LAB.classes);

export class Lab {
  constructor(canvas) {
    this.game = new LabGame(canvas);
    this.workshop = new Workshop(this.game);
    this.classId = 'melee';
    this.kind = null;
    this.reported = null;
    this.panel = Object.fromEntries(['play-flat', 'play-solid', ...CLASS_IDS.map((id) => `class-${id}`), 'pause', 'seek', 'time', 'message'].map((id) => [id, document.getElementById(id)]));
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
    CLASS_IDS.forEach((id) => press(`class-${id}`, () => this.chooseClass(id)));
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
    this.room.warn(this.workshop.sets[kind], () => this.begin(kind));
    this.refresh();
  }

  begin(kind) {
    this.room.begin(this.workshop.sets[kind]);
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
    const { ready, sets } = workshop;
    panel['play-flat'].disabled = !ready || !sets.flat;
    panel['play-solid'].disabled = !ready || !sets.solid;
    CLASS_IDS.forEach((id) => {
      panel[`class-${id}`].disabled = !ready;
      panel[`class-${id}`].setAttribute('aria-pressed', String(classId === id));
    });
    panel.pause.disabled = !scene;
    panel.seek.disabled = !scene;
    panel.pause.textContent = scene && room.held ? 'Resume' : 'Pause';
    if (!scene) {
      panel.seek.value = 0;
      panel.time.textContent = '';
    }
  }
}

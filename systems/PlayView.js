import { PHONE_VIEW } from '../data/phoneSizes.js';
import { PhoneSizes } from './PhoneSizes.js';

export class PlayView {
  constructor(camera) {
    this.camera = camera;
    this.reset();
  }

  reset() {
    this.zoom = 1;
    this.held = 0;
    this.look = { x: 0, y: 0 };
  }

  static get on() {
    return PhoneSizes.on;
  }

  static casting(boss) {
    return Boolean(boss.casting || boss.ultimate?.casting || boss.remembering || boss.surge);
  }

  static matters(enemy, state) {
    if (!enemy.alive) return false;
    if (enemy === state.boss || enemy.state === 'windup' || enemy.state === 'busy') return true;
    return state.isFighting() && enemy === state.player.lock?.target;
  }

  fit({ x, y, radius }, room) {
    const { reach } = PHONE_VIEW;
    const { viewWidth, viewHeight } = this.camera;
    const aside = Math.abs(x - this.camera.x - viewWidth / 2);
    const away = Math.abs(y - this.camera.y - viewHeight / 2);
    if (Math.hypot(aside, away) > reach) return Infinity;
    return Math.min(viewWidth / 2 / (aside + radius + room.x), viewHeight / 2 / (away + radius + room.y));
  }

  wanted(state) {
    if (!PlayView.on || !state.comesClose) return 1;
    const { boss } = state;
    const fighting = Boolean(boss?.alive);
    if (fighting && PlayView.casting(boss)) return 1;
    const { close, least, room } = fighting ? PHONE_VIEW.boss : PHONE_VIEW.play;
    const shown = [state.player, ...state.enemies.filter((enemy) => PlayView.matters(enemy, state))];
    return Math.max(least, Math.min(close, ...shown.map((entity) => this.fit(entity, room))));
  }

  wantedLook({ boss, player: { viewPoint } }) {
    if (!PlayView.on || !boss?.alive) return { x: 0, y: 0 };
    return { x: (boss.x - viewPoint.x) / 2, y: (boss.y - viewPoint.y) / 2 };
  }

  snap(state) {
    this.held = 0;
    this.look = this.wantedLook(state);
    this.zoom = PlayView.on && state.comesClose ? PHONE_VIEW[state.boss ? 'boss' : 'play'].close : 1;
    this.apply();
  }

  update(dt, state) {
    const { hold, out, back, look } = PHONE_VIEW;
    const aim = this.wantedLook(state);
    const share = 1 - Math.exp(-look * dt);
    this.look.x += (aim.x - this.look.x) * share;
    this.look.y += (aim.y - this.look.y) * share;
    const wanted = this.wanted(state);
    this.held = wanted < this.zoom ? hold : Math.max(0, this.held - dt);
    if (wanted < this.zoom) this.zoom += (wanted - this.zoom) * (1 - Math.exp(-out * dt));
    else if (this.held <= 0) this.zoom += (wanted - this.zoom) * (1 - Math.exp(-back * dt));
    this.apply();
  }

  apply() {
    this.camera.restZoom = this.zoom;
    this.camera.rest();
  }
}

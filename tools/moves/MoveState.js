import { TUTORIAL_TRAINERS } from '../../data/enemies.js';
import { Enemy } from '../../entities/Enemy.js';
import { UltimateSet } from '../../cinematics/ultimates/solid/UltimateSet.js';
import { PracticeState } from '../../states/PracticeState.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { CROWD } from './moves.js';

const LEVEL = 60;

export class MoveState extends PracticeState {
  constructor(game) {
    super(game);
    this.script = [];
    this.step = 0;
    this.waited = 0;
    this.ended = false;
    this.queued = [];
  }

  enter({ classDef, path, move, crowd }) {
    const { clock } = this.game;
    if (move.flat !== undefined) SceneMode.flat = move.flat;
    this.script = move.steps;
    this.step = 0;
    this.waited = 0;
    this.ended = false;
    this.queued = [];
    this.release();
    this.room.build('defend', clock);
    this.room.setAttack(false);
    this.player = new classDef.entity(classDef, this.room.spawn.x, this.room.spawn.y - 30 + (move.far ?? 0));
    Object.assign(this.player, { level: LEVEL, levelCap: LEVEL });
    this.player.setPath(path, 4);
    this.player.hp = this.player.maxHp;
    this.player.moon?.set(move.moon);
    this.player.blood?.set(move.blood);
    this.player.current?.set(move.current);
    const tier = StatSystem.enemyTier('dummy', TUTORIAL_TRAINERS.dummy, LEVEL, 1);
    const { dummy } = this.room;
    this.enemies = [dummy, ...(crowd ? CROWD.map(([x, y]) => new Enemy('dummy', tier, LEVEL, dummy.x + x, dummy.y + y)) : [])];
    this.drops.clear();
    this.resetCombat();
    this.aim(move.zoom);
  }

  aim(zoom) {
    this.zoom = zoom;
    this.camera.baseZoom = zoom;
    this.camera.updateFeel(0);
    this.camera.follow(this.player, this.map);
    Object.assign(this.game.input.mouse, this.camera.worldToScreen(this.room.dummy));
  }

  endUltimate() {
    super.endUltimate();
    this.camera.baseZoom = this.zoom;
  }

  pause() {}

  handleHudInput() {}

  renderHudLayer() {}

  updateArea(dt, clock) {
    this.room.update(dt, clock, this, { dummyMode: 'none' }, this.game.input);
    this.enemies.forEach((enemy) => { enemy.hp = enemy.maxHp; });
    this.player.hp = this.player.maxHp;
    this.follow(dt);
  }

  follow(dt) {
    this.waited += dt;
    while (this.step < this.script.length && this.isDue(this.script[this.step][0])) {
      const [, act, ...values] = this.script[this.step++];
      this.waited = 0;
      this[act](...values);
    }
  }

  isDue(when) {
    if (typeof when === 'number') return this.waited >= when;
    if (when.loaded) return this.waited >= 0.7 && this.isLoaded;
    if (when.charged) return this.player.heavy.isFull(this.game.clock);
    const { dummy } = this.room;
    return dummy.state === 'windup' && dummy.cueRemaining() <= when.before;
  }

  get isLoaded() {
    const { ultimates } = this.game;
    return ultimates.isReady(this) || ultimates.trouble !== null || ultimates.lookOf(this) === null;
  }

  renew() {
    this.player.pathSkill.readyAt = this.game.clock;
  }

  press(code) {
    this.queued.push(code);
  }

  tap() {
    this.press('Mouse0');
    this.letGo = 2;
  }

  hold() {
    this.press('Mouse0');
  }

  release() {
    this.game.input.mouse.buttons.delete('Mouse0');
  }

  attack(type) {
    this.room.dummy.forceAttack(this, type, 'slash');
  }

  dash() {
    this.press('Mouse2');
  }

  guard() {
    this.press('Space');
  }

  skill() {
    this.press('KeyE');
  }

  rage() {
    const { ultimate } = this.player;
    if (ultimate?.isActive) ultimate.until = this.game.clock + ultimate.settings.duration;
  }

  end() {
    this.ended = true;
  }

  update(dt) {
    const { input, clock } = this.game;
    this.queued.splice(0).forEach((code) => {
      input.pressed.push({ code, time: clock });
      if (code === 'Mouse0') input.mouse.buttons.add(code);
    });
    if (this.letGo > 0 && --this.letGo === 0) this.release();
    super.update(dt);
  }

  renderOverlay() {}
}

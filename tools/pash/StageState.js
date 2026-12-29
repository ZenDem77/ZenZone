import { PashRehearsal } from '../../cinematics/pash/PashRehearsal.js';
import { ARENA_BOSSES } from '../../data/arenaBosses/index.js';
import { ArenaState } from '../../states/ArenaState.js';
import { ArenaVisit } from '../../systems/ArenaVisit.js';

const LEVEL = 85;
const HARD = 3;
const HUGE = 1e9;
const KINDS = ['oneFinger', 'throughMirror'];
const SPOT = { boss: -60, x: 110, y: 220 };

export class StageState extends ArenaState {
  constructor(game) {
    super(game);
    this.showsGuide = false;
    this.autosaves = false;
    this.speed = 1;
    this.onLand = null;
  }

  meet(classId, path) {
    const { game } = this;
    game.startRun(classId, 1);
    game.run.guide.skipped = true;
    game.guide.reset();
    game.currentState.closeGuide?.();
    game.run.difficulty = HARD;
    game.run.arena.visited = true;
    const { player } = game.run;
    Object.assign(player, { levelCap: 100, level: LEVEL });
    player.setPath(path, 4);
    player.hp = player.maxHp;
    game.ultimates.tend = () => {};
    const { x, y } = player;
    game.changeState('Arena', { player, entry: ARENA_BOSSES.find(({ id }) => id === 'pash'), snapshot: null, visit: new ArenaVisit(player, game.clock, { x, y }) });
    this.pose();
  }

  sceneWork() {
    this.breath.trouble = null;
    return [...this.breath.steps(this), ...PashRehearsal.steps(this)];
  }

  pose(kind = KINDS[0]) {
    const { map, player } = this;
    this.paused = false;
    this.fight({ intro: false });
    const { foe: boss } = this;
    const first = kind === KINDS[0];
    boss.brain.restUntil = Infinity;
    Object.assign(boss, { x: map.center.x, y: map.center.y + SPOT.boss, maxHp: HUGE, hp: HUGE, phase: first ? 1 : 2, robed: first });
    Object.assign(player, { x: boss.x + SPOT.x, y: boss.y + SPOT.y, guardUntil: -Infinity });
    boss.faceToward(player);
    this.look = this.wantedLook();
    this.endIntro();
  }

  play({ kind, short }) {
    if (this.ultimateScene) super.endUltimate();
    this.pose(kind);
    if (short) KINDS.forEach((name) => this.foe.scenesSeen.add(name));
    this.startBreath(this.foe);
  }

  stopSolid() {
    this.breath.picture.render = () => { throw new Error('Stopped on purpose'); };
  }

  pause() {}

  updateCinematic(realDt) {
    super.updateCinematic(realDt * this.speed);
  }

  endUltimate() {
    super.endUltimate();
    this.foe.brain.restUntil = Infinity;
    this.onLand?.();
  }
}

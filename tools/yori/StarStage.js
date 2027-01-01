import { ARENA_BOSSES } from '../../data/arenaBosses/index.js';
import { ArenaState } from '../../states/ArenaState.js';
import { ArenaVisit } from '../../systems/ArenaVisit.js';

const LEVEL = 85;
const HARD = 3;
const EARLY = 0.14;
const REST = 2.6;
const SPOTS = { low: { x: 60, y: 260 }, high: { x: -60, y: -420 } };

export class StarStage extends ArenaState {
  constructor(game) {
    super(game);
    this.showsGuide = false;
    this.autosaves = false;
    this.speed = 1;
    this.ending = null;
    this.playing = null;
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
    game.changeState('Arena', { player, entry: ARENA_BOSSES.find(({ id }) => id === 'yori'), snapshot: null, visit: new ArenaVisit(player, game.clock, { x, y }) });
    this.pose({});
  }

  sceneWork() {
    this.breath.trouble = null;
    return this.breath.steps(this);
  }

  stopSolid() {
    this.breath.picture.render = () => { throw new Error('Stopped on purpose'); };
  }

  pose({ second = false, high = false }) {
    const { map, player, game } = this;
    if (this.ultimateScene) super.endUltimate();
    this.paused = false;
    this.fight({ intro: false });
    const { foe: boss } = this;
    const spot = SPOTS[high ? 'high' : 'low'];
    Object.assign(boss, { dormantUntil: -Infinity, state: 'chasing', x: map.center.x, y: map.center.y - 60, hp: boss.maxHp * (second ? 0.3 : 0.8) });
    if (second) Object.assign(boss, { phase: 2, starsDone: 1, cracked: true, maskSeen: 'cracked' });
    Object.assign(player, { x: map.center.x + spot.x, y: map.center.y + spot.y, hp: player.maxHp, guardUntil: game.clock + 60 });
    this.hold();
    boss.faceToward(player);
    this.look = this.wantedLook();
    this.endIntro();
  }

  hold() {
    const { brain } = this.foe;
    brain.rest = () => Object.assign(brain, { combo: null, restUntil: Infinity });
    brain.rest();
  }

  play({ kind, second, high }) {
    this.pose({ second, high });
    const { foe: boss } = this;
    this.playing = { kind, calm: 0 };
    boss.hp = boss.leastHp;
    boss.startStar(this);
  }

  update(dt) {
    this.answer();
    super.update(dt);
    const { playing, foe: boss } = this;
    if (!playing || this.ultimateScene) return;
    playing.calm = boss.star ? 0 : playing.calm + dt;
    if (playing.calm < REST) return;
    this.playing = null;
    this.onLand?.();
  }

  answer() {
    const { playing, player, foe: boss, game } = this;
    if (!playing || boss.star?.stage !== 'flying') return;
    if (playing.kind !== 'dodge') player.guardUntil = -Infinity;
    if (playing.kind === 'answer' && !player.defend && this.goldHitIn(player) < EARLY) game.input.pressed.push({ code: 'Space', time: game.clock });
  }

  pause() {}

  updateCinematic(realDt) {
    super.updateCinematic(realDt * this.speed);
  }
}

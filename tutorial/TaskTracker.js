import { CONFIG } from '../data/config.js';

export class TaskTracker {
  constructor(task, baseline) {
    this.task = task;
    this.baseline = baseline;
    this.count = 0;
    this.lastDummyHp = null;
    this.lastPosition = null;
    this.warnedAt = -Infinity;
    this.startCounters = null;
    this.lastStaggerAt = null;
    this.watching = null;
  }

  get total() {
    const { task } = this;
    if (!task) return 0;
    if (task.goal) return CONFIG.tutorial.goals[task.goal];
    if (task.type === 'gates') return task.gates.length;
    return 1;
  }

  get done() {
    return this.task !== null && this.count >= this.total;
  }

  progressText(room) {
    if (!this.task) return '';
    if (this.task.type === 'rings') return `${room.rings.filter((ring) => ring.done).length} / ${room.rings.length}`;
    if (this.task.type === 'exhibits') return `${room.exhibits.filter((exhibit) => exhibit.visited).length} / ${room.exhibits.length}`;
    if (this.total > 1) return `${Math.min(this.count, this.total)} / ${this.total}`;
    return '';
  }

  update(state, input, clock) {
    if (!this.task || this.done) return;
    const { player, room } = state;
    this.startCounters ??= { defends: player.counters.defends, skills: player.counters.skills, ultimates: player.counters.ultimates, surges: room.dummy?.surgesBroken ?? 0, dodges: { ...player.counters.dodges } };
    this.lastStaggerAt ??= player.staggerStartedAt;
    const handlers = {
      press: () => this.task.codes.some((code) => input.wasPressed(code) || (input.stick && input.isDown(code))) && this.count++,
      rings: () => this.updateRings(room, player),
      hits: () => this.updateHits(room.dummy),
      heavyFull: () => player.heavy.charging && player.heavy.isFull(clock) && this.count++,
      heavyRelease: () => player.heavy.lastRelease?.full && player.heavy.lastRelease.time >= this.baseline && this.count++,
      heavyReady: () => player.heavy.lastRelease && player.heavy.isReady(clock) && this.count++,
      gates: () => this.updateGates(state, room, player, clock),
      dashRefilled: () => player.dashCharges >= CONFIG.dash.charges && this.count++,
      exhibits: () => this.updateExhibits(room, player),
      watch: () => this.updateWatch(room.dummy),
      dodge: () => this.updateDodge(room.dummy, player, clock),
      defend: () => { this.count = player.counters.defends - this.startCounters.defends; },
      skillUse: () => { this.count = player.counters.skills - this.startCounters.skills; },
      ultimateUse: () => { this.count = !state.ultimateScene ? player.counters.ultimates - this.startCounters.ultimates : this.count; },
      strikeBack: () => { this.count = room.dummy.surgesBroken - this.startCounters.surges; },
      skillReady: () => player.counters.skills > 0 && player.pathSkill.isReady(clock) && this.count++,
      stagger: () => this.updateStagger(player),
      kills: () => { this.count = room.targets.filter((target) => !target.alive).length; },
      collect: () => { this.count = player.counters.pickups - state.lessonStart.pickups; },
      levelUp: () => { this.count = player.level - state.lessonStart.level; },
      water: () => state.water.inWater(player) && this.count++,
      corners: () => { this.count = state.mapPreview.foundCount; },
      entrance: () => state.bossPreview.entrance?.touches(player) && this.count++,
      intro: () => state.bossPreview.introDone && this.count++,
    };
    handlers[this.task.type]?.();
    this.lastPosition = { x: player.x, y: player.y };
  }

  updateRings(room, player) {
    const next = room.rings.find((ring) => !ring.done);
    if (next?.contains(player)) next.done = true;
    if (room.rings.every((ring) => ring.done)) this.count = 1;
  }

  updateExhibits(room, player) {
    const near = room.nearestExhibit(player);
    if (near) near.visited = true;
    if (room.exhibits.every((exhibit) => exhibit.visited)) this.count = 1;
  }

  updateWatch(dummy) {
    if (!dummy) return;
    if (dummy.state === 'windup') {
      this.watching = dummy.attackType;
      return;
    }
    if (this.watching === this.task.attack) this.count++;
    this.watching = null;
  }

  updateDodge(dummy, player, clock) {
    if (!dummy) return;
    if (dummy.state === 'windup') {
      this.watching ??= { type: dummy.attackType, dodges: player.counters.dodges[dummy.attackType], staggerAt: player.staggerStartedAt };
      return;
    }
    const attack = this.watching;
    this.watching = null;
    if (!attack || attack.type !== this.task.attack) return;
    const dodgedThrough = player.counters.dodges[attack.type] > attack.dodges;
    const dashedAway = player.dashedRecently(clock) && player.staggerStartedAt === attack.staggerAt;
    if (dodgedThrough || dashedAway) this.count++;
  }

  updateStagger(player) {
    if (player.staggerStartedAt === this.lastStaggerAt) return;
    this.lastStaggerAt = player.staggerStartedAt;
    if (player.staggerType === this.task.attack) this.count++;
  }

  updateHits(dummy) {
    if (!dummy) return;
    if (this.lastDummyHp !== null && dummy.hp < this.lastDummyHp - 1e-6) this.count++;
    this.lastDummyHp = dummy.hp;
  }

  updateGates(state, room, player, clock) {
    const index = this.task.gates.find((gateIndex) => !room.gates[gateIndex].done);
    if (index === undefined || !this.lastPosition) return;
    const gate = room.gates[index];
    if (!gate.crossed(this.lastPosition, player)) return;
    if (player.isDashing(clock)) {
      gate.done = true;
      this.count++;
      return;
    }
    if (clock - this.warnedAt > 1) {
      this.warnedAt = clock;
      state.warnWalkedThrough();
    }
  }

  target(state) {
    const { room } = state;
    const type = this.task?.type;
    if (type === 'rings') return { world: room.rings.find((ring) => !ring.done) };
    if (['hits', 'watch', 'dodge', 'strikeBack', 'defend', 'stagger'].includes(type)) return { world: room.dummy };
    if (type === 'exhibits') return { world: room.exhibits.find((exhibit) => !exhibit.visited) };
    if (type === 'gates') {
      const index = this.task.gates.find((gateIndex) => !room.gates[gateIndex].done);
      return index === undefined ? null : { world: { x: room.gates[index].x, y: room.gates[index].y - room.gates[index].halfLength } };
    }
    if (type === 'kills') return { world: room.targets.find((target) => target.alive) };
    if (type === 'collect') return state.drops.drops[0] ? { world: state.drops.drops[0] } : null;
    if (type === 'water') return { world: state.water.ponds[0] };
    if (type === 'entrance') return { world: state.bossPreview.entrance };
    if (type === 'corners') return { screen: state.mapPreview.nextCornerPoint() };
    if (type === 'intro') return null;
    if (type === 'skillReady') return { icon: 'skill' };
    if (type === 'heavyReady') return { icon: 'attack' };
    if (type === 'dashRefilled') return { icon: 'dash' };
    return { keys: true };
  }
}

export class SceneRehearsals {
  constructor() {
    this.done = new Set();
    this.queue = [];
  }

  steps(state) {
    const Rehearsal = state.player?.pathSkill?.settings.scene?.rehearsal;
    if (!Rehearsal || this.done.has(Rehearsal)) return [];
    return [...new Rehearsal(state).steps(), () => { this.done.add(Rehearsal); }];
  }

  tend(state) {
    if (state.cinematic) return false;
    if (this.queue.length === 0) this.queue = this.steps(state);
    if (this.queue.length === 0) return false;
    this.queue.shift()();
    return true;
  }
}

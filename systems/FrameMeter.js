import { FRAME_RATE } from '../data/frameRate.js';

const { kept, recent, spike, spikeLeast, lowest } = FRAME_RATE.meter;

export class FrameMeter {
  constructor() {
    this.gaps = new Float64Array(kept);
    this.works = new Float64Array(kept);
    this.reset();
  }

  reset() {
    this.count = 0;
    this.spikes = 0;
    this.longest = 0;
  }

  note(gap, work, goal) {
    if (!Number.isFinite(gap) || gap <= 0) return;
    const at = this.count % kept;
    this.gaps[at] = gap;
    this.works[at] = work;
    this.count++;
    this.longest = Math.max(this.longest, gap);
    if (gap > Math.max(spikeLeast, spike / goal)) this.spikes++;
  }

  static get memory() {
    const used = globalThis.performance?.memory?.usedJSHeapSize;
    return used ? used / 1048576 : null;
  }

  newest() {
    let time = 0;
    let frames = 0;
    let work = 0;
    while (frames < Math.min(this.count, kept) && time < recent) {
      const at = (this.count - 1 - frames) % kept;
      time += this.gaps[at];
      work += this.works[at];
      frames++;
    }
    return { fps: frames / time, frameMs: (time / frames) * 1000, workMs: (work / frames) * 1000 };
  }

  summary() {
    const held = Math.min(this.count, kept);
    if (held === 0) return null;
    const sorted = [...this.gaps.subarray(0, held)].sort((a, b) => b - a);
    const slow = sorted.slice(0, Math.max(1, Math.round(held * lowest)));
    const sum = (list) => list.reduce((total, gap) => total + gap, 0);
    return { ...this.newest(), average: held / sum(sorted), low: slow.length / sum(slow), worstMs: this.longest * 1000, spikes: this.spikes, memory: FrameMeter.memory };
  }
}

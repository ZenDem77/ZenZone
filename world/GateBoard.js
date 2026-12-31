import { BLESSINGS } from '../data/blessings.js';
import { DUNGEON_RANKS, DUNGEON_THEMES, GATE_RULES, STORY_GATE } from '../data/dungeons.js';

const isWhole = (value, min = 0, max = Infinity) => Number.isInteger(value) && value >= min && value <= max;

export class GateBoard {
  constructor(data = null) {
    this.area = typeof data?.area === 'string' ? data.area : null;
    this.open = (Array.isArray(data?.open) ? data.open : []).filter(GateBoard.isGate).map(GateBoard.cleanGate);
    this.waiting = (Array.isArray(data?.waiting) ? data.waiting : []).filter(Number.isFinite);
    this.nextId = Math.max(1, ...this.open.map((gate) => gate.id + 1));
  }

  static freshProgress() {
    return { floor: 0, picks: [0], cleared: false, fallen: [], pending: 0, offers: 0, held: {}, dawnUsed: false, looted: false, hurt: false, standUsed: false, tossed: null };
  }

  static isGate(gate) {
    return Boolean(gate) && isWhole(gate.id, 1) && Object.hasOwn(DUNGEON_RANKS, gate.rank) && Object.hasOwn(DUNGEON_THEMES, gate.theme)
      && Number.isFinite(gate.x) && Number.isFinite(gate.y) && isWhole(gate.seed) && isWhole(gate.level, 1);
  }

  static cleanGate({ id, rank, theme, x, y, seed, level, story, extra, progress }) {
    return { id, rank, theme, x, y, seed, level, story: story === true, extra: extra === true && story !== true, progress: GateBoard.cleanProgress(progress, DUNGEON_RANKS[rank].rooms) };
  }

  static cleanProgress(data, rooms) {
    const fresh = GateBoard.freshProgress();
    if (!data || !isWhole(data.floor, 0, rooms)) return fresh;
    const picks = Array.isArray(data.picks) ? data.picks : [];
    const held = Object.entries(BLESSINGS).filter(([id, { max }]) => isWhole(data.held?.[id], 1, max)).map(([id]) => [id, data.held[id]]);
    return {
      floor: data.floor,
      picks: Array.from({ length: data.floor + 1 }, (_, index) => (picks[index] === 1 ? 1 : 0)),
      cleared: data.cleared === true,
      fallen: (Array.isArray(data.fallen) ? data.fallen : []).filter((index) => isWhole(index)),
      pending: isWhole(data.pending) ? data.pending : 0,
      offers: isWhole(data.offers) ? data.offers : 0,
      held: Object.fromEntries(held),
      dawnUsed: data.dawnUsed === true,
      looted: data.looted === true,
      hurt: data.hurt === true,
      standUsed: data.standUsed === true,
      tossed: isWhole(data.tossed) ? data.tossed : null,
    };
  }

  static isRegular({ story, extra }) {
    return !story && !extra;
  }

  static untouched({ progress }) {
    return progress.floor === 0 && !progress.cleared && progress.fallen.length === 0;
  }

  static levelFor(rank, playerLevel, cap) {
    return GateBoard.levelIn(DUNGEON_RANKS[rank], playerLevel, cap);
  }

  static storyLevel(playerLevel, cap) {
    return GateBoard.levelIn(STORY_GATE, playerLevel, cap);
  }

  static levelIn({ levelOffset = 0, levels }, playerLevel, cap) {
    return Math.min(cap, levels[1], Math.max(levels[0], playerLevel + levelOffset));
  }

  static isBeaten(gate) {
    return gate.progress.cleared && gate.progress.floor === DUNGEON_RANKS[gate.rank].rooms;
  }

  enterArea(area, difficulty) {
    const slots = GATE_RULES.difficulties[difficulty]?.slots ?? 0;
    if (this.area !== area) {
      this.open = [];
      this.waiting = [];
    }
    this.area = area;
    const regular = this.open.filter(GateBoard.isRegular).slice(0, slots);
    this.open = [...regular, ...this.open.filter((gate) => !GateBoard.isRegular(gate))];
    this.waiting = this.waiting.slice(0, slots - regular.length);
    while (regular.length + this.waiting.length < slots) this.waiting.push(0);
  }

  tick(dt) {
    this.waiting = this.waiting.map((left) => Math.max(0, left - dt));
  }

  hurry(time) {
    this.waiting = this.waiting.map((left) => Math.min(left, time));
  }

  get isDue() {
    return this.waiting.some((left) => left <= 0);
  }

  postpone(time) {
    this.waiting = this.waiting.map((left) => (left <= 0 ? time : left));
  }

  add(gate) {
    const slot = this.waiting.findIndex((left) => left <= 0);
    if (slot >= 0) this.waiting.splice(slot, 1);
    return this.place(gate);
  }

  place(gate) {
    const added = { id: this.nextId++, progress: GateBoard.freshProgress(), story: false, extra: false, ...gate };
    this.open.push(added);
    return added;
  }

  get story() {
    return this.open.find((gate) => gate.story) ?? null;
  }

  get extra() {
    return this.open.find((gate) => gate.extra) ?? null;
  }

  addExtra(gate) {
    return this.place({ ...gate, extra: true });
  }

  addStory(gate) {
    return this.place({ ...gate, story: true });
  }

  removeStory() {
    this.open = this.open.filter((gate) => !gate.story);
  }

  refreshLevels(playerLevel, cap, from = {}) {
    const levelOf = ({ rank, story }) => (story ? GateBoard.storyLevel(playerLevel, cap) : GateBoard.levelFor(rank, playerLevel, cap));
    const isShut = (gate) => GateBoard.isRegular(gate) && GateBoard.untouched(gate) && playerLevel < (from[gate.rank] ?? 1) && gate.level !== levelOf(gate);
    const shut = this.open.filter(isShut);
    this.open = this.open.filter((gate) => !shut.includes(gate));
    this.waiting.push(...shut.map(() => 0));
    this.open.filter(GateBoard.untouched).forEach((gate) => { gate.level = gate.extra ? Math.min(gate.level, levelOf(gate)) : levelOf(gate); });
  }

  find(id) {
    return this.open.find((gate) => gate.id === id) ?? null;
  }

  clear(id) {
    const cleared = this.find(id);
    if (!cleared) return;
    this.open = this.open.filter((gate) => gate.id !== id);
    if (GateBoard.isRegular(cleared)) this.waiting.push(GATE_RULES.respawn);
  }

  static resetProgress(gate) {
    const { floor, picks } = gate.progress;
    Object.assign(gate.progress, GateBoard.freshProgress(), gate.story ? { floor, picks } : {});
  }

  serialize() {
    return {
      area: this.area,
      open: this.open.map((gate) => ({ ...gate, progress: { ...gate.progress, picks: [...gate.progress.picks], fallen: [...gate.progress.fallen], held: { ...gate.progress.held } } })),
      waiting: [...this.waiting],
    };
  }
}

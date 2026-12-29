import { CONFIG } from '../data/config.js';
import { Discoveries } from './Discoveries.js';
import { GateBoard } from './GateBoard.js';
import { QuestLog } from './QuestLog.js';
import { TitleBook } from './TitleBook.js';
import { CompanionLog } from './CompanionLog.js';
import { StoryLog } from './StoryLog.js';
import { ArenaLog } from './ArenaLog.js';
import { KiyoLog } from './KiyoLog.js';
import { BondSystem } from '../systems/BondSystem.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { GuideRecord } from '../guide/GuideRecord.js';
import { ScrollRecord } from '../scroll/ScrollRecord.js';

export class Run {
  constructor(classId, slot) {
    this.classId = classId;
    this.slot = slot;
    this.name = '';
    this.savedAt = 0;
    this.difficulty = 1;
    this.playtime = 0;
    this.player = null;
    this.bossesDefeated = [];
    this.crystalsClaimed = [];
    this.legendsSinceCrystal = 0;
    this.guide = GuideRecord.completed();
    this.scroll = new ScrollRecord(null, classId);
    this.discoveries = new Discoveries();
    this.gates = new GateBoard();
    this.quests = new QuestLog();
    this.titles = new TitleBook();
    this.companion = new CompanionLog();
    this.story = new StoryLog();
    this.kiyo = new KiyoLog();
    this.arena = new ArenaLog();
    this.keepsakes = [];
    this.waystone = null;
    this.lucky = false;
  }

  static restore(data, slot) {
    const run = new Run(data.classId, slot);
    run.name = data.name;
    run.savedAt = data.savedAt;
    run.difficulty = data.difficulty;
    run.playtime = data.playtime;
    run.bossesDefeated = [...(data.bossesDefeated ?? [])];
    run.crystalsClaimed = [...data.crystalsClaimed];
    run.legendsSinceCrystal = data.legendsSinceCrystal;
    run.guide = new GuideRecord(data.guide);
    run.scroll = new ScrollRecord(data.scroll, data.classId);
    run.discoveries = new Discoveries(data.discoveries);
    run.gates = new GateBoard(data.gates);
    run.quests = new QuestLog(data.quests);
    run.titles = new TitleBook(data.titles);
    run.companion = new CompanionLog(data.companion);
    run.story = new StoryLog(data.story);
    run.kiyo = new KiyoLog(data.kiyo);
    run.arena = new ArenaLog(data.arena);
    run.keepsakes = KEEPSAKE_IDS.filter((id) => Array.isArray(data.keepsakes) && data.keepsakes.includes(id));
    run.waystone = Run.cleanWaystone(data.waystone);
    run.lucky = data.lucky === true;
    if (!data.companion) BondSystem.credit(run);
    return run;
  }

  static cleanWaystone(data) {
    if (typeof data?.area !== 'string' || !Number.isFinite(data.x) || !Number.isFinite(data.y)) return null;
    return { area: data.area, x: data.x, y: data.y };
  }

  get bossDefeated() {
    return this.bossesDefeated.includes(this.difficulty);
  }

  markBossDefeated() {
    if (!this.bossDefeated) this.bossesDefeated.push(this.difficulty);
  }

  get settings() {
    return CONFIG.difficulty.levels[this.difficulty - 1];
  }

  get difficultyName() {
    return Run.difficultyName(this.difficulty);
  }

  static difficultyName(difficulty) {
    return CONFIG.difficulty.levels[difficulty - 1]?.name ?? String(difficulty);
  }

  get maxDifficulty() {
    return CONFIG.difficulty.levels.length;
  }

  advanceDifficulty() {
    this.difficulty = Math.min(this.difficulty + 1, this.maxDifficulty);
  }

  addPlaytime(seconds) {
    this.playtime += seconds;
  }

  get formattedPlaytime() {
    return Run.formatTime(this.playtime);
  }

  static formatTime(totalSeconds) {
    const total = Math.floor(totalSeconds);
    const hours = Math.floor(total / 3600);
    const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const seconds = String(total % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
  }
}

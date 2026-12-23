import { CONFIG } from '../data/config.js';
import { Discoveries } from './Discoveries.js';
import { GateBoard } from './GateBoard.js';
import { QuestLog } from './QuestLog.js';
import { TitleBook } from './TitleBook.js';
import { GuideRecord } from '../guide/GuideRecord.js';

export class Run {
  constructor(classId, slot) {
    this.classId = classId;
    this.slot = slot;
    this.difficulty = 1;
    this.playtime = 0;
    this.player = null;
    this.bossesDefeated = [];
    this.crystalsClaimed = [];
    this.legendsSinceCrystal = 0;
    this.guide = GuideRecord.completed();
    this.discoveries = new Discoveries();
    this.gates = new GateBoard();
    this.quests = new QuestLog();
    this.titles = new TitleBook();
    this.totemLevel = null;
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

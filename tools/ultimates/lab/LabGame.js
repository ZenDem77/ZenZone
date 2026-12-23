import { Game } from '../../../Game.js';
import { CONFIG } from '../../../data/config.js';
import { getClass } from '../../../data/classes.js';
import { SaveSystem } from '../../../systems/SaveSystem.js';
import { TitleEffect } from '../../../systems/TitleEffect.js';
import { Run } from '../../../world/Run.js';
import { LAB } from '../data/lab.js';
import { LabBossRoom } from './LabBossRoom.js';

export class LabGame extends Game {
  constructor(canvas) {
    super(canvas);
    this.loading.instant = true;
    this.states.BossRoom = new LabBossRoom(this);
  }

  saveRun() {
    return false;
  }

  recordDeath() {}

  resize() {
    const { width, height } = CONFIG.canvas;
    const box = this.canvas.parentElement.getBoundingClientRect();
    const scale = Math.min(box.width / width, box.height / height);
    this.canvas.style.width = `${Math.floor(width * scale)}px`;
    this.canvas.style.height = `${Math.floor(height * scale)}px`;
  }

  enterRoom(classId) {
    const { slot, save, classes, difficulty } = LAB;
    localStorage.setItem(SaveSystem.slotKey(slot), JSON.stringify({ ...save, classId, classPath: classes[classId] }));
    const data = SaveSystem.load(slot);
    const classDef = getClass(classId);
    this.run = new Run(classId, slot);
    this.run.difficulty = difficulty;
    const player = new classDef.entity(classDef, 0, 0);
    SaveSystem.applyToPlayer(data, player);
    player.title = new TitleEffect(player, this.run.titles);
    player.title.refresh();
    player.levelCap = this.run.settings.levelCap;
    player.difficulty = difficulty;
    this.run.player = player;
    this.changeState('BossRoom', { player });
  }

  begin(classId) {
    this.enterRoom(classId);
    this.running = true;
    this.lastFrameTime = performance.now() / 1000;
    requestAnimationFrame((time) => this.frame(time));
  }
}

import { DeviceStorage } from '../systems/DeviceStorage.js';

export class TutorialProgress {
  constructor() {
    this.reload();
  }

  reload() {
    const data = DeviceStorage.loadTutorialProgress();
    this.simpleMode = data.simpleMode;
    this.finished = new Set(data.finished);
    this.hidePrompt = data.hidePrompt;
  }

  isFinished(lessonId) {
    return this.finished.has(lessonId);
  }

  markFinished(lessonId) {
    this.finished.add(lessonId);
    this.save();
  }

  setSimpleMode(enabled) {
    this.simpleMode = enabled;
    this.save();
  }

  setHidePrompt(hidden) {
    this.hidePrompt = hidden;
    this.save();
  }

  save() {
    DeviceStorage.saveTutorialProgress({ simpleMode: this.simpleMode, finished: [...this.finished], hidePrompt: this.hidePrompt });
  }
}

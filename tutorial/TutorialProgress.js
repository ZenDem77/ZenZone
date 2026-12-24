import { SaveSystem } from '../systems/SaveSystem.js';

export class TutorialProgress {
  constructor() {
    const data = SaveSystem.loadTutorialProgress();
    this.simpleMode = data.simpleMode;
    this.finished = new Set(data.finished);
    this.guideStarted = data.guideStarted;
    this.words = new Set(data.words);
  }

  isFinished(lessonId) {
    return this.finished.has(lessonId);
  }

  markFinished(lessonId) {
    this.finished.add(lessonId);
    this.save();
  }

  unlock(termId) {
    if (this.words.has(termId)) return;
    this.words.add(termId);
    this.save();
  }

  setSimpleMode(enabled) {
    this.simpleMode = enabled;
    this.save();
  }

  markGuideStarted() {
    if (this.guideStarted) return;
    this.guideStarted = true;
    this.save();
  }

  save() {
    SaveSystem.saveTutorialProgress({ simpleMode: this.simpleMode, finished: [...this.finished], guideStarted: this.guideStarted, words: [...this.words] });
  }
}

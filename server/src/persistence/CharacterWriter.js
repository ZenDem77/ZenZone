import { CONFIG } from '../../../data/config.js';
import { SaveFormat } from '../../../systems/SaveFormat.js';
import { CharacterRows } from './CharacterRows.js';

export class CharacterWriter {
  constructor(store, userId, slot, source, revision = 1) {
    this.store = store;
    this.userId = userId;
    this.slot = slot;
    this.source = source;
    this.revision = revision;
    this.progressTimer = null;
    this.momentTimer = null;
    this.lastProgressKey = null;
    this.chain = Promise.resolve();
    this.writes = 0;
    this.failures = 0;
  }

  start() {
    this.lastProgressKey = this.source.progressKey();
    this.momentTimer = setInterval(() => this.saveMoment(), CONFIG.net.persistence.momentInterval * 1000);
  }

  check() {
    const key = this.source.progressKey();
    if (key === this.lastProgressKey) return;
    this.lastProgressKey = key;
    if (this.progressTimer) return;
    this.progressTimer = setTimeout(() => {
      this.progressTimer = null;
      this.saveProgress();
    }, CONFIG.net.persistence.progressBatch * 1000);
  }

  columns(withMoment) {
    const record = this.source.progress();
    if (!SaveFormat.isValid(record)) return null;
    this.revision++;
    const columns = { ...CharacterRows.progressColumns(record), revision: this.revision };
    if (withMoment) columns.moment = this.source.moment();
    return columns;
  }

  saveProgress() {
    return this.enqueue(this.columns(false));
  }

  saveMoment() {
    return this.enqueue(this.columns(true));
  }

  enqueue(columns) {
    if (!columns) {
      this.failures++;
      return this.chain;
    }
    this.chain = this.chain.then(async () => {
      try {
        await this.store.write(this.userId, this.slot, columns);
        this.writes++;
      } catch (error) {
        this.failures++;
        console.error(`save ${this.userId}/${this.slot}: ${error.message}`);
      }
    });
    return this.chain;
  }

  async flush() {
    clearTimeout(this.progressTimer);
    this.progressTimer = null;
    this.lastProgressKey = this.source.progressKey();
    return this.saveMoment();
  }

  async stop() {
    clearInterval(this.momentTimer);
    this.momentTimer = null;
    await this.flush();
  }
}

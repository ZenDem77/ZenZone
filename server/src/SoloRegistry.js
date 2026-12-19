import { CONFIG } from '../../data/config.js';

export class SoloRegistry {
  constructor() {
    this.rooms = new Map();
    this.onChange = () => {};
  }

  active(userId) {
    const room = this.rooms.get(userId);
    return Boolean(room) && !room.holding;
  }

  get count() {
    return this.rooms.size;
  }

  async claim(userId, room) {
    const previous = this.rooms.get(userId);
    this.rooms.set(userId, room);
    this.onChange(userId);
    if (previous && previous !== room) await previous.closeSession(CONFIG.net.closeCodes.replaced);
  }

  held(userId, slot) {
    const room = this.rooms.get(userId);
    return room?.ownsHeld(slot) ? room : null;
  }

  adopt(userId, room) {
    this.rooms.set(userId, room);
    this.onChange(userId);
  }

  get holding() {
    return [...this.rooms.values()].filter((room) => room.holding).length;
  }

  release(userId, room) {
    if (this.rooms.get(userId) !== room) return;
    this.rooms.delete(userId);
    this.onChange(userId);
  }

  async closeFor(userId, code) {
    const room = this.rooms.get(userId);
    if (room) await room.closeSession(code);
  }
}

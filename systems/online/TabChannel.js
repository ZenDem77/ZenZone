import { CONFIG } from '../../data/config.js';

export class TabChannel {
  constructor() {
    this.channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(CONFIG.online.handoff.channel) : null;
    this.answering = true;
    this.waiting = null;
    this.channel?.addEventListener('message', (event) => {
      if (event.data === 'ping' && this.answering) this.channel.postMessage('pong');
      else if (event.data === 'pong') this.waiting?.();
    });
  }

  otherTabOpen() {
    if (!this.channel) return Promise.resolve(false);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.waiting = null;
        resolve(false);
      }, CONFIG.online.handoff.wait * 1000);
      this.waiting = () => {
        clearTimeout(timer);
        this.waiting = null;
        resolve(true);
      };
      this.channel.postMessage('ping');
    });
  }
}

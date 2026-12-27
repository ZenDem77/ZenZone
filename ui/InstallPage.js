import { INSTALL_LINK, INSTALL_SIZE, INSTALL_TEXT, INSTALL_WAIT } from '../data/installText.js';
import { Device } from '../systems/Device.js';

export class InstallPage {
  constructor(place) {
    this.place = place;
    this.offer = null;
    this.asked = false;
    this.step = InstallPage.firstStep();
  }

  static get needed() {
    return Device.phone && Device.released && !Device.installed;
  }

  static firstStep() {
    if (Device.iphone) return Device.insideApp ? 'safari' : 'iphone';
    return Device.insideApp ? 'chrome' : 'ready';
  }

  static get chromeLink() {
    const { host, pathname } = window.location;
    return `intent://${host}${pathname}#Intent;scheme=https;package=com.android.chrome;end`;
  }

  start() {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.receive(event);
    });
    window.addEventListener('appinstalled', () => this.show('done'));
    this.place.hidden = false;
    this.show(this.step);
  }

  receive(offer) {
    this.offer = offer;
    if (this.step === 'waiting' || this.step === 'steps') this.show('ready');
  }

  async press() {
    if (!this.offer) {
      this.show('waiting');
      setTimeout(() => {
        if (this.step === 'waiting') this.show('steps');
      }, INSTALL_WAIT);
      return;
    }
    const { offer } = this;
    this.offer = null;
    offer.prompt();
    const { outcome } = await offer.userChoice;
    if (this.step !== 'done') this.show(outcome === 'accepted' ? 'adding' : 'ready');
  }

  show(step) {
    this.step = step;
    const { note, steps = [], foot = '' } = INSTALL_TEXT[step];
    const make = InstallPage.make;
    this.place.replaceChildren(...[
      make('h1', INSTALL_TEXT.title),
      make('h2', INSTALL_TEXT.subtitle),
      step === 'ready' && this.button(),
      step === 'chrome' && Object.assign(make('a', INSTALL_LINK), { href: InstallPage.chromeLink }),
      make('div', InstallPage.fill(note)),
      steps.length > 0 && InstallPage.list(steps),
      foot && make('small', InstallPage.fill(foot)),
    ].filter(Boolean));
  }

  button() {
    const button = InstallPage.make('button', INSTALL_TEXT.button);
    button.addEventListener('click', () => this.press());
    return button;
  }

  static fill(text) {
    return text.replace('{size}', INSTALL_SIZE);
  }

  static make(tag, text) {
    return Object.assign(document.createElement(tag), { textContent: text });
  }

  static list(steps) {
    const list = document.createElement('ol');
    list.append(...steps.map((text) => InstallPage.make('li', text)));
    return list;
  }
}

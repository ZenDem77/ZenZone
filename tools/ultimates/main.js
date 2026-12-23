import { SafeStorage } from './lab/SafeStorage.js';
import { Lab } from './lab/Lab.js';

if (SafeStorage.install()) {
  window.lab = new Lab(document.getElementById('game'));
  window.lab.start();
} else {
  document.getElementById('message').textContent = 'This browser won’t let the page work on a copy of your saves, so it stopped before starting.';
}

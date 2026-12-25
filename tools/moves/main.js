import { SafeStorage } from '../ultimates/lab/SafeStorage.js';
import { MovePage } from './MovePage.js';

if (SafeStorage.install()) {
  window.page = new MovePage([document.getElementById('left'), document.getElementById('right')]);
  window.page.start();
} else {
  document.getElementById('message').textContent = 'This browser won’t let the page work on a copy of your saves, so it stopped before starting.';
}

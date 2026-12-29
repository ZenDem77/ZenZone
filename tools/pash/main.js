import { SafeStorage } from '../ultimates/lab/SafeStorage.js';
import { PashPage } from './PashPage.js';

if (SafeStorage.install()) {
  window.page = new PashPage(document.getElementById('game'));
  window.page.start();
} else {
  document.getElementById('message').textContent = 'This browser won’t let the page work on a copy of your saves, so it stopped before starting.';
}

import { SafeStorage } from '../ultimates/lab/SafeStorage.js';
import { TryPage } from './TryPage.js';

if (SafeStorage.install()) {
  window.page = new TryPage();
  window.page.build();
} else {
  document.getElementById('message').textContent = 'This browser won’t let the page work on a copy of your saves, so it stopped before starting.';
  document.getElementById('start').hidden = true;
}

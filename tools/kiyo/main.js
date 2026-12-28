import { SafeStorage } from '../ultimates/lab/SafeStorage.js';
import { KiyoPage } from './KiyoPage.js';

if (SafeStorage.install()) {
  window.page = new KiyoPage(document.getElementById('game'));
  window.page.start();
}

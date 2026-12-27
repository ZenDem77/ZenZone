import { AppUpdates } from './systems/AppUpdates.js';
import { PhoneSizes } from './systems/PhoneSizes.js';
import { ScreenFit } from './systems/ScreenFit.js';
import { InstallPage } from './ui/InstallPage.js';

const canvas = document.getElementById('game');

if (InstallPage.needed) {
  canvas.remove();
  new InstallPage(document.getElementById('install')).start();
  new AppUpdates().start();
} else {
  ScreenFit.apply();
  PhoneSizes.apply();
  const { Game } = await import('./Game.js');
  const game = new Game(canvas);
  game.start();
  new AppUpdates(game).start();
}

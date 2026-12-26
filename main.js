import { Game } from './Game.js';
import { AppUpdates } from './systems/AppUpdates.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.start();
new AppUpdates(game).start();

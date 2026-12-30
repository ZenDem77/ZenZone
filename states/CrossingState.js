import { ARRIVAL_TEXT, WORLD_TEXT } from '../data/crossing.js';
import { WorldCrossing } from '../cinematics/crossing/WorldCrossing.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { LevelPlanner } from '../systems/LevelPlanner.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { MaterialWorth } from '../systems/MaterialWorth.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { State } from './State.js';

export class CrossingState extends State {
  enter({ player, crystalGained = false }) {
    const { run, tutorialProgress } = this.game;
    const from = run.difficulty;
    this.fades = MaterialWorth.fades(from);
    if (this.fades) LevelSystem.levelUpFully(player);
    this.fades &&= LevelPlanner.stacksOf(player.inventory, from).some(({ item }) => item.difficulty <= from);
    run.advanceDifficulty();
    this.player = player;
    this.crystalGained = crystalGained;
    player.resetMotion();
    player.levelCap = run.settings.levelCap;
    player.difficulty = run.difficulty;
    player.heal(player.maxHp);
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, CheckpointSystem.recordEntry(player));
    this.game.saveRun();
    this.game.guide.dismissTryIt();
    this.game.states.Map.enter({ resume: true, rescale: true, player });
    this.trip = new WorldCrossing({ player, from, to: run.difficulty, simple: tutorialProgress.simpleMode });
  }

  get cinematic() {
    return true;
  }

  loadSteps() {
    return this.game.states.Map.loadSteps();
  }

  loadInfo() {
    const { simpleMode } = this.game.tutorialProgress;
    return { title: TutorialText.pick(WORLD_TEXT.between, simpleMode), subtitle: TutorialText.pick(WORLD_TEXT.pulled, simpleMode), theme: 'arena', difficulty: this.game.run.difficulty, simple: simpleMode };
  }

  updateCinematic() {}

  updateRealtime(realDt) {
    this.trip.update(realDt);
    if (!this.trip.finished) return;
    const { run } = this.game;
    this.game.changeState('Map', { resume: true, rescale: true, player: this.player, arrival: [this.crystalGained && ARRIVAL_TEXT.crystal, ARRIVAL_TEXT[run.difficulty], this.fades && ARRIVAL_TEXT.materials].filter(Boolean) });
  }

  render(ctx) {
    this.trip.render(ctx);
  }
}

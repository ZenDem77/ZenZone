import { DoorPlay } from '../cinematics/memories/DoorPlay.js';
import { FireworksPlay } from '../cinematics/memories/FireworksPlay.js';
import { LightsPlay } from '../cinematics/memories/LightsPlay.js';
import { NightPlay } from '../cinematics/memories/NightPlay.js';
import { PracticePlay } from '../cinematics/memories/PracticePlay.js';
import { RacePlay } from '../cinematics/memories/RacePlay.js';
import { CinematicOverlay } from '../cinematics/CinematicOverlay.js';
import { getClass } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { MEMORY_RULES } from '../data/memories.js';
import { MEMORIES_TEXT } from '../data/storyText.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { Song } from '../systems/Song.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TouchMode } from '../systems/TouchMode.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { UiSounds } from '../ui/UiSounds.js';
import { State } from './State.js';

const PLAYS = { matt: RacePlay, qyrie: PracticePlay, terence: LightsPlay, frank: FireworksPlay, door: DoorPlay, night: NightPlay };

export class MemoryState extends State {
  constructor(game) {
    super(game);
    this.playing = null;
    this.paused = false;
  }

  enter({ id, run }) {
    const { audio, tutorialProgress } = this.game;
    const classDef = getClass(run.classId);
    const hero = new classDef.entity(classDef, 0, 0);
    hero.setLook(run.player.path.at(-1) ?? null);
    this.paused = false;
    this.playing = new PLAYS[id]({
      hero,
      canSkip: !this.game.suspended?.onClose,
      form: CompanionRenderer.form(run),
      snowIsHere: run.companion.found,
      guests: StoryProgress.guests(run),
      notes: Song.notes(run).filter((note) => note !== 'zen'),
      simple: tutorialProgress.simpleMode,
      sound: (name, options) => audio.play(name, options),
    });
    audio.play('memoryOpen');
  }

  get score() {
    return this.playing?.score ?? null;
  }

  get beds() {
    return this.paused ? {} : this.playing?.beds ?? {};
  }

  update() {
    const { input, step, audio } = this.game;
    if (input.wasPressed('Escape')) {
      this.pause();
      return;
    }
    if (input.wasPressed(CONFIG.bossIntro.skip.key)) this.playing.skip();
    this.playing.update(step, input);
    if (!this.playing.finished) return;
    audio.play('memoryClose');
    this.game.closeMemory();
  }

  pause() {
    UiSounds.emit('uiOpen');
    this.paused = true;
  }

  get touchMode() {
    return this.paused ? 'menu' : 'walk';
  }

  get touchTaps() {
    return this.paused ? [] : [RESIDENT_RULES.key];
  }

  loseFocus() {
    if (!this.paused) this.pause();
  }

  updatePaused() {
    const { input } = this.game;
    const skipped = input.wasPressed(CONFIG.bossIntro.skip.key);
    const tapped = TouchMode.on && input.wasPressed('Mouse0');
    if (!skipped && !tapped && !input.wasPressed('Escape')) return;
    UiSounds.emit('uiClose');
    this.paused = false;
    if (skipped) this.playing.skip();
  }

  render(ctx) {
    this.playing.render(ctx);
    if (!this.paused) return;
    const { size, note, dim, color } = MEMORY_RULES.paused;
    const { height } = CONFIG.canvas;
    const pick = (entry) => TutorialText.pick(entry, this.game.tutorialProgress.simpleMode);
    CinematicOverlay.renderFill(ctx, MEMORY_RULES.bars.color, dim);
    this.drawCenteredText(ctx, pick(MEMORIES_TEXT.paused), height / 2 - 18, size, color);
    this.drawCenteredText(ctx, pick(MEMORIES_TEXT.pausedNote), height / 2 + 24, note, color);
  }
}

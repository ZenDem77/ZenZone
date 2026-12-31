import { STORY_SCENE } from '../data/storyScenes.js';
import { DIALOGUE } from '../data/friends.js';
import { COMPANION } from '../data/companion.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { DialogueBox } from './DialogueBox.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';

export class DialogueScene extends StoryScene {
  constructor(world, speaker, lines, { onEnd = () => {}, onAct = () => {}, score = null, canSkip = true } = {}) {
    super(world, Infinity);
    this.speaker = speaker;
    this.onEnd = onEnd;
    this.song = score;
    this.canSkip = canSkip;
    this.line = lines[0];
    const { input, tutorialProgress } = world.game;
    this.input = input;
    this.box = new DialogueBox(lines, {
      simple: tutorialProgress.simpleMode,
      canSkip,
      sound: (name, options) => world.sound(name, options),
      onLine: (line) => {
        this.line = line;
        if (line.act) onAct(line.act);
      },
    });
  }

  get hushed() {
    return true;
  }

  get score() {
    return this.line.hush ? null : this.song;
  }

  play(dt = 0) {
    const { player } = this.world;
    const { speaker, line } = this;
    this.box.update(dt, this.input);
    if (this.box.finished && this.duration === Infinity) this.duration = this.time + STORY_SCENE.bars.time;
    const toward = Math.atan2(speaker.y - player.y, speaker.x - player.x);
    const wanted = line.hero === 'away' ? toward + 1.5 : toward + Math.sin(Math.min(1, this.box.age * 2.4) * Math.PI) * 0.12;
    const turn = Math.atan2(Math.sin(wanted - player.aimAngle), Math.cos(wanted - player.aimAngle));
    player.aimAngle += turn * (1 - Math.exp(-6 * dt));
    this.companion.puppet = { mood: 'scene', x: player.x - Math.sign(speaker.x - player.x || 1) * 34, y: player.y - COMPANION.follow.lift, look: speaker, face: line.companion ?? 'open' };
    this.frame({ x: (speaker.x + player.x) / 2, y: (speaker.y + player.y) / 2 + 46 }, DIALOGUE.zoom);
  }

  skip() {
    if (!this.canSkip || this.time < STORY_SCENE.skipAfter || this.duration !== Infinity) return;
    this.box.close();
  }

  finish() {
    this.onEnd();
  }

  renderScreen(ctx) {
    CinematicOverlay.renderBars(ctx, STORY_SCENE.bars, Easing.inOut(this.presence));
    this.box.render(ctx);
  }
}

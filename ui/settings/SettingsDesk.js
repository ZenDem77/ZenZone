import { getClass } from '../../data/classes.js';
import { SCENE_TEXT } from '../../data/sceneText.js';
import { SETTINGS_ROWS, SETTINGS_TABS } from '../../data/settingsMenu.js';
import { SMOOTH } from '../../data/smooth.js';
import { Comfort } from '../../systems/Comfort.js';
import { FrameRate } from '../../systems/FrameRate.js';
import { Fullscreen } from '../../systems/Fullscreen.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { FrameReadout } from '../FrameReadout.js';
import { UiSounds } from '../UiSounds.js';

export class SettingsDesk {
  constructor(game) {
    const { audio, tutorialProgress } = game;
    this.game = game;
    this.values = {
      volume: { get: () => audio.effectiveVolume, set: (value) => audio.setVolume(value), mute: () => audio.toggleMute(), muted: () => audio.muted },
      music: { get: () => audio.music.level, set: (value) => audio.music.setVolume(value), mute: () => audio.music.toggleMute(), muted: () => audio.music.muted },
      quality: { get: () => Smoothness.mode, set: (value) => this.setQuality(value) },
      frameRate: { get: () => FrameRate.mode, set: (value) => FrameRate.choose(value) },
      frameReadout: { get: () => FrameReadout.wanted, set: () => FrameReadout.toggle() },
      cinematics: { get: () => !SceneMode.flat, set: () => SceneMode.toggle() },
      shake: { get: () => Comfort.shake, set: (value) => { Comfort.shake = value; } },
      flashes: { get: () => Comfort.reduceFlashes, set: () => Comfort.toggleFlashes() },
      fullscreen: { get: () => Fullscreen.active, set: () => { Fullscreen.wanted = !Fullscreen.active; Fullscreen.toggle(); }, shows: () => Fullscreen.supported },
      simple: { get: () => tutorialProgress.simpleMode, set: (value) => tutorialProgress.setSimpleMode(value) },
      companion: { get: () => !Comfort.hideCompanion, set: () => Comfort.toggleCompanion() },
      language: { get: () => Comfort.strongLanguage, set: () => Comfort.toggleLanguage(), shows: () => getClass(game.run?.classId)?.talks === true },
    };
  }

  rows(tabId) {
    return SETTINGS_TABS.find(({ id }) => id === tabId).rows.filter((id) => this.values[id].shows?.() ?? true);
  }

  get(id) {
    return this.values[id].get();
  }

  set(id, value) {
    this.values[id].set(value);
    this.game.saveSettings();
  }

  mute(id) {
    this.values[id].mute();
    this.game.saveSettings();
  }

  setQuality(mode) {
    Smoothness.choose(mode);
    this.game.refreshSharpness();
  }

  note(id, simple) {
    const row = SETTINGS_ROWS[id];
    if (id === 'cinematics') return TutorialText.pick(SCENE_TEXT.details[SceneMode.status], simple);
    if (id === 'frameRate') return TutorialText.pick(FrameRate.mode === 'auto' ? row.auto : row.note, simple, { rate: Math.round(FrameRate.target), refresh: Math.round(FrameRate.refresh) });
    if (id !== 'quality' || Smoothness.mode !== 'auto') return TutorialText.pick(row.note, simple);
    const now = row.options.find(({ value }) => value === SMOOTH.modes[Smoothness.level]);
    return TutorialText.pick(row.auto, simple, { level: TutorialText.pick(now.name, simple) });
  }

  handleKeys(input) {
    const step = { Minus: -1, Equal: 1 };
    const pressed = Object.keys(step).find((code) => input.wasPressed(code));
    if (input.wasPressed('KeyM')) this.mute('volume');
    else if (pressed) this.set('volume', this.get('volume') + step[pressed] * this.game.audio.step);
    else return;
    UiSounds.emit('uiTick');
  }
}

import { CONFIG } from '../data/config.js';

export class Speech {
  static say(text, simple) {
    if (!simple || !CONFIG.tutorial.simpleModeReadAloud) return;
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
    synth.cancel();
    synth.speak(new SpeechSynthesisUtterance(text));
  }

  static stop() {
    globalThis.speechSynthesis?.cancel();
  }
}

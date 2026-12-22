export class UiSounds {
  static queue = [];
  static hovered = null;
  static lastHovered = null;

  static emit(name) {
    if (name) UiSounds.queue.push(name);
  }

  static result(succeeded, success, failure = 'uiFail') {
    UiSounds.emit(succeeded ? success : failure);
    return succeeded;
  }

  static hover(key) {
    UiSounds.hovered = key;
  }

  static settleHover() {
    if (UiSounds.hovered && UiSounds.hovered !== UiSounds.lastHovered) UiSounds.emit('uiHover');
    UiSounds.lastHovered = UiSounds.hovered;
    UiSounds.hovered = null;
  }

  static flush(audio) {
    UiSounds.queue.splice(0).forEach((name) => audio.play(name));
  }
}

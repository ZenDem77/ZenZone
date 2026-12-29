export class JournalPart {
  constructor(page) {
    this.page = page;
  }

  onOpen() {}

  update() {}

  isHovering() {
    return false;
  }

  action() {
    return null;
  }

  act() {}

  drop() {
    return null;
  }

  dropNow() {}

  stageKey() {
    return this.id;
  }

  render() {}

  renderStage() {}
}

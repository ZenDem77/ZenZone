export class ZenSkill {
  constructor(boss, settings) {
    this.boss = boss;
    this.settings = settings;
  }

  get pending() {
    return false;
  }

  prepare() {}

  strike() {}

  run() {}

  cancel() {}

  onStruck() {}

  renderWindup() {}

  render() {}

  renderOver() {}

  renderLabels() {}
}

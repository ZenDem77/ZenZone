export class ClassPassive {
  constructor(settings, player) {
    this.settings = settings;
    this.player = player;
  }

  attach() {}

  detach() {}

  reset() {}

  damageTaken() {
    return 1;
  }

  damageDealt() {
    return 1;
  }

  arrowDamage() {
    return 1;
  }

  takeSwing() {
    return 1;
  }

  onDefense() {}

  onWound() {}

  onArrowHit() {}

  onBoltHit() {}

  onKill() {}

  onHit() {}

  status() {
    return null;
  }

  saveBuff() {
    return null;
  }

  restoreBuff() {}

  update() {}

  render() {}
}

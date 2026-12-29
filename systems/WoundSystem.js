export class WoundSystem {
  static open(enemy, lasts, seals = false) {
    if (enemy.isBody) return;
    enemy.wound = { until: enemy.time + lasts, lasts, seals };
  }

  static isOpen(enemy) {
    return Boolean(enemy?.wound) && enemy.time < enemy.wound.until;
  }

  static stopsHealing(enemy) {
    return WoundSystem.isOpen(enemy) && enemy.wound.seals;
  }

  static among(enemies) {
    return enemies.filter((enemy) => enemy.alive && WoundSystem.isOpen(enemy));
  }

  static left(enemy) {
    return WoundSystem.isOpen(enemy) ? enemy.wound.until - enemy.time : 0;
  }

  static save(enemy) {
    const left = WoundSystem.left(enemy);
    return left > 0 ? { left, lasts: enemy.wound.lasts, seals: enemy.wound.seals } : undefined;
  }

  static load(enemy, data) {
    if (!(data?.left > 0) || !(data.lasts > 0)) return;
    enemy.wound = { until: enemy.time + Math.min(data.left, data.lasts), lasts: data.lasts, seals: data.seals === true };
  }
}

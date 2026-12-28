export class WoundSystem {
  static open(enemy, lasts) {
    if (enemy.isBody) return;
    enemy.wound = { until: enemy.time + lasts, lasts };
  }

  static isOpen(enemy) {
    return Boolean(enemy?.wound) && enemy.time < enemy.wound.until;
  }

  static left(enemy) {
    return WoundSystem.isOpen(enemy) ? enemy.wound.until - enemy.time : 0;
  }

  static save(enemy) {
    const left = WoundSystem.left(enemy);
    return left > 0 ? { left, lasts: enemy.wound.lasts } : undefined;
  }

  static load(enemy, data) {
    if (!(data?.left > 0) || !(data.lasts > 0)) return;
    enemy.wound = { until: enemy.time + Math.min(data.left, data.lasts), lasts: data.lasts };
  }
}

export class AttackSelector {
  constructor(profile) {
    this.bands = profile.bands;
  }

  bandFor(distance) {
    return this.bands.find((band) => distance < band.max) ?? this.bands[this.bands.length - 1];
  }

  pick(distance) {
    const entries = Object.entries(this.bandFor(distance).weights);
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [style, weight] of entries) {
      roll -= weight;
      if (roll < 0) return style;
    }
    return entries[entries.length - 1][0];
  }
}

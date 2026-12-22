import { WEATHER } from '../data/weather.js';

export class WeatherSystem {
  constructor(map, homeWeather) {
    this.map = map;
    this.time = 0;
    this.entries = [
      ...(homeWeather ? [{ kind: homeWeather, biome: null }] : []),
      ...map.biomes.map((biome) => ({ kind: biome.settings.weather, biome })),
    ].map((entry) => WeatherSystem.begin(entry));
  }

  static between([min, max]) {
    return min + Math.random() * (max - min);
  }

  static begin(entry) {
    const { cycle } = WEATHER[entry.kind];
    const strong = Math.random() < 0.5;
    return { ...entry, settings: WEATHER[entry.kind], strong, level: strong ? cycle.strong : cycle.calm, left: WeatherSystem.between(strong ? cycle.strongTime : cycle.calmTime) };
  }

  update(dt) {
    this.time += dt;
    for (const entry of this.entries) {
      const { calm, strong, calmTime, strongTime, ramp } = entry.settings.cycle;
      entry.left -= dt;
      if (entry.left <= 0) {
        entry.strong = !entry.strong;
        entry.left = WeatherSystem.between(entry.strong ? strongTime : calmTime);
      }
      const step = ((strong - calm) / ramp) * dt;
      entry.level = entry.strong ? Math.min(strong, entry.level + step) : Math.max(calm, entry.level - step);
    }
  }

  share({ biome }, point) {
    if (biome) return biome.weight(point);
    return this.map.biomes.reduce((share, other) => share * (1 - other.weight(point)), 1);
  }

  strength(entry, point) {
    return entry.level === 0 ? 0 : entry.level * this.share(entry, point);
  }

  beds(point) {
    return this.entries
      .filter((entry) => entry.settings.bed)
      .map((entry) => ({ name: entry.settings.bed, level: this.strength(entry, point) }))
      .filter(({ level }) => level > 0);
  }
}

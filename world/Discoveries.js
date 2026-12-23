export class Discoveries {
  constructor(data = null) {
    const list = (value) => (Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []);
    this.waypoints = new Set(list(data?.waypoints));
    this.camps = new Set(list(data?.camps));
    this.settlements = new Set(list(data?.settlements));
    this.residents = new Set(list(data?.residents));
    this.pins = {};
    for (const [area, pin] of Object.entries(data?.pins && typeof data.pins === 'object' ? data.pins : {})) {
      if (Number.isFinite(pin?.x) && Number.isFinite(pin?.y)) this.pins[area] = { x: pin.x, y: pin.y };
    }
  }

  static key(area, id) {
    return `${area}:${id}`;
  }

  has(kind, area, id) {
    return this[kind].has(Discoveries.key(area, id));
  }

  add(kind, area, id) {
    if (this.has(kind, area, id)) return false;
    this[kind].add(Discoveries.key(area, id));
    return true;
  }

  serialize() {
    return { waypoints: [...this.waypoints], camps: [...this.camps], settlements: [...this.settlements], residents: [...this.residents], pins: { ...this.pins } };
  }
}

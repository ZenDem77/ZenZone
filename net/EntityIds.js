export class EntityIds {
  constructor() {
    this.ids = new WeakMap();
    this.nextId = 1;
    this.idOf = (value) => this.ids.get(value) ?? null;
  }

  register(entity) {
    let id = this.ids.get(entity);
    if (id === undefined) {
      id = this.nextId++;
      this.ids.set(entity, id);
    }
    return id;
  }
}

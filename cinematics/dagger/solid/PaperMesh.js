const TURNLESS = [0, 0, 0, 1, 0, 1, 0, 0];

export class PaperMesh {
  constructor(data, { places = TURNLESS } = {}) {
    this.fill(data);
    this.place(places);
  }

  fill(data) {
    this.points = data;
  }

  place(data) {
    this.spots = data;
  }

  each(use) {
    const { points, spots } = this;
    for (let spot = 0; spot < spots.length; spot += 8) for (let point = 0; point < points.length; point += 6) use(point, spot);
  }

  free() {}
}

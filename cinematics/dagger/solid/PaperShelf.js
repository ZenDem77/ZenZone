import { PaperMesh } from './PaperMesh.js';

export class PaperShelf {
  mesh(data, options) {
    return new PaperMesh(data, options);
  }

  free() {}
}

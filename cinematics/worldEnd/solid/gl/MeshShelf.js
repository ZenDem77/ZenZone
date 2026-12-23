import { Mesh } from './Mesh.js';

export class MeshShelf {
  constructor(gl) {
    this.gl = gl;
    this.meshes = [];
  }

  mesh(data, options) {
    const mesh = new Mesh(this.gl, data, options);
    this.meshes.push(mesh);
    return mesh;
  }

  free() {
    this.meshes.forEach((mesh) => mesh.free());
    this.meshes = [];
  }
}

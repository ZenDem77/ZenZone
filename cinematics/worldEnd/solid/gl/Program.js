export class Program {
  constructor(gl, name, vertex, fragment) {
    this.gl = gl;
    this.name = name;
    this.places = new Map();
    this.shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    });
    this.handle = gl.createProgram();
    this.shaders.forEach((shader) => gl.attachShader(this.handle, shader));
    gl.linkProgram(this.handle);
  }

  isDone(parallel) {
    return !parallel || this.gl.getProgramParameter(this.handle, parallel.COMPLETION_STATUS_KHR);
  }

  check() {
    const { gl } = this;
    if (gl.getProgramParameter(this.handle, gl.LINK_STATUS)) return;
    const notes = this.shaders.map((shader) => gl.getShaderInfoLog(shader)).filter(Boolean).join('\n');
    throw new Error(`${this.name}: ${notes || gl.getProgramInfoLog(this.handle)}`);
  }

  free() {
    this.shaders.forEach((shader) => this.gl.deleteShader(shader));
    this.gl.deleteProgram(this.handle);
  }

  place(name) {
    if (!this.places.has(name)) this.places.set(name, this.gl.getUniformLocation(this.handle, name));
    return this.places.get(name);
  }

  use(values = {}) {
    this.gl.useProgram(this.handle);
    this.set(values);
    return this;
  }

  set(values) {
    const { gl } = this;
    for (const [name, value] of Object.entries(values)) {
      const place = this.place(name);
      if (place === null) continue;
      if (typeof value === 'number') gl.uniform1f(place, value);
      else if (typeof value === 'boolean') gl.uniform1i(place, value ? 1 : 0);
      else if (value.unit !== undefined) gl.uniform1i(place, value.unit);
      else if (value.each) gl[`uniform${value.each}fv`](place, value.all);
      else if (value.length === 16) gl.uniformMatrix4fv(place, false, value);
      else gl[`uniform${value.length}fv`](place, value);
    }
    return this;
  }
}

export class Mesh {
  constructor(gl, data, { parts = [3, 3], mode = gl.TRIANGLES, places = [0, 0, 0, 1, 0, 1, 0, 0], placeParts = [4, 4], firstPlace = 2 } = {}) {
    this.gl = gl;
    this.mode = mode;
    this.size = parts.reduce((sum, part) => sum + part, 0);
    this.placeSize = placeParts.reduce((sum, part) => sum + part, 0);
    this.array = gl.createVertexArray();
    gl.bindVertexArray(this.array);
    this.points = gl.createBuffer();
    this.fill(data);
    this.point(parts, 0, this.size, 0);
    if (places) {
      this.spots = gl.createBuffer();
      this.place(places);
      this.point(placeParts, firstPlace, this.placeSize, 1);
    }
    gl.bindVertexArray(null);
  }

  point(parts, first, size, divisor) {
    const { gl } = this;
    let offset = 0;
    parts.forEach((part, index) => {
      gl.enableVertexAttribArray(first + index);
      gl.vertexAttribPointer(first + index, part, gl.FLOAT, false, size * 4, offset * 4);
      gl.vertexAttribDivisor(first + index, divisor);
      offset += part;
    });
  }

  load(buffer, data) {
    const { gl } = this;
    const values = data instanceof Float32Array ? data : new Float32Array(data);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW);
    return values.length;
  }

  fill(data) {
    this.count = this.load(this.points, data) / this.size;
  }

  place(data) {
    this.copies = this.load(this.spots, data) / this.placeSize;
  }

  free() {
    const { gl } = this;
    gl.deleteVertexArray(this.array);
    [this.points, this.spots].filter(Boolean).forEach((buffer) => gl.deleteBuffer(buffer));
  }

  draw() {
    const { gl } = this;
    gl.bindVertexArray(this.array);
    if (this.spots) gl.drawArraysInstanced(this.mode, 0, this.count, this.copies);
    else gl.drawArrays(this.mode, 0, this.count);
  }
}

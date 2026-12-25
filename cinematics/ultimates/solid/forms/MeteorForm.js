import { SeededRandom } from '../../../../render/SeededRandom.js';
import { CAST_FRAGMENT } from '../../../morning/solid/shaders/casts.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { SOLID_VERTEX } from '../../../worldEnd/solid/shaders/solids.js';
import { Shapes } from '../../../worldEnd/solid/shapes/Shapes.js';
import { METEOR_FRAGMENT } from '../shaders/forms.js';

export class MeteorForm {
  static sources = { form: [SOLID_VERTEX, METEOR_FRAGMENT], castForm: [SOLID_VERTEX, CAST_FRAGMENT] };

  constructor(shelf, settings) {
    this.mesh = shelf.mesh(MeteorForm.carve(settings));
  }

  static carve({ seed, detail, cuts, depth }) {
    const random = new SeededRandom(seed);
    const planes = Array.from({ length: cuts }, () => ({ way: Vec.unit([random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)]), far: random.range(...depth) }));
    const ball = Shapes.ball(detail);
    const data = [];
    const reach = (way) => Math.min(1.06, ...planes.map((plane) => {
      const facing = Vec.dot(way, plane.way);
      return facing > 0.05 ? plane.far / facing : 9;
    }));
    for (let index = 0; index < ball.length; index += 18) {
      const corners = [0, 6, 12].map((step) => {
        const way = Vec.unit(ball.slice(index + step, index + step + 3));
        return Vec.scale(way, reach(way));
      });
      data.push(...Shapes.triangle(...corners));
    }
    return new Float32Array(data);
  }
}

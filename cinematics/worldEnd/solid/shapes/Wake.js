import { LENS } from '../../../../data/worldEnd/lens.js';
import { Mesh } from '../gl/Mesh.js';

const TAU = Math.PI * 2;

export class Wake {
  constructor(gl) {
    const { around, along } = LENS.wake;
    const spot = (step, side) => {
      const t = -1 + (step / along) * 2;
      const share = t < 0 ? -Math.sin((-t * Math.PI) / 2) : t;
      const angle = (side / around) * TAU;
      return step === 0 ? [0, -1, 0] : [Math.cos(angle), share, Math.sin(angle)];
    };
    const data = [];
    for (let step = 0; step < along; step++) for (let side = 0; side < around; side++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b]) => data.push(...spot(step + a, side + b)));
    this.mesh = new Mesh(gl, data, { parts: [3], places: null });
  }

  render(stage, { head, along, shells, power, hot, cold }) {
    const { canvas, programs, eye, time } = stage;
    programs.wake.use({ ...eye.uniforms, uTime: time, uHead: head, uAlong: along, uHotColor: hot, uColdColor: cold });
    canvas.glowing(() => shells.forEach(([radius, spread, length, share], index) => {
      programs.wake.set({ uSize: [radius, spread, length, 0], uPower: power * share, uSeed: index * 7.3, uBow: index ? 0 : 1 });
      this.mesh.draw();
    }));
  }
}

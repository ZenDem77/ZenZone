import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { PartShape } from './PartShape.js';

const TAU = Math.PI * 2;

export class HeroAura {
  constructor(shelf, aura, unit) {
    const parts = aura?.parts ?? [];
    const { thick } = HERO_MODEL.aura;
    this.unit = unit;
    this.stance = HERO_MODEL.auras[aura?.stance ?? 'ring'];
    this.rings = parts.filter(({ fill, stroke }) => fill || stroke).map((part) => ({ ...part, color: Tint.linear(part.fill ?? part.stroke), mesh: shelf.mesh(PartShape.build(part, { unit, thick: this.stance.thick ?? thick })) }));
    this.lights = parts.filter(({ glow }) => glow).map(({ glow, pulse }) => ({ ...glow, pulse, paint: glow.color, color: Tint.linear(glow.color) }));
    this.motes = aura?.motes ? { ...aura.motes, color: Tint.linear(aura.motes.color) } : null;
  }

  static beat(pulse, time) {
    return pulse ? 1 - pulse.depth * (0.5 + 0.5 * Math.sin(time * pulse.rate * TAU)) : 1;
  }

  plane(rise, turn = 0) {
    const { y, z, pitch } = this.stance;
    return Frame.join(Frame.turned({ at: [0, y, z * rise], pitch: pitch * rise }), Frame.turned({ at: [0, 0, 0], yaw: -turn }));
  }

  pieces(rise, time) {
    const { shine, least } = HERO_MODEL.aura;
    return this.rings
      .map(({ mesh, color, opacity = 1, spin = 0, pulse }) => ({ mesh, color, strength: opacity * HeroAura.beat(pulse, time), frame: this.plane(rise, spin * time) }))
      .filter(({ strength }) => strength > least)
      .map(({ strength, ...piece }) => ({ ...piece, shine: shine * strength }));
  }

  glow(streaks, model, { time, rise }) {
    const { halo } = HERO_MODEL.aura;
    const plane = Frame.join(model, this.plane(rise));
    const size = Vec.length([model[0], model[1], model[2]]);
    const heart = Frame.carry(plane, [0, 0, 0]);
    this.lights.forEach(({ radius, opacity, pulse, color }) => {
      streaks.add(heart, Vec.add(heart, [0, 0.01, 0]), radius * size, Vec.scale(color, HeroAura.beat(pulse, time) * opacity * halo));
    });
    if (this.motes) this.drift(streaks, model, plane, size, time);
  }

  drift(streaks, model, plane, size, time) {
    const { count, color, size: small, radius, rate, rise = 0 } = this.motes;
    const { mote, spark } = HERO_MODEL.aura;
    for (let index = 0; index < count; index++) {
      const share = index / count;
      const life = (time * rate + share * 3.7) % 1;
      const angle = share * TAU + (rise ? Math.floor(time * rate + share * 3.7) * 2.4 : time * rate * 2);
      const far = radius * (rise ? 0.6 + 0.4 * Math.sin(index * 5) : 1);
      const [across, back] = PartShape.flat([Math.cos(angle) * far, Math.sin(angle) * far]);
      const at = rise ? Frame.carry(model, [across, HERO_MODEL.center * 0.6 + life * rise, back]) : Frame.carry(plane, [across, 0, back]);
      streaks.add(at, Vec.add(at, [0, 0.03 * size, 0]), (small / this.unit) * size * mote, Vec.scale(color, Math.sin(life * Math.PI) * spark), 0.7);
    }
  }
}

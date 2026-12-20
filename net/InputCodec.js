import { InputFrame } from '../world/InputFrame.js';

const ACTIONS = ['attack', 'dash', 'defend', 'heal'];
const LIMIT = 100000;

export class InputCodec {
  static get actions() {
    return ACTIONS;
  }

  static encode(seq, { move, aim, attackDown, uiBlocked, pressed, viewClock = null }) {
    return { s: seq, mx: move.x, my: move.y, ax: aim.x, ay: aim.y, d: attackDown ? 1 : 0, u: uiBlocked ? 1 : 0, p: pressed, v: viewClock };
  }

  static number(value, limit) {
    return Number.isFinite(value) ? Math.max(-limit, Math.min(limit, value)) : 0;
  }

  static isValid(wire) {
    return Boolean(wire) && typeof wire === 'object' && Number.isInteger(wire.s) && wire.s >= 0;
  }

  static decode(wire, clock) {
    const presses = {};
    (Array.isArray(wire.p) ? wire.p : []).forEach((action) => {
      if (ACTIONS.includes(action)) presses[action] = clock;
    });
    return new InputFrame({
      move: { x: InputCodec.number(wire.mx, 1), y: InputCodec.number(wire.my, 1) },
      aim: { x: InputCodec.number(wire.ax, LIMIT), y: InputCodec.number(wire.ay, LIMIT) },
      attackDown: wire.d === 1,
      uiBlocked: wire.u === 1,
      presses,
      viewClock: Number.isFinite(wire.v) ? wire.v : null,
    });
  }

  static held(wire) {
    return { ...wire, p: [] };
  }
}

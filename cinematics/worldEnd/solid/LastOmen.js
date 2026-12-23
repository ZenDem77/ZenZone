import { CONFIG } from '../../../data/config.js';
import { HERO_MODEL } from '../../../data/worldEnd/heroModel.js';
import { MEADOW_SHOT } from '../../../data/worldEnd/meadowShot.js';
import { OMEN, ZEN_ULTIMATE } from '../../../data/zenUltimate.js';
import { OmenArt } from '../../../render/zen/OmenArt.js';
import { Tint } from '../Tint.js';
import { Track } from '../Track.js';
import { HeroAura } from './shapes/HeroAura.js';

const SIDE = Math.PI / 4;
const ABOVE = 0.02;
const GROUND = 0.25;
const BOLD = 0.75;
const DARK = { radius: 1, paint: '#000000', opacity: 0 };

export class LastOmen {
  constructor({ facing, lights }) {
    const { gaze } = CONFIG.enemyView.face;
    const off = facing - SIDE / 2;
    this.turn = off - SIDE * Math.round(off / SIDE);
    this.gaze = [Math.cos(facing) * gaze, -Math.sin(facing) * gaze];
    this.lights = lights;
    this.veil = Tint.bytes(OMEN.veil);
    this.glow = Tint.bytes(OMEN.color);
  }

  static shown(color, strength) {
    const light = (part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
    return Tint.bytes(color).map((part) => light(GROUND + part * strength) - light(GROUND));
  }

  pull(time) {
    return Track.at(MEADOW_SHOT.omen.pull, time);
  }

  pools(time, { lights: [halo = DARK], unit }, [x, , z]) {
    const share = Track.at(MEADOW_SHOT.omen.pools, time);
    const { zen, player } = ZEN_ULTIMATE.spots;
    const { core, reach } = CONFIG.mapVisuals.groundLight;
    const spots = [[(zen.x - player.x) / HERO_MODEL.unit, (zen.y - player.y) / HERO_MODEL.unit], [x, z]];
    const pools = this.lights.map(({ radius, color, opacity }, index) => ({ spot: spots[index], core: radius * core, reach: radius * reach, color, opacity }));
    pools.push({ spot: spots[1], core: 0, reach: halo.radius * unit, color: halo.paint, opacity: halo.opacity * HeroAura.beat(halo.pulse, time) });
    return {
      uPools: { each: 4, all: pools.flatMap(({ spot, core: near, reach: far }) => [...spot, near / HERO_MODEL.unit, far / HERO_MODEL.unit]) },
      uPoolColors: { each: 4, all: pools.flatMap(({ color, opacity }) => [...Tint.bytes(color), opacity * share]) },
    };
  }

  settings(time) {
    const { unit } = HERO_MODEL;
    const { veil, turn, open } = MEADOW_SHOT.omen;
    const stays = Track.at(turn, time);
    const { reach, opacity } = OmenArt.glow(1);
    return {
      uOmen: [OMEN.dim * Track.at(veil, time), opacity * this.pull(time), OMEN.near / unit, OMEN.far / unit],
      uOmenGlow: [...this.glow, reach / unit],
      uOmenVeil: this.veil,
      uZenLook: [this.turn * stays, Track.at(open, time), ...this.gaze.map((part) => part * stays)],
    };
  }

  place(streaks, time) {
    const strength = this.pull(time);
    if (strength <= 0) return;
    const { unit } = HERO_MODEL;
    const { zen, player } = ZEN_ULTIMATE.spots;
    const at = (angle, reach) => [(zen.x - player.x + Math.cos(angle) * reach) / unit, ABOVE, (zen.y - player.y + Math.sin(angle) * reach) / unit];
    OmenArt.lines(ZEN_ULTIMATE.warning.duration + time).forEach(({ angle, from, to, width, color, opacity }) => {
      streaks.add(at(angle, from), at(angle, to), (width * BOLD) / unit, LastOmen.shown(color, opacity * strength), 0);
    });
  }
}

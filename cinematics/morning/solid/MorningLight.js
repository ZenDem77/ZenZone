import { LAND } from '../../../data/morning/land.js';
import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Highlands } from '../Highlands.js';
import { MorningPlay } from '../MorningPlay.js';
import { ShadowMap } from './ShadowMap.js';

const { moon, night, day, sun, haze, door, wisp, fire, shade, units } = SOLID_MORNING;
const MOST_FOLK = 10;

export class MorningLight {
  constructor(size, folk) {
    this.size = size;
    this.folk = folk;
    this.snow = Tint.linear(SOLID_MORNING.colors.snow);
  }

  at(time, eye, { hero, snow }) {
    const { toward, light: lit } = MorningPlay.sun(time);
    const shining = Track.at(sun.rise, time);
    const dark = Track.at(moon.fade, time);
    const blend = (name) => Vec.mix(night[name], day[name], lit);
    const heading = shining > 0 || dark <= 0 ? Vec.unit([toward[0], Math.max(toward[1], sun.least) + sun.lift, toward[2]]) : Vec.unit(moon.toward);
    const open = MorningPlay.door(time);
    const [x, y, z] = Highlands.ground(...MORNING.fire.at);
    const flicker = 1 + 0.13 * Math.sin(time * 11) + 0.08 * Math.sin(time * 17.3) + 0.05 * Math.sin(time * 29.7);
    const { center: [gateX, gateY], reach: [wide, tall] } = MORNING.door;
    const byDoor = open > 0;
    const reach = Vec.length(Vec.sub(snow.at, hero.at));
    const byWisp = !byDoor && snow.shown ? Track.smooth(reach, ...wisp.shade) * (1 - lit) : 0;
    const lamp = { at: byDoor ? [gateX, gateY, door.from] : snow.at, look: byDoor ? [gateX, gateY - 0.9, -6] : Vec.add(hero.at, [0, 0.9, 0]) };
    const flat = Math.hypot(heading[0], heading[2]);
    return {
      heading,
      lamp,
      shadows: { sun: shining > 0 || dark > 0, lamp: byDoor || byWisp > 0 },
      center: [hero.at[0] + (heading[0] / flat) * shade.near.ahead, hero.at[1], hero.at[2] + (heading[2] / flat) * shade.near.ahead],
      uniforms: {
        uMatrix: eye.matrix,
        uEye: eye.at,
        uTime: time,
        uDay: lit,
        uSun: heading,
        uSunTan: shining > 0 ? heading[1] / flat : 9,
        uSunColor: shining > 0 ? Vec.scale(sun.color, shining) : Vec.scale(moon.color, dark),
        uAmbient: blend('ambient'),
        uGround: blend('ground'),
        uSnow: this.snow,
        uHazeColor: blend('haze'),
        uFarColor: Vec.mix(night.haze, day.far, lit),
        uHaze: haze.night + (haze.day - haze.night) * lit,
        uMist: [haze.mist[0] * (haze.mistNight + (1 - haze.mistNight) * lit), haze.mist[1], haze.mist[2]],
        uRegions: [...LAND.snow.side, ...LAND.desert],
        uDoor: [gateX, gateY, door.from, door.power * open],
        uDoorLight: door.light,
        uGate: [gateX, gateY, Math.max(0.05, wide * open), tall],
        uWisp: [...snow.at, snow.shown ? wisp.power * (1 - lit * 0.85) * (1 + snow.glow) : 0],
        uWispLight: wisp.light,
        uFire: [x, y + 1.05, z, fire.power * flicker * Math.min(1, lit * 3 + 0.2) * (1 - lit * 0.45) * (lit > 0 ? 1 : 0)],
        uFireLight: fire.light,
        uLampOwner: [byDoor ? 1 : 0, byDoor ? 0 : 1, door.spill, 0],
        ...this.folkSpots(lit > 0 ? time : null),
        uRunes: 0.05 + open * 0.95,
        uLitWindows: 1 - lit * 0.62,
        uShade: { unit: units.shade },
        uShadeDepth: { unit: units.shadeDepth },
        uNearSize: [shade.near.half * 2, shade.near.range, shade.near.spread, shade.near.least],
        uFarSize: [shade.far.half * 2, shade.far.range, shade.far.spread, shade.far.least],
        uLampSize: [shade.lamp.near, 4000, shade.lamp.size, byDoor ? 1 : byWisp],
      },
    };
  }

  folkSpots(time) {
    const people = time === null ? [] : MorningPlay.folk(this.folk, time).slice(0, MOST_FOLK);
    const all = new Float32Array(MOST_FOLK * 4);
    people.forEach(({ at, size }, index) => all.set([...at, size * 0.92], index * 4));
    return { uFolk: { each: 4, all }, uFolkCount: people.length };
  }

  matrices({ heading, lamp, center }) {
    return {
      uShadeNear: ShadowMap.straight(heading, center, shade.near, this.size),
      uShadeFar: ShadowMap.straight(heading, shade.far.center, shade.far, this.size),
      uShadeLamp: ShadowMap.lamp(lamp.at, lamp.look),
    };
  }
}

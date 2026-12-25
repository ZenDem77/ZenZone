import { SeededRandom } from '../../../../render/SeededRandom.js';
import { FALL_SHOT } from '../../../../data/worldEnd/fallShot.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { Jolt } from '../../Jolt.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { Stage } from '../Stage.js';

const TAU = Math.PI * 2;
const HEART = [0, 1, 0];

export class FallShot {
  constructor(stage, touch, heldColor) {
    this.stage = stage;
    this.touch = touch;
    this.heldColor = heldColor;
    const random = new SeededRandom(FALL_SHOT.seed);
    this.stones = this.scatter(random);
    this.lines = this.drawLines(random);
    this.flames = this.kindle(random);
  }

  scatter(random) {
    const { count, near, spread, deep, size, burning } = FALL_SHOT.rocks;
    return Array.from({ length: count }, (_, index) => {
      const angle = random.range(0, TAU);
      const reach = near * (index < burning ? 2.4 : 1) + spread * random.next() ** 1.3;
      return { side: Math.cos(angle) * reach, up: Math.sin(angle) * reach, along: random.range(-deep, deep * 0.35), size: random.range(...size) * (index < burning ? 1.5 : 1), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-3, 3), burning: index < burning, drift: random.range(-1.5, 1.5), seed: random.range(0, 40) };
    });
  }

  drawLines(random) {
    const { count, spread, size } = FALL_SHOT.lines;
    return Array.from({ length: count }, () => {
      const angle = random.range(0, TAU);
      const reach = 1.8 + spread * random.next();
      return { side: Math.cos(angle) * reach, up: Math.sin(angle) * reach, phase: random.next(), size: random.range(...size), long: random.range(1.5, 6), ember: random.next() < 0.3 };
    });
  }

  kindle(random) {
    const { count, wide, long, rate } = FALL_SHOT.flames;
    return Array.from({ length: count }, (_, index) => ({ angle: ((index + random.range(-0.4, 0.4)) / count) * TAU, wide: random.range(...wide), long: random.range(...long), rate: random.range(...rate), phase: random.next(), out: random.range(1.02, 1.3), seed: random.range(0, 40) }));
  }

  static axes(direction) {
    const along = Vec.unit(direction);
    const side = Vec.unit(Vec.cross(along, Math.abs(along[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]));
    return { along, side, up: Vec.cross(side, along) };
  }

  render(time, held, lens = {}) {
    return time < FALL_SHOT.flip ? this.renderAway(time, held) : this.renderDown(time, held, lens);
  }

  light(axes, held, { flat = 0, sky = 1, key: own = FALL_SHOT.light.key } = {}) {
    const { light } = FALL_SHOT;
    const key = held ? Vec.scale(this.heldColor, light.held[0]) : own;
    return { uKey: Vec.scale(axes.along, -1), uKeyColor: key, uAmbient: Vec.scale(light.ambient, sky), uBounce: Vec.scale(light.bounce, sky), uRimColor: held ? Vec.scale(this.heldColor, light.held[1]) : light.rim, uHazeColor: [0, 0, 0], uHaze: 0, uFlat: flat };
  }

  plasma(spot, axes, { fury, held, scale = 1, trail }) {
    const { hot, cold } = FALL_SHOT.plasma;
    const own = (amount) => Vec.scale(this.heldColor, amount);
    return { uCore: [...spot, scale], uTrail: [...trail.slice(0, 3), held ? 0 : trail[3]], uFallWay: axes.along, uHotColor: held ? own(1.9) : hot, uColdColor: held ? own(0.7) : cold, uSkyLight: FALL_SHOT.plasma.sky, uFury: fury * (held ? FALL_SHOT.plasma.held : 1) };
  }

  lampOf(spot, axes, held, power) {
    const { color, ahead, held: calm } = FALL_SHOT.plasma.lamp;
    return Stage.lamps({ at: Vec.add(spot, axes.along, ahead), power: held ? power * calm : power, color: held ? Vec.scale(this.heldColor, 1.6) : color });
  }

  awaySpot(time) {
    const { away } = FALL_SHOT;
    return Vec.scale(Vec.unit(away.toward), Track.at(away.far, time));
  }

  awayEye(time) {
    const { eye, toward } = FALL_SHOT.away;
    const axes = FallShot.axes(toward);
    const spot = this.awaySpot(time);
    const at = (name) => Track.at(eye[name], time);
    const jolt = (rate, seed) => Jolt.at(time, rate, seed, at('shake') * 0.1);
    const place = Vec.add(Vec.add(Vec.add(spot, axes.along, at('ahead')), axes.side, at('side') + jolt(33, 1)), axes.up, at('up') + jolt(29, 4));
    return this.stage.see({ at: place, look: Vec.add(spot, axes.along, -at('back')), roll: at('roll') + jolt(21, 6) * 6, fov: at('fov') });
  }

  renderAway(time, held) {
    const { away } = FALL_SHOT;
    const { stage } = this;
    const { hero, programs } = stage;
    const axes = FallShot.axes(away.toward);
    const spot = this.awaySpot(time);
    const eye = this.awayEye(time);
    const tumble = time - 18.8;
    const up = Vec.turn(axes.up, axes.along, away.spin[0] + tumble * away.spin[1]);
    const fury = Track.at(away.fury, time);
    const light = { ...this.light(axes, held), ...this.lampOf(spot, axes, held, fury * FALL_SHOT.plasma.lamp.power * away.lamp) };
    const near = () => ({ ...eye.uniforms, ...light, ...stage.shading, uTime: time });
    const was = this.awaySpot(time - LENS.motion.shutter);
    const plasma = this.plasma(spot, axes, { fury, held, trail: away.trail });
    return this.touch.render(time, {
      eye,
      held,
      change: { uShellPower: 0, uSlit: held ? 60 : 38 + tumble * 16, uZenPower: 0, ...plasma },
      lens: { ...this.lens(time, eye, spot), uExposure: away.exposure, uGray: 0, uStreakPower: away.streak },
      before: {
        light,
        toward: light.uKey,
        heart: spot,
        ready: () => hero.ready({ at: Vec.sub(spot, HEART), time, wind: 1.7, guard: held ? 0 : 0.35, facing: { forward: axes.along, up } }),
        cast: (uMatrix) => stage.castHero(uMatrix),
        render: () => {
          hero.render(programs.hero, { ...near(), uSoot: held ? 0 : 1, uStand: -999 });
          this.placeStones(time, spot, axes);
          stage.renderRocks(near(), { uBase: FALL_SHOT.light.stone.dark, uBaseB: FALL_SHOT.light.stone.pale, uHeat: held ? 0 : FALL_SHOT.light.heat });
        },
        glow: (streaks) => {
          hero.glow(streaks);
          this.addLines(time, spot, axes, held);
          this.addFlames(time, spot, axes, plasma, held);
          this.addTails(axes);
        },
        puffs: () => this.addSmoke(time, axes, held),
      },
      air: { name: 'airAway', settings: { ...this.touch.settings(eye, time, held), uSlit: held ? 60 : 38 + tumble * 16, ...plasma } },
      motion: () => stage.motion(this.awayEye(time - LENS.motion.shutter), { spot, step: Vec.sub(spot, was), size: 2.4, most: FALL_SHOT.blur.away }),
    });
  }

  lens(time, eye, spot) {
    const { x, y } = eye.project(spot);
    return { uRush: Track.at(FALL_SHOT.rush, time), uCenter: [x / eye.width, 1 - y / eye.height] };
  }

  placeStones(time, spot, { along, side, up }) {
    const { rocks } = this.stage;
    rocks.begin();
    this.burning = [];
    for (const rock of this.stones) {
      const slide = rock.along + (time - 19.8) * rock.drift;
      const at = Vec.add(Vec.add(Vec.add(spot, side, rock.side), up, rock.up), along, slide);
      rocks.add(at, rock.size, rock.axis, rock.phase + time * rock.spin);
      if (rock.burning) this.burning.push({ at, size: rock.size, seed: rock.seed });
    }
  }

  addSmoke(time, { along }, held) {
    if (held) return;
    const { dust } = this.stage;
    const { steps, gap, color, power, heat } = FALL_SHOT.smoke;
    this.burning.forEach(({ at, size, seed }) => {
      for (let step = 0; step < steps; step++) {
        const share = (step + ((time * 9 + seed) % 1)) / steps;
        const spot = Vec.add(at, along, -size * gap * share * steps * (0.5 + share));
        dust.add(spot, size * (0.9 + share * 3.4), color, power * (1 - share) ** 1.3, seed + step * 3 - Math.floor(time * 9 + seed), { turn: seed + step, heat: Math.max(0, heat - share * 2.2) });
      }
    });
  }

  addFlames(time, spot, { along, side, up }, { uFury, uTrail }, held) {
    const { streaks, dust, level } = this.stage;
    const { spread, hot, cool, puffs, held: calm } = FALL_SHOT.flames;
    const tint = (color) => (held ? Vec.scale(this.heldColor, calm) : color);
    const at = (angle, reach, back) => Vec.add(Vec.add(Vec.add(spot, side, Math.cos(angle) * reach), up, Math.sin(angle) * reach), along, -back);
    for (const { angle, wide, long, rate, phase, out } of this.flames) {
      const life = (time * rate + phase) % 1;
      const back = 0.2 + life * 2.4;
      const reach = Math.min(long, uTrail[1] * 0.5) * Math.sin(life * Math.PI);
      const power = uFury * Math.sin(life * Math.PI);
      const swirl = angle + time * 0.7;
      const [near, far] = [out + back * spread, out + (back + reach) * spread];
      streaks.add(at(swirl, near, back), at(swirl + 0.05, far, back + reach), wide, Vec.scale(tint(hot), power), 0.7, wide * 0.2);
      streaks.add(at(swirl, near, back), at(swirl + 0.05, far, back + reach * 1.5), wide * 4, Vec.scale(tint(cool), power * 0.5), 1, wide);
    }
    if (level.rich || held) return;
    const { count, power: thick, heat, near: close } = puffs;
    const away = 1 - Track.smooth(time, ...close);
    for (let index = 0; index < count && away > 0; index++) {
      const share = ((index + time * 11) % count) / count;
      const { angle, seed } = this.flames[index];
      dust.add(at(angle * 3, 0.5 + share * 1.4, 1 + share * uTrail[1] * 0.5), 0.9 + share * 2.6, [0.10, 0.06, 0.07], thick * away * uFury * (1 - share), seed, { turn: angle, heat: heat * (1 - share) });
    }
  }

  addTails({ along }) {
    const { streaks } = this.stage;
    const { tails } = FALL_SHOT.smoke;
    this.burning.forEach(({ at, size }) => tails.forEach(([wide, long, color]) => streaks.add(Vec.add(at, along, size * 0.5), Vec.add(at, along, -size * long), size * wide, color, 1, size * wide * 0.25)));
  }

  addLines(time, spot, { along, side, up }, held) {
    const { deep, speed, color, ember } = FALL_SHOT.lines;
    const { streaks } = this.stage;
    const pace = held ? 0.4 : 1;
    for (const line of this.lines) {
      const life = (time * pace * (speed / deep) + line.phase) % 1;
      const at = Vec.add(Vec.add(Vec.add(spot, side, line.side), up, line.up), along, deep * (0.5 - life));
      const glow = Math.sin(life * Math.PI) * 0.9;
      const tint = held ? this.heldColor : line.ember ? ember : color;
      streaks.add(at, Vec.add(at, along, -line.long * pace), line.size, Vec.scale(tint, glow), 0.9, line.size * 0.3);
    }
  }

  downSpot(time) {
    const { from, straight, hit } = FALL_SHOT.down.hero;
    const { flip } = FALL_SHOT;
    const bend = (1 - Track.ramp(time, flip, straight)) ** 2;
    return [from[0] * bend, from[1] * (1 - Track.ramp(time, flip, hit)), from[2] * bend];
  }

  above(time) {
    const { eye, hero } = FALL_SHOT.down;
    const { chase, brake, rest } = eye;
    const early = Track.at(eye.from, Math.min(time, chase))[1];
    if (time <= chase) return early;
    const high = this.downSpot(chase)[1] + early;
    const speed = (-hero.from[1] / (hero.hit - FALL_SHOT.flip)) * (brake - chase);
    return Track.brake(high, speed, rest[1], Track.ramp(time, chase, brake)) - this.downSpot(time)[1];
  }

  downEye(time) {
    const { eye } = FALL_SHOT.down;
    const at = (name) => Track.at(eye[name], time);
    const spot = this.downSpot(time);
    const settled = at('settled');
    const shake = at('shake') * 0.1;
    const jolt = (rate, seed) => Jolt.at(time, rate, seed, shake);
    const [side, , back] = at('from');
    const high = this.above(time);
    const lens = (degrees) => Math.tan((degrees * Math.PI) / 360);
    const low = (eye.rest[2] / eye.rest[1] / lens(eye.fov.at(-1)[1])) * high * lens(at('fov'));
    const place = Vec.add(spot, [side * (1 - settled) + jolt(37, 1), high + jolt(31, 3), back * (1 - settled) + low * settled + jolt(33, 5)]);
    const way = Vec.unit(Vec.mix(Vec.unit(Vec.sub(Vec.add(spot, at('ahead')), place)), [0, -1, -0.0001], settled));
    return this.stage.see({ at: place, look: Vec.add(place, way, 10), roll: at('roll') + jolt(29, 7) * 5, fov: at('fov') });
  }

  renderDown(time, held, lens) {
    const { down } = FALL_SHOT;
    const { stage } = this;
    const { programs, field, hero, streaks, canvas } = stage;
    const at = (name) => Track.at(down[name], time);
    const { shutter } = LENS.motion;
    const eye = this.downEye(time);
    const spot = this.downSpot(time);
    const was = this.downSpot(time - shutter);
    const lit = at('lit');
    const land = Track.smooth(time, 21.05, 21.4);
    const axes = FallShot.axes(Vec.sub(spot, this.downSpot(time - 0.05)).map((part) => part || -1e-4));
    const lean = land * Math.PI * (held ? 0.5 : 1);
    const north = [0, 0, -1];
    const spin = (time - FALL_SHOT.flip) * down.spin * (1 - land);
    const facing = { forward: Vec.unit(Vec.add(Vec.scale(axes.along, Math.cos(lean)), north, Math.sin(lean))), up: Vec.turn(Vec.add(Vec.scale(north, Math.cos(lean)), axes.along, -Math.sin(lean)), axes.along, spin) };
    const fury = at('fury');
    const light = { ...this.light(axes, held, { flat: 1 - lit, key: down.key }), ...this.lampOf(spot, axes, held, fury * FALL_SHOT.plasma.lamp.power) };
    const plasma = this.plasma(spot, axes, { fury, held, trail: at('trail') });
    const settings = {
      uZen: [0, -900, 0, 0.001], uZenGlow: 1, uUnderZen: 0, uLit: lit, uTear: 0, uGrip: 0, uDawn: 0, uRed: at('red') * (held ? 0.25 : 1), uHole: 1, uBurn: 0, uLamps: 0, uDeck: 0, uBolt: 0, uAfter: at('after'),
      uWorldA: [0, 5000, 0, 1], uWorldB: [0, 5000, 0, 1], uPull: at('plates'), uShift: [0, 0, 0, 1], uSpace: 0, uUnder: [0.4, 0.2, 0.7],
    };
    hero.ready({ at: Vec.sub(spot, [0, 1 - land, 0]), time, wind: 1.7, guard: held ? 0 : 0.35, facing, rise: held ? 1 - land : 1 });
    stage.shine([0.35, 0.88, 0.32], spot, 7, (uMatrix) => stage.castHero(uMatrix));
    stage.begin(eye, time);
    const near = { ...eye.uniforms, ...light, ...settings, ...stage.shading, uTime: time };
    stage.backdrop('night', { ...settings, ...light });
    programs.plate.use(near);
    field.ground.draw();
    hero.render(programs.hero, { ...near, uSoot: held ? 0 : lit, uStand: -999 });
    this.placeStones(time, spot, axes);
    stage.renderRocks(near, { uBase: FALL_SHOT.light.stone.dark, uBaseB: FALL_SHOT.light.stone.pale, uHeat: held ? 0 : FALL_SHOT.light.heat });
    streaks.begin();
    hero.glow(streaks);
    this.addLines(time, spot, axes, held);
    this.addFlames(time, spot, axes, plasma, held);
    this.addTails(axes);
    streaks.render(canvas, programs.streak, eye);
    this.addSmoke(time, axes, held);
    return stage.finish({ ...this.lens(time, eye, spot), uExposure: at('exposure'), uPlain: at('plain'), ...lens }, {
      light,
      air: { name: 'airDown', settings: { ...plasma, uDeck: [...down.deck.high, at('deckThick'), 0], uDeckLight: down.deck.light, uDeckShade: down.deck.shade } },
      motion: stage.motion(this.downEye(time - shutter), { spot, step: Vec.sub(spot, was), size: 2.4, most: FALL_SHOT.blur.down }),
    });
  }
}

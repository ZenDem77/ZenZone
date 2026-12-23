import { SETTLEMENTS, SETTLEMENT_RULES, SETTLEMENT_STYLES } from '../data/settlements.js';
import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class Settlement {
  constructor({ id, x, y }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.settings = SETTLEMENTS[id];
    this.name = this.settings.name;
    this.style = this.settings.style;
    this.kind = SETTLEMENT_STYLES[this.style].kind;
    this.halfWidth = this.settings.width / 2;
    this.halfHeight = this.settings.height / 2;
    const { border } = SETTLEMENT_RULES;
    this.zone = { x: x - this.halfWidth - border, y: y - this.halfHeight - border, width: this.settings.width + border * 2, height: this.settings.height + border * 2 };
    this.fires = this.settings.fires.map((fire) => ({ x: x + fire.x, y: y + fire.y }));
    this.tiles = this.createTiles();
  }

  get mark() {
    return { x: this.x, y: this.zone.y - SETTLEMENT_RULES.markLift };
  }

  depth({ x, y }) {
    const { zone } = this;
    return Math.min(x - zone.x, zone.x + zone.width - x, y - zone.y, zone.y + zone.height - y);
  }

  contains(point, margin = 0) {
    return this.depth(point) > -margin;
  }

  createTiles() {
    const { width, height, gap, opacity, skip } = CONFIG.landscape.pavement;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(this.settings.seed);
    const tiles = [];
    for (let row = 0; row * height < this.settings.height; row++) {
      const shift = row % 2 ? -width / 2 : 0;
      for (let column = 0; column * width + shift < this.settings.width; column++) {
        const left = Math.max(0, column * width + shift);
        const right = Math.min(this.settings.width, (column + 1) * width + shift);
        const alpha = random.range(...opacity);
        if (random.next() < skip) continue;
        tiles.push({ x: this.x - this.halfWidth + left + gap, y: this.y - this.halfHeight + row * height + gap, width: right - left - gap * 2, height: height - gap * 2, alpha });
      }
    }
    return tiles;
  }

  propSpecs() {
    const inside = this.settings.props.map((prop) => ({ ...prop, x: this.x + prop.x, y: this.y + prop.y, phase: 0 }));
    return [...inside, ...this.borderSpecs()].map((spec) => ({ variant: 0, ...spec, ...(spec.kind === 'tree' ? {} : { style: this.style }) }));
  }

  borderSpecs() {
    const stone = this.kind === 'kingdom';
    const { piece, gatePieces } = SETTLEMENT_RULES;
    const { halfWidth, halfHeight } = this;
    const specs = [];
    const isFlat = (side) => side === 'north' || side === 'south';
    const gateReach = (side) => (piece * (((isFlat(side) ? halfWidth : halfHeight) * 2) / piece % 2 ? gatePieces.odd : gatePieces.even)) / 2;
    const inGate = (side, at) => this.settings.gates.includes(side) && Math.abs(at) < gateReach(side);
    for (const [side, y] of [['north', -halfHeight], ['south', halfHeight]]) {
      for (let at = -halfWidth + piece / 2; at < halfWidth; at += piece) {
        if (!inGate(side, at)) specs.push({ kind: stone ? 'wallRow' : 'fenceRow', x: this.x + at, y: this.y + y });
      }
    }
    for (const [side, x] of [['west', -halfWidth], ['east', halfWidth]]) {
      for (let at = -halfHeight + piece / 2; at < halfHeight; at += piece) {
        const first = at - piece < -halfHeight || inGate(side, at - piece);
        if (!inGate(side, at)) specs.push({ kind: stone ? 'wallColumn' : 'fenceColumn', x: this.x + x, y: this.y + at + piece / 2, variant: first ? 1 : 0 });
      }
    }
    const post = stone ? 'wallTower' : 'fencePost';
    for (const x of [-halfWidth, halfWidth]) for (const y of [-halfHeight, halfHeight]) specs.push({ kind: post, x: this.x + x, y: this.y + y + 2 });
    for (const side of this.settings.gates) {
      for (const at of [-gateReach(side), gateReach(side)]) {
        const flat = isFlat(side);
        const edge = side === 'north' || side === 'west' ? -1 : 1;
        specs.push({ kind: post, x: this.x + (flat ? at : edge * halfWidth), y: this.y + (flat ? edge * halfHeight + 2 : at), variant: 1 });
      }
    }
    return specs;
  }
}

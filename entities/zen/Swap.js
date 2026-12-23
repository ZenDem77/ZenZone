import { SwapArt } from '../../render/zen/SwapArt.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';
import { ZenSkill } from './ZenSkill.js';

export class Swap extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.spots = null;
    this.target = null;
  }

  prepare(world) {
    this.target = world.player;
  }

  strike(clock, world) {
    const { boss, settings: { blast } } = this;
    const { player } = world;
    if (!player.alive) return;
    const from = { x: boss.x, y: boss.y };
    const to = { x: player.x, y: player.y };
    this.spots = { at: boss.time, zen: from, player: to };
    player.relocate(from);
    Object.assign(boss, to);
    world.map.resolveCircle(player);
    boss.brain.refocus(player);
    boss.faceToward(player);
    boss.attackVoice('swap', world);
    boss.hazards.push(new GroundHazard(boss, { ...from, type: 'normal', radius: blast.radius, delay: blast.delay, sound: 'swapBlast', drawLanded: SwapArt.blast }));
  }

  renderWindup(ctx) {
    SwapArt.link(ctx, this.boss, this.target);
  }

  render(ctx) {
    if (this.spots) SwapArt.trade(ctx, this.spots, this.boss.time - this.spots.at);
  }
}

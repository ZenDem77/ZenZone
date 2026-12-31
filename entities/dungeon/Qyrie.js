import { DungeonBoss } from './DungeonBoss.js';

export class Qyrie extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.twins = [];
    this.revealLeft = 0;
  }

  get intangible() {
    return this.script?.name === 'split';
  }

  isInvincible(clock) {
    return this.intangible || super.isInvincible(clock);
  }

  onScriptStart(name, world) {
    if (name === 'split') world.sound('moonVanish', { at: this });
  }

  runScript(dt, clock, world) {
    if (this.scriptTime < this.kit.split.vanish) return;
    this.appear(world);
    this.finishScript();
  }

  appear(world) {
    const { distance, twins, combinedTwins, hitsToReveal } = this.kit.split;
    const { map } = world;
    const quarry = this.quarry(world);
    const count = 1 + (this.combined ? combinedTwins : twins);
    const from = Math.random() * Math.PI * 2;
    const spots = Array.from({ length: count }, (_, index) => {
      const angle = from + (index / count) * Math.PI * 2;
      const spot = { x: quarry.x + Math.cos(angle) * distance, y: quarry.y + Math.sin(angle) * distance, radius: this.radius };
      map.resolveCircle(spot);
      return spot;
    });
    const real = Math.floor(Math.random() * count);
    Object.assign(this, { x: spots[real].x, y: spots[real].y, revealLeft: hitsToReveal });
    world.sound('moonAppear', { at: quarry });
    this.faceToward(quarry);
    this.twins = spots.filter((_, index) => index !== real).map((spot) => world.spawnTwin(this, spot));
    this.twins.forEach((twin) => { twin.phase = this.phase; });
  }

  get disguised() {
    return this.revealLeft > 0 && this.twins.some((twin) => twin.alive);
  }

  struck(attackType, clock, world) {
    super.struck(attackType, clock, world);
    if (this.revealLeft <= 0) return;
    this.revealLeft -= 1;
    if (this.revealLeft > 0) return;
    if (this.twins.some((twin) => twin.alive)) world.sound('moonPop', { at: this });
    this.twins.forEach((twin) => { twin.alive = false; });
  }

  render(ctx, clock) {
    if (!this.intangible) {
      super.render(ctx, clock);
      return;
    }
    const shown = Math.max(0, 1 - this.scriptTime / this.kit.split.vanish);
    ctx.save();
    ctx.globalAlpha *= shown;
    super.render(ctx, clock);
    ctx.restore();
  }
}

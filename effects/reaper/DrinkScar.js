import { Ruin } from '../../cinematics/ultimates/solid/Ruin.js';
import { SOLID_ULTIMATE } from '../../data/ultimates/solid.js';
import { DRINK_ART } from '../../data/reaper/slashes.js';
import { RuinDust } from '../RuinDust.js';
import { RuinScar } from '../RuinScar.js';

const { unit } = SOLID_ULTIMATE;

export class DrinkScar extends RuinScar {
  constructor(wound, center, settings, map) {
    super(wound, center, settings, map);
    this.center = { ...center };
    this.reach = wound.reach * unit;
  }

  static wound({ center, area, lines }) {
    const { bowl, gash, last } = DRINK_ART.ground;
    const local = ({ x, y }) => [(x - center.x) / unit, (y - center.y) / unit];
    const cuts = lines.map(([from, to], index) => ({ line: [local(from), local(to)], wide: index === lines.length - 1 ? last : gash }));
    return new Ruin({ bowls: [{ at: [0, 0], wide: (area * bowl) / unit }], cuts }, [0, 0, 0], [0, 0, 1]);
  }

  static leave(drink, seed, { deathEffects, map }) {
    const { scar, dust } = DRINK_ART.ground;
    const wound = DrinkScar.wound(drink);
    const center = { ...drink.center };
    deathEffects.addScar(new DrinkScar(wound, center, { ...scar, seed }, map));
    deathEffects.addScar(new RuinDust(wound, center, { ...dust, seed }));
  }

  render(ctx) {
    const share = Math.min(1, this.age / this.look.open);
    if (share <= 0) return;
    ctx.save();
    if (share < 1) {
      ctx.beginPath();
      ctx.arc(this.center.x, this.center.y, this.reach * (1 - (1 - share) ** 2), 0, Math.PI * 2);
      ctx.clip();
    }
    super.render(ctx);
    ctx.restore();
  }
}

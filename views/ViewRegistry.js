import { MeleePlayer } from '../entities/MeleePlayer.js';
import { RangedPlayer } from '../entities/RangedPlayer.js';
import { Enemy } from '../entities/Enemy.js';
import { Arrow } from '../entities/Arrow.js';
import { Projectile } from '../entities/Projectile.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { MeleePlayerView } from './MeleePlayerView.js';
import { RangedPlayerView } from './RangedPlayerView.js';
import { EnemyView } from './EnemyView.js';
import { ArrowView } from './ArrowView.js';
import { ProjectileView } from './ProjectileView.js';
import { DropView } from './DropView.js';
import { EntranceView } from './EntranceView.js';

const VIEW_TYPES = [
  [MeleePlayer, MeleePlayerView],
  [RangedPlayer, RangedPlayerView],
  [Enemy, EnemyView],
  [Arrow, ArrowView],
  [Projectile, ProjectileView],
  [ItemDrop, DropView],
  [BossEntrance, EntranceView],
];

export class ViewRegistry {
  constructor() {
    this.views = new WeakMap();
  }

  static create(entity) {
    const [, View] = VIEW_TYPES.find(([Type]) => entity instanceof Type);
    return new View(entity);
  }

  of(entity) {
    let view = this.views.get(entity);
    if (!view) {
      view = ViewRegistry.create(entity);
      this.views.set(entity, view);
    }
    return view;
  }

  render(ctx, entity, ...args) {
    this.of(entity).render(ctx, ...args);
  }
}

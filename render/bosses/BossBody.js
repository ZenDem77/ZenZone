import { FrostArt } from './FrostArt.js';
import { MoonArt } from './MoonArt.js';
import { PashArt } from './PashArt.js';
import { RootArt } from './RootArt.js';
import { SunArt } from './SunArt.js';
import { YoriArt } from './YoriArt.js';

const ARTS = { matt: RootArt, qyrie: MoonArt, moonTwin: MoonArt, terence: FrostArt, frank: SunArt, pash: PashArt, yori: YoriArt };

export class BossBody {
  static under(ctx, boss, body, clock) {
    ARTS[boss.tierId].under(ctx, boss, body, clock);
  }

  static over(ctx, boss, body, clock) {
    ARTS[boss.tierId].over(ctx, boss, body, clock);
  }
}

import { ITEM_TEXT, LUCK } from '../data/usableItems.js';
import { CalloutText } from '../effects/CalloutText.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class Luck {
  static burst({ x, y }, { ring, sparks }, world) {
    world.effects.ring(x, y, LUCK.color, ring);
    world.effects.sparks(x, y, LUCK.color, sparks);
  }

  static begin(world) {
    world.game.run.lucky = true;
    world.sound('cloverUse');
    Luck.burst(world.player, LUCK.use, world);
    world.announce(ITEM_TEXT.clover.used);
  }

  static celebrate(enemy, world) {
    world.sound('cloverPaid', { at: enemy });
    Luck.burst(enemy, LUCK.paid, world);
    world.effects.add(new CalloutText(enemy, TutorialText.pick(ITEM_TEXT.clover.paid, world.game.tutorialProgress?.simpleMode), LUCK.callout));
  }
}

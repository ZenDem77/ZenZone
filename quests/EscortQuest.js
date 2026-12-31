import { DialogueScene } from '../cinematics/DialogueScene.js';
import { OLD_GATE, WALKER } from '../data/friends.js';
import { QUEST_RULES, QUEST_VIEW } from '../data/quests.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { STORY_TALKS } from '../data/storyText.js';
import { QuestKind } from './QuestKind.js';

const WALK = 2;

export class EscortQuest extends QuestKind {
  constructor(id, system) {
    super(id, system);
    this.reset();
  }

  reset() {
    this.walker = null;
    this.laid = null;
  }

  isOpen(quest) {
    return quest.stage === 1;
  }

  cleared(quest, world) {
    this.advance(quest, 1);
    world.sound('campCleared');
    world.game.saveRun();
  }

  update(dt, quest, world) {
    if (quest.done) return;
    if (quest.stage === 0) super.update(dt, quest, world);
    else if (quest.stage === 1 && this.distance(quest, world) <= QUEST_RULES.touch) this.free(quest, world);
    else if (quest.stage === WALK) this.walk(dt, quest, world);
  }

  free(quest, world) {
    const { ring } = QUEST_VIEW;
    world.effects.ring(quest.site.x, quest.site.y, ring.color, ring);
    world.sound('campCleared');
    this.advance(quest, WALK);
    world.game.saveRun();
  }

  get company() {
    const quest = this.system.log.find('witness');
    return this.walker ?? (quest?.stage === WALK && !quest.done ? quest.site : null);
  }

  tick(dt) {
    if (this.walker?.leaving !== undefined) this.walker.leaving += dt;
    if (this.walker?.leaving > WALKER.fade) this.walker = null;
  }

  static goal(world) {
    const goal = { x: OLD_GATE.x, y: OLD_GATE.y, radius: RESIDENT_RULES.radius };
    world.map.resolveCircle(goal);
    return goal;
  }

  walk(dt, quest, world) {
    const { player } = world;
    const { wait, resume, arrive, talkAt, speed } = WALKER;
    const walker = this.walker ??= { x: quest.site.x, y: quest.site.y, radius: RESIDENT_RULES.radius, angle: 0, stride: 0, time: 0, told: 0, waiting: false, path: null, pathAge: Infinity };
    const lines = STORY_TALKS.witness.walk;
    const gap = Math.hypot(player.x - walker.x, player.y - walker.y);
    walker.waiting = gap > (walker.waiting ? resume : wait);
    if (!walker.waiting) walker.time += dt;
    if (walker.told < lines.length && walker.time >= talkAt[walker.told]) world.say('ebba', lines[walker.told++].text);
    const goal = EscortQuest.goal(world);
    const left = Math.hypot(goal.x - walker.x, goal.y - walker.y);
    walker.moving = !walker.waiting && left > arrive;
    if (walker.moving) this.step(walker, goal, speed * dt, dt, world);
    else walker.angle = Math.atan2(player.y - walker.y, player.x - walker.x);
    quest.site = { x: walker.x, y: walker.y };
    if (left <= arrive && walker.told >= lines.length && !world.subtitle.active && gap < wait && !world.isFighting()) this.remember(quest, world);
  }

  step(walker, goal, distance, dt, world) {
    const paths = world.footpaths;
    walker.pathAge += dt;
    if (!walker.path?.length || walker.pathAge > 4) {
      walker.path = paths.clearPath(walker, goal, walker.radius) ? [goal] : paths.findPath(walker, goal, walker.radius);
      walker.pathAge = 0;
    }
    const next = walker.path?.[0] ?? goal;
    const gap = Math.hypot(next.x - walker.x, next.y - walker.y);
    if (gap <= distance + 4) walker.path?.shift();
    if (gap < 0.001) return;
    walker.angle = Math.atan2(next.y - walker.y, next.x - walker.x);
    walker.stride += dt;
    walker.x += ((next.x - walker.x) / gap) * Math.min(gap, distance);
    walker.y += ((next.y - walker.y) / gap) * Math.min(gap, distance);
    world.map.resolveCircle(walker);
  }

  remember(quest, world) {
    const { walker } = this;
    walker.moving = false;
    this.finish(quest);
    world.game.run.story.tell('flowers');
    world.game.saveRun();
    world.playScene(new DialogueScene(world, walker, STORY_TALKS.witness.place, {
      score: world.storySong,
      canSkip: false,
      onAct: () => {
        this.laid = world.map.visuals.time;
        world.sound('flowerLaid');
      },
      onEnd: () => {
        this.laid = -Infinity;
        walker.leaving = 0;
      },
    }));
  }

  flowers(world) {
    const { story } = world.game.run;
    if (!story.told.includes('flowers')) return 0;
    if (this.laid === null) return this.walker ? 0 : 4;
    return Math.max(0, (world.map.visuals.time - this.laid) * 3);
  }
}

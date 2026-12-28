import { FireRest } from '../cinematics/FireRest.js';
import { FIRE_SPOTS, NIGHT_SPOT, STORY_SPOT } from '../data/friends.js';
import { STORY_BLOSSOM } from '../data/items.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { FRIENDS } from '../data/song.js';
import { STORY_POINTERS, STORY_PROMPTS, STORY_SPOTS } from '../data/storyText.js';
import { StorySpotRenderer } from '../render/StorySpotRenderer.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { StoryProgress } from './StoryProgress.js';

export class StorySpots {
  constructor(world) {
    this.world = world;
    this.list = [];
    this.near = null;
  }

  update() {
    const { world } = this;
    const { player } = world;
    this.list = world.quests ? StorySpots.open(world.game.run) : [];
    const reachable = this.list.filter((spot) => spot.waiting && Math.hypot(spot.x - player.x, spot.y - player.y) < STORY_SPOT.reach);
    this.near = reachable[0] ?? null;
  }

  static open(run) {
    const { quests, story } = run;
    const camping = quests.find('campfires');
    const known = Boolean(camping) || quests.finished.includes('campfires');
    const fires = known ? FRIENDS.map((id) => ({ id, ...FIRE_SPOTS[id], radius: STORY_SPOT.clearance, waiting: Boolean(camping) && !story.fires.includes(id), prompt: STORY_PROMPTS.sit })) : [];
    const night = StoryProgress.nightWaits(run) ? [{ id: 'night', ...NIGHT_SPOT, radius: STORY_SPOT.clearance, waiting: true, prompt: STORY_PROMPTS.join, lit: true }] : [];
    return [...fires, ...night];
  }

  get momentOnScreen() {
    const { world } = this;
    if (!world.quests) return false;
    const { company } = world.quests.kinds.escort;
    return [...StorySpots.open(world.game.run), ...(company ? [company] : [])].some((spot) => world.isOnScreen(spot));
  }

  open(input) {
    const { near, world } = this;
    if (!near || !input.wasPressed(RESIDENT_RULES.key) || world.isFighting()) return false;
    if (near.id === 'night') this.joinNight();
    else this.rest(near);
    return true;
  }

  rest(spot) {
    const { world } = this;
    const { run, tutorialProgress } = world.game;
    this.near = null;
    run.story.remember('fires', spot.id);
    world.game.saveRun();
    world.playScene(new FireRest(world, spot, () => world.game.openMemory(spot.id, { onClose: () => {
      if (spot.id === 'qyrie') tutorialProgress.unlock('batak');
      world.companion.brain.greet();
    } })));
  }

  joinNight() {
    const { world } = this;
    this.near = null;
    world.game.openMemory('night', { onClose: () => {
      const { run } = world.game;
      run.story.night = true;
      run.player.inventory.add(STORY_BLOSSOM.id, 1);
      world.sound(STORY_BLOSSOM.sound);
      world.tell(STORY_POINTERS.last);
      world.game.saveRun();
    } });
  }

  markers() {
    const { world } = this;
    const night = this.list.find(({ id }) => id === 'night');
    if (!night) return [];
    const { simpleMode } = world.game.tutorialProgress;
    const pick = (entry) => TutorialText.pick(entry, simpleMode, TutorialText.values());
    return [{ type: 'quest', id: 'night', x: night.x, y: night.y, ready: false, tracked: true, story: true, petals: StoryProgress.petals(world.game.run), note: { name: pick(STORY_SPOTS.night), label: '', text: pick(STORY_POINTERS.night) } }];
  }

  render(ctx, time) {
    this.list.filter((spot) => this.world.isOnScreen(spot)).forEach((spot) => StorySpotRenderer.render(ctx, spot, time));
  }

  renderLabels(ctx, simple) {
    if (this.near) StorySpotRenderer.label(ctx, this.near, simple);
  }
}

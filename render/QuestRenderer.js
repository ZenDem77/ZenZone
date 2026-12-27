import { CONFIG } from '../data/config.js';
import { QUESTS, QUEST_VIEW } from '../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { StoryFlower } from './StoryFlower.js';
import { QuestText } from '../quests/QuestText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { WalkerRenderer } from './WalkerRenderer.js';
import { DungeonProps } from './DungeonProps.js';
import { GateRenderer } from './GateRenderer.js';

export class QuestRenderer {
  static sites(world, type) {
    return world.game.run.quests.active.filter((quest) => QUESTS[quest.id].type === type && quest.site && world.isOnScreen({ ...quest.site, radius: QUEST_VIEW.banner.height }));
  }

  static render(ctx, world, time) {
    const { rescue, defend } = world.quests.kinds;
    for (const quest of QuestRenderer.sites(world, 'rescue')) DungeonProps.captive(ctx, quest.site, { open: rescue.isOpen(quest), freedAge: null, time });
    WalkerRenderer.render(ctx, world, QuestRenderer.sites(world, 'escort'), time);
    for (const captive of rescue.freed) DungeonProps.captive(ctx, captive, { open: true, freedAge: captive.age, time });
    for (const quest of QuestRenderer.sites(world, 'defend')) QuestRenderer.banner(ctx, quest, defend.banner(quest), defend.settings, time);
  }

  static banner(ctx, quest, { hp, ring }, { ringTime }, time) {
    const { banner } = QUEST_VIEW;
    const { pole, cloth, clothLow, outline, height, width, bar } = banner;
    const { x, y } = quest.site;
    if (quest.stage === 0) GateRenderer.ring(ctx, { x, y }, ring / ringTime, QUEST_VIEW.gold, banner.ring);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(29, 26, 43, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.fillStyle = pole;
    ctx.beginPath();
    ctx.rect(-4, -height, 8, height + 4);
    ctx.fill();
    ctx.stroke();
    const wave = Math.sin(time * 2.6) * 4;
    const low = height * 0.52;
    ctx.fillStyle = hp < bar.lowBelow ? clothLow : cloth;
    ctx.beginPath();
    ctx.moveTo(4, -height + 4);
    ctx.quadraticCurveTo(width * 0.5, -height + 4 - wave, width, -height + 10 + wave);
    ctx.lineTo(width * 0.78, -height + 4 + low * 0.5 + wave * 0.6);
    ctx.lineTo(width, -height + low + wave);
    ctx.quadraticCurveTo(width * 0.5, -height + low - wave, 4, -height + low);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  static bannerBar(ctx, { x, y }, hp) {
    const { width, height, lift, back, fill, low, lowBelow } = QUEST_VIEW.banner.bar;
    ctx.save();
    ctx.translate(x - width / 2, y - lift);
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(-2, -2, width + 4, height + 4, height / 2 + 2);
    ctx.fill();
    ctx.fillStyle = hp < lowBelow ? low : fill;
    ctx.beginPath();
    ctx.roundRect(0, 0, Math.max(height, width * hp), height, height / 2);
    ctx.fill();
    ctx.restore();
  }

  static renderLabels(ctx, world, simple) {
    const { rescue, defend } = world.quests.kinds;
    const { drop, size } = QUEST_VIEW.hint;
    const text = (entry) => TutorialText.pick(entry, simple);
    for (const quest of QuestRenderer.sites(world, 'rescue')) DungeonProps.label(ctx, text(rescue.isOpen(quest) ? QUEST_TEXT.free : QUEST_TEXT.guarded), quest.site.x, quest.site.y + drop, size);
    for (const quest of QuestRenderer.sites(world, 'escort')) if (quest.stage < 2) DungeonProps.label(ctx, text(quest.stage === 1 ? QUEST_TEXT.free : QUEST_TEXT.guarded), quest.site.x, quest.site.y + drop, size);
    for (const captive of rescue.freed) DungeonProps.label(ctx, text(QUEST_TEXT.thanks), captive.x, captive.y + drop, size);
    for (const quest of QuestRenderer.sites(world, 'defend')) {
      const banner = defend.banner(quest);
      if (quest.stage > 0) QuestRenderer.bannerBar(ctx, quest.site, banner.hp);
      else DungeonProps.label(ctx, text(banner.wait > 0 ? QUEST_TEXT.regroup : QUEST_TEXT.alarm), quest.site.x, quest.site.y + drop + QUEST_VIEW.banner.ring.radius / 2, size);
    }
    for (const quest of world.game.run.quests.active) {
      const prey = QUESTS[quest.id].type === 'hunt' ? world.quests.kinds.hunt.prey(quest, world) : null;
      if (prey && world.isOnScreen(prey)) DungeonProps.label(ctx, QuestText.format(QUEST_STORIES[quest.id].prey, quest, simple), prey.x, prey.y - prey.radius - QUEST_VIEW.name.lift, QUEST_VIEW.name.size);
    }
    if (!world.talk.active) QuestRenderer.marks(ctx, world);
  }

  static ground(ctx, world, time) {
    for (const resident of world.settlements.nearby(world.player)) {
      const state = world.quests.storyMark(resident);
      if (state && state !== 'waiting' && world.isOnScreen(resident)) StoryFlower.ground(ctx, resident, state, time);
    }
  }

  static marks(ctx, world) {
    const { mark } = QUEST_VIEW;
    const petals = StoryProgress.petals(world.game.run);
    const { time } = world.map.visuals;
    const labelled = world.hovered ?? world.settlements.listener;
    for (const resident of world.settlements.nearby(world.player)) {
      if (!world.isOnScreen(resident)) continue;
      const chapter = world.quests.storyMark(resident);
      const kind = chapter ?? world.quests.markFor(resident);
      QuestRenderer.greeting(ctx, world, resident, resident === labelled, kind !== null);
      if (!kind) continue;
      const above = resident === labelled && world.player.y >= resident.y;
      const y = resident.y - (above ? mark.aboveLabel : resident.radius + mark.lift) + Math.sin(time * mark.rate) * mark.bob;
      if (chapter) StoryFlower.mark(ctx, chapter, resident.x, y, petals, time);
      else QuestRenderer.mark(ctx, kind, resident.x, y);
    }
  }

  static greeting(ctx, world, resident, labelled, marked) {
    const { reach, size, color, lift, beside } = QUEST_VIEW.greet;
    const { player } = world;
    if (labelled || !world.game.run.titles.wears('friendOfAll') || Math.hypot(player.x - resident.x, player.y - resident.y) > reach) return;
    const time = world.map.visuals.time * 1.6 + resident.x;
    ctx.save();
    ctx.translate(resident.x + (marked ? beside : 0), resident.y - resident.radius - lift - Math.abs(Math.sin(time)) * 6);
    ctx.strokeStyle = QUEST_VIEW.goldInk;
    ctx.lineWidth = 3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.bezierCurveTo(-size * 1.7, -size * 0.1, -size * 0.8, -size * 1.4, 0, -size * 0.45);
    ctx.bezierCurveTo(size * 0.8, -size * 1.4, size * 1.7, -size * 0.1, 0, size);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  static mark(ctx, kind, x, y) {
    const { gold, goldInk, idle, mark } = QUEST_VIEW;
    const { questReady } = CONFIG.worldMap.icons;
    const half = mark.size * 0.62;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = 3;
    ctx.fillStyle = { offer: gold, ready: questReady, waiting: idle }[kind];
    ctx.beginPath();
    [[0, -half * 1.15], [half * 0.9, -half * 0.1], [0, half * 1.15], [-half * 0.9, -half * 0.1]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = goldInk;
    ctx.font = `bold ${mark.size * 0.72}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText({ offer: '!', ready: '?', waiting: '…' }[kind], 0, -1);
    ctx.restore();
  }
}

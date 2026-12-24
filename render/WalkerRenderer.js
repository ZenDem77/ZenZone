import { OLD_GATE, WALKER } from '../data/friends.js';
import { RESIDENTS } from '../data/residents.js';
import { DungeonProps } from './DungeonProps.js';
import { FlowerRenderer } from './FlowerRenderer.js';
import { ResidentRenderer } from './ResidentRenderer.js';

const EBBA = RESIDENTS.find(({ id }) => id === 'ebba');

export class WalkerRenderer {
  static render(ctx, world, sites, time) {
    const { escort } = world.quests.kinds;
    if (world.isOnScreen(OLD_GATE)) FlowerRenderer.row(ctx, OLD_GATE.x, OLD_GATE.y - 62, 4, { shown: escort.flowers(world) });
    for (const quest of sites) if (quest.stage < 2) DungeonProps.captive(ctx, quest.site, { open: quest.stage === 1, freedAge: null, time });
    if (escort.walker) WalkerRenderer.figure(ctx, world, escort.walker, time);
  }

  static figure(ctx, { storyScene }, { x, y, radius, angle, stride, moving, leaving = 0 }, time) {
    const talking = storyScene?.box;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - leaving / WALKER.fade);
    ctx.save();
    ctx.globalAlpha *= 0.25;
    ctx.fillStyle = '#0a0814';
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.85, radius, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.translate(x, y - (moving ? Math.abs(Math.sin(stride * 5)) * 3 : 0));
    ctx.rotate(moving ? Math.sin(stride * 5) * 0.05 : 0);
    ResidentRenderer.figure(ctx, EBBA, radius * EBBA.size, { face: talking ? talking.line.face ?? 'calm' : 'calm', time, speaking: Boolean(talking?.speaking), gaze: { x: Math.cos(angle) * 3, y: Math.sin(angle) * 2 }, side: 1 });
    ctx.restore();
  }
}

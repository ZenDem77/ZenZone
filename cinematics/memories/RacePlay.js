import { MEMORY_RULES, RACE } from '../../data/memories.js';
import { CONFIG } from '../../data/config.js';
import { FIRE_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';

export class RacePlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    Object.assign(this.hero, RACE.start);
    this.friends = MemoryPlay.place(RACE.friends);
    this.friends.matt.face = 'happy';
    this.bag = null;
    this.carrying = false;
    this.ground = new MemoryGround('highland', { width: RACE.width, clear: ({ x, y }) => y > 225 || Math.abs(x - RACE.tree.x) < 260 });
  }

  get prompt() {
    if (this.phase === 'end') return null;
    return this.bag ? STORY_PROMPTS.bag : STORY_PROMPTS.race;
  }

  play(dt, input, passes) {
    const { hero, friends } = this;
    const { matt } = friends;
    const { height } = CONFIG.canvas;
    this.walk(dt, MemoryPlay.wish(input), { left: 60, right: RACE.width - 90, top: 250, bottom: height - 130 });
    this.follow(dt, RACE.width, height);
    if (this.phase === 'start') {
      if (passes(RACE.callAt)) this.say('matt', FIRE_LINES.matt.go);
      if (this.phaseAge >= RACE.callAt) MemoryPlay.toward(matt, { x: RACE.tree.x - 90, y: 400 }, RACE.matt * dt);
      if (this.phaseAge >= RACE.runAt) this.trail(dt);
      if (hero.x > RACE.dropAfter) this.dropBag();
      return;
    }
    MemoryPlay.toward(matt, { x: RACE.tree.x - 90, y: 400 }, RACE.matt * dt);
    this.trail(dt);
    if (this.bag && MemoryPlay.near(hero, this.bag, RACE.touch)) {
      this.bag = null;
      this.carrying = true;
      this.stage.sound('bagGet');
    }
    if (this.phase === 'bag' && this.carrying && MemoryPlay.near(hero, matt, RACE.meet)) {
      this.carrying = false;
      this.say('matt', FIRE_LINES.matt.bag);
      this.enter('end');
    }
    if (this.phase === 'end' && this.phaseAge > RACE.linger) this.end();
  }

  trail(dt) {
    const { qyrie, terence, frank } = this.friends;
    [qyrie, terence, frank].forEach((friend, index) => MemoryPlay.toward(friend, { x: RACE.tree.x - 230 - index * 60, y: 330 + index * 80 }, RACE.others * dt));
  }

  dropBag() {
    this.bag = { x: this.hero.x - RACE.dropBehind, y: 430 };
    this.stage.sound('bagDrop');
    this.enter('bag');
  }

  actors() {
    const { tree } = RACE;
    return [
      ...super.actors(),
      { y: tree.y, draw: (ctx) => this.ground.tree(ctx, { ...tree, size: 3.1 }, this.time) },
      ...(this.bag ? [{ y: this.bag.y, draw: (ctx) => RacePlay.sack(ctx, this.bag.x, this.bag.y - Math.abs(Math.sin(this.time * 3)) * 5, 1.25) }] : []),
      ...(this.carrying ? [{ y: this.hero.y + 1, draw: (ctx) => RacePlay.sack(ctx, this.hero.x - 26 * MEMORY_RULES.scale, this.hero.y + 6, 0.95) }] : []),
    ];
  }

  static sack(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#2a1c18';
    ctx.fillStyle = '#c89a62';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.quadraticCurveTo(-24, 4, -14, 14);
    ctx.quadraticCurveTo(0, 20, 14, 14);
    ctx.quadraticCurveTo(24, 4, 7, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0dfb7';
    ctx.beginPath();
    ctx.ellipse(6, -17, 7, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#8d3f35';
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.lineTo(8, -11);
    ctx.stroke();
    ctx.restore();
  }
}

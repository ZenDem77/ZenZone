import { DungeonBossIntro } from '../cinematics/DungeonBossIntro.js';
import { ARENA_FLOOR, ARENA_STUN, MOONGLASS_VIEW, STUN_COUNTER } from '../data/arena.js';
import { ARENA_TEXT } from '../data/arenaText.js';
import { CONFIG } from '../data/config.js';
import { BOSS_CAMERA } from '../data/dungeonBosses.js';
import { DUNGEON_RULES } from '../data/dungeons.js';
import { CinematicOverlay } from '../cinematics/CinematicOverlay.js';
import { DungeonBoss } from '../entities/dungeon/DungeonBoss.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { ArenaResult } from '../ui/arena/ArenaResult.js';
import { StunCounter } from '../ui/arena/StunCounter.js';
import { BossPanel } from '../ui/BossPanel.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { ArenaMap } from '../world/ArenaMap.js';
import { CombatState } from './CombatState.js';

const STAR_RULES = {
  win: () => true,
  time: ({ need }, { time }) => time <= need,
};

export class ArenaState extends CombatState {
  constructor(game) {
    super(game, new ArenaMap());
    this.allowsCharacterScreen = false;
    this.allowsJournal = false;
    this.pauseMenu.leavable = true;
    this.bossPanel = new BossPanel();
    this.banner = new NoticeBanner(CONFIG.worldMap.notice);
    this.resultView = new ArenaResult();
    this.look = { x: 0, y: 0 };
    this.entry = null;
    this.visit = null;
    this.foe = null;
    this.saved = null;
    this.intro = null;
    this.result = null;
    this.ending = null;
    this.time = 0;
    this.fadeAge = Infinity;
  }

  createMap(map) {
    return map;
  }

  get showsCharacterButton() {
    return false;
  }

  get showsJournalButton() {
    return false;
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get soundscape() {
    return 'moonglass';
  }

  get mirror() {
    return this.map.visuals;
  }

  get boss() {
    return this.enemies.find((enemy) => enemy instanceof DungeonBoss) ?? null;
  }

  get cinematic() {
    return this.intro !== null || super.cinematic;
  }

  mourned() {
    return this.intro ? this.boss : null;
  }

  enter({ player, entry, snapshot, visit }) {
    Object.assign(this, { player, entry, visit, saved: snapshot });
    this.map.visuals.look = entry.floor;
    this.titleCard.clear();
    this.banner.clear();
    this.notice.clear();
    this.fight({ intro: true });
    this.fadeAge = 0;
    const { arena } = this.game.run;
    if (!arena.visited) this.banner.queue([TutorialText.pick(ARENA_TEXT.firstVisit, this.simple)]);
    arena.visited = true;
  }

  loadSteps() {
    return [() => this.render(this.game.ctx), ...this.ultimateSteps()];
  }

  loadInfo() {
    return {
      title: this.foe.tier.name,
      subtitle: TutorialText.pick(ARENA_TEXT.name, this.simple),
      theme: 'arena',
      difficulty: this.game.run.difficulty,
      simple: this.simple,
      minTime: CONFIG.loading.shortTime,
    };
  }

  fight({ intro }) {
    const { player, entry, map } = this;
    const { clock, run } = this.game;
    const { spawn, delay, guard } = ARENA_FLOOR;
    this.stopStunLoop();
    this.enemies = [];
    this.drops.clear();
    this.visit.prepare(clock, entry);
    Object.assign(player, { x: map.center.x, y: map.center.y + spawn.player });
    this.resetCombat();
    player.guard(clock, guard);
    this.foe = ArenaRoster.create(entry, { x: map.center.x, y: map.center.y + spawn.boss }, run);
    this.foe.dormantUntil = clock + delay;
    this.foe.faceToward(player);
    player.unseen?.settle(this.foe);
    player.dread?.settle(this.foe);
    this.enemies.push(this.foe);
    Object.assign(this, { time: 0, result: null, ending: null });
    this.look = this.wantedLook();
    this.camera.follow(this.cameraTarget(), map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.intro = intro ? new DungeonBossIntro(this, this.foe) : null;
  }

  again() {
    this.fight({ intro: false });
    this.game.input.suppressHeld();
    this.game.setPointer(false);
  }

  leave({ list = false } = {}) {
    const { visit, player, entry, game } = this;
    const { place } = game.states.Map.moonglass;
    this.stopStunLoop();
    this.result = null;
    visit.leave(game.clock);
    game.changeState('Map', { resume: true, player, at: place.edge });
    visit.leave(game.clock);
    game.states.Map.wakeAtPool({ entry, list });
    game.saveRun();
  }

  snapshot() {
    return this.saved;
  }

  updateCinematic(realDt) {
    if (!this.intro) {
      super.updateCinematic(realDt);
      return;
    }
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.intro.skip();
    this.intro.update(realDt);
    if (this.intro.finished) this.endIntro();
  }

  endIntro() {
    this.intro = null;
    this.camera.rest();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.game.input.suppressHeld();
  }

  cameraTarget() {
    return { x: this.player.x + this.look.x, y: this.player.y + this.look.y };
  }

  wantedLook() {
    const { foe, player } = this;
    if (!foe?.alive) return { x: 0, y: 0 };
    const { share, reachX, reachY } = BOSS_CAMERA;
    const toward = (axis, reach) => Math.max(-reach, Math.min(reach, (foe[axis] - player[axis]) * share));
    return { x: toward('x', reachX), y: toward('y', reachY) };
  }

  groundSpeed(entity) {
    return 1 - Math.max(0, ...this.enemies.map((enemy) => enemy.slowFor?.(entity) ?? 0));
  }

  updateArea(dt) {
    const wanted = this.wantedLook();
    const share = 1 - Math.exp(-BOSS_CAMERA.ease * dt);
    this.look.x += (wanted.x - this.look.x) * share;
    this.look.y += (wanted.y - this.look.y) * share;
    if (!this.ending) {
      this.time += dt;
      return;
    }
    this.ending.wait -= dt;
    if (this.ending.wait <= 0) this.showResult(this.ending.result);
  }

  updateRealtime(realDt) {
    const { visuals } = this.map;
    const change = realDt / ARENA_STUN.calm;
    visuals.calm = Math.max(0, Math.min(1, visuals.calm + (this.foe?.stun.active ? change : -change)));
    this.banner.update(realDt);
    this.fadeAge += realDt;
    super.updateRealtime(realDt);
  }

  startDying() {
    if (!this.ending) {
      super.startDying();
      return;
    }
    this.player.hp = 1;
  }

  recordFall() {}

  rewardKill() {}

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy === this.foe && !this.ending && !this.dying) this.win();
  }

  keepStun({ damage }) {
    this.game.run.arena.noteStun(this.entry.id, damage);
    this.game.saveRun();
  }

  counterOpacity() {
    const { stun, time } = this.foe;
    const { hold, time: fade } = STUN_COUNTER.fade;
    if (stun.active) return 1;
    if (!this.foe.alive) return stun.hits > 0 && this.ending ? 1 : 0;
    return Math.max(0, Math.min(1, (stun.endedAt + hold + fade - time) / fade));
  }

  win() {
    this.foe.stun.close(this);
    const { game, player, entry, time } = this;
    const stars = entry.stars.map((star) => STAR_RULES[star.kind]?.(star, this) ?? false);
    this.ending = { wait: ARENA_FLOOR.ending, result: { won: true, time, ...game.run.arena.noteWin(entry.id, { time, stars }) } };
    this.projectiles = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    player.guard(game.clock, ARENA_FLOOR.ending * 4);
    if (!player.alive) player.hp = 1;
    game.saveRun();
  }

  onPlayerDefeated() {
    this.dying = null;
    this.showResult({ won: false, time: this.time, newStars: [], bestTime: false });
  }

  showResult(result) {
    this.result = result;
    this.ending = null;
    this.paused = true;
    this.stopStunLoop();
    this.sound(result.won ? 'arenaWon' : 'arenaLost');
    this.game.input.suppressHeld();
    this.resultView.open({ entry: this.entry, result, record: this.game.run.arena.record(this.entry.id) });
  }

  updatePaused() {
    if (!this.result) {
      super.updatePaused();
      return;
    }
    const { input } = this.game;
    this.resultView.update(this.game.step);
    this.game.setPointer(this.resultView.isHovering(input.mouse));
    const action = this.resultView.handleInput(input);
    if (action === 'again') this.again();
    if (action === 'other') this.leave({ list: true });
    if (action === 'leave') this.leave();
  }

  renderPlayer(ctx, clock) {
    if (this.player.alive) super.renderPlayer(ctx, clock);
  }

  render(ctx) {
    this.map.visuals.clock = this.game.clock;
    super.render(ctx);
  }

  renderLabels(ctx) {
    this.boss?.renderLabels(ctx, this.simple, this.camera);
  }

  renderHud(ctx) {
    if (this.boss) this.bossPanel.render(ctx, this.boss);
    const { hits, damage } = this.foe.stun;
    StunCounter.render(ctx, { hits, damage, best: this.game.run.arena.record(this.entry.id).stun, simple: this.simple, opacity: this.counterOpacity() });
  }

  renderHudLayer(ctx, clock) {
    if (this.intro) this.intro.render(ctx);
    else if (!this.result) super.renderHudLayer(ctx, clock);
    CinematicOverlay.renderFill(ctx, MOONGLASS_VIEW.colors.deep, 1 - this.fadeAge / DUNGEON_RULES.fade);
  }

  renderOverlay(ctx) {
    this.banner.render(ctx);
  }

  renderPaused(ctx) {
    if (this.result) this.resultView.render(ctx, this.game.input.mouse, this.simple, this.game.run);
    else super.renderPaused(ctx);
  }
}

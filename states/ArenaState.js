import { DungeonBossIntro } from '../cinematics/DungeonBossIntro.js';
import { ARENA_FLOOR, ARENA_STUN, MOONGLASS_VIEW, STUN_COUNTER } from '../data/arena.js';
import { ARENA_TEXT } from '../data/arenaText.js';
import { CONFIG } from '../data/config.js';
import { BOSS_CAMERA } from '../data/dungeonBosses.js';
import { DUNGEON_RULES } from '../data/dungeons.js';
import { FIGHT_TIMER } from '../data/moonglassScreen.js';
import { OneFinger } from '../cinematics/pash/OneFinger.js';
import { PashRehearsal } from '../cinematics/pash/PashRehearsal.js';
import { BreathSet } from '../cinematics/pash/solid/BreathSet.js';
import { ThroughMirror } from '../cinematics/pash/ThroughMirror.js';
import { StarAnswer } from '../cinematics/yori/StarAnswer.js';
import { StarCut } from '../cinematics/yori/StarCut.js';
import { StarGather } from '../cinematics/yori/StarGather.js';
import { StarLens } from '../cinematics/yori/StarLens.js';
import { StarRehearsal } from '../cinematics/yori/StarRehearsal.js';
import { StarSet } from '../cinematics/yori/solid/StarSet.js';
import { CinematicOverlay } from '../cinematics/CinematicOverlay.js';
import { MoveSign } from '../effects/MoveSign.js';
import { DungeonBoss } from '../entities/dungeon/DungeonBoss.js';
import { ArenaReward } from '../systems/ArenaReward.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { ArenaStars } from '../systems/ArenaStars.js';
import { ClearTime } from '../systems/ClearTime.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { ArenaResult } from '../ui/arena/ArenaResult.js';
import { FightTimer } from '../ui/arena/FightTimer.js';
import { MoonPause } from '../ui/arena/MoonPause.js';
import { StunCounter } from '../ui/arena/StunCounter.js';
import { BossPanel } from '../ui/BossPanel.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { ArenaMap } from '../world/ArenaMap.js';
import { CombatState } from './CombatState.js';

const SCENE_SETS = { pash: BreathSet, yori: StarSet };
const REHEARSALS = { pash: PashRehearsal, yori: StarRehearsal };
const STAR_SCENES = { gather: StarGather, answer: StarAnswer, cut: StarCut };

export class ArenaState extends CombatState {
  constructor(game) {
    super(game, new ArenaMap());
    this.allowsCharacterScreen = false;
    this.allowsJournal = false;
    this.pauseMenu = new MoonPause(game, this);
    this.bossPanel = new BossPanel();
    this.banner = new NoticeBanner(CONFIG.worldMap.notice);
    this.resultView = new ArenaResult();
    this.moveSign = new MoveSign();
    this.look = { x: 0, y: 0 };
    this.entry = null;
    this.visit = null;
    this.foe = null;
    this.breath = null;
    this.lens = null;
    this.stars = null;
    this.missed = new Set();
    this.saved = null;
    this.intro = null;
    this.result = null;
    this.ending = null;
    this.farewell = null;
    this.time = 0;
    this.stunned = { damage: 0, best: false };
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
    return this.entry?.place ?? 'moonglass';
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

  get framed() {
    return super.framed || this.lens !== null;
  }

  mourned() {
    return this.intro ? this.boss : null;
  }

  enter({ player, entry, snapshot, visit }) {
    Object.assign(this, { player, entry, visit, saved: snapshot });
    this.map.dress(entry);
    this.titleCard.clear();
    this.banner.clear();
    this.notice.clear();
    this.fight({ intro: true });
    this.breath = SCENE_SETS[entry.id] ? new SCENE_SETS[entry.id]() : null;
    this.fadeAge = 0;
    const { arena } = this.game.run;
    if (!arena.visited) this.banner.queue([TutorialText.pick(ARENA_TEXT.firstVisit, this.simple)]);
    arena.visited = true;
  }

  loadSteps() {
    return [() => this.render(this.game.ctx), ...this.sceneSteps(), ...(REHEARSALS[this.entry.id]?.steps(this) ?? []), () => this.map.visuals.warm()];
  }

  sceneSteps() {
    return [...super.sceneSteps(), ...(this.breath?.steps(this) ?? [])];
  }

  exit() {
    super.exit();
    this.breath?.free();
    this.breath = null;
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
    this.lens = null;
    this.camera.rest();
    this.moveSign.reset();
    map.visuals.settle();
    this.enemies = [];
    this.drops.clear();
    this.visit.prepare(clock);
    Object.assign(player, { x: map.center.x, y: map.center.y + spawn.player });
    this.resetCombat();
    player.guard(clock, guard);
    this.foe = ArenaRoster.create(entry, { x: map.center.x, y: map.center.y + spawn.boss }, run);
    this.foe.dormantUntil = clock + delay;
    this.foe.faceToward(player);
    player.unseen?.settle(this.foe);
    player.dread?.settle(this.foe);
    this.enemies.push(this.foe);
    Object.assign(this, { time: 0, result: null, ending: null, farewell: null, stars: new ArenaStars(entry, player), missed: new Set(), stunned: { damage: 0, best: false } });
    this.banner.clear();
    this.look = this.wantedLook();
    this.camera.follow(this.cameraTarget(), map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.intro = intro ? new DungeonBossIntro(this, this.foe) : null;
  }

  startBreath(boss) {
    const [kind, Scene] = boss.phase > 1 ? ['throughMirror', ThroughMirror] : ['oneFinger', OneFinger];
    this.holdFight();
    this.ultimateScene = new Scene(this, boss, { kind, short: boss.scenesSeen.has(kind) });
    boss.scenesSeen.add(kind);
  }

  playStar(kind, boss) {
    this.lens = null;
    this.holdFight();
    this.ultimateScene = new STAR_SCENES[kind](this, boss);
  }

  openLens(from) {
    this.lens = new StarLens(from);
  }

  followLens(realDt) {
    if (!this.lens || this.cinematic) return;
    this.lens.update(realDt, this, this.cameraTarget());
    if (this.lens.done) this.lens = null;
  }

  retry() {
    const switched = this.scenesSwitched;
    this.paused = false;
    this.fight({ intro: true });
    if (switched) this.prepareScenes();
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
    this.foe.endIntroduction?.();
    this.camera.rest();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.game.input.suppressHeld();
  }

  cameraTarget() {
    const { viewPoint } = this.player;
    return { x: viewPoint.x + this.look.x, y: viewPoint.y + this.look.y };
  }

  get looksAhead() {
    return true;
  }

  wantedLook() {
    const { foe, player: { viewPoint } } = this;
    if (!foe?.alive) return { x: 0, y: 0 };
    const { share, reachX, reachY } = BOSS_CAMERA;
    const toward = (axis, reach) => Math.max(-reach, Math.min(reach, (foe[axis] - viewPoint[axis]) * share));
    return { x: toward('x', reachX), y: toward('y', reachY) };
  }

  groundSpeed(entity) {
    return 1 - Math.max(0, ...this.enemies.map((enemy) => enemy.slowFor?.(entity) ?? 0));
  }

  updateArea(dt) {
    this.moveSign.update(this.foe);
    this.map.visuals.rouse(this.foe, this);
    const wanted = this.wantedLook();
    const share = 1 - Math.exp(-BOSS_CAMERA.ease * dt);
    this.look.x += (wanted.x - this.look.x) * share;
    this.look.y += (wanted.y - this.look.y) * share;
    if (!this.ending) {
      this.time += dt;
      if (FightTimer.wanes(this.entry, this.time - dt, this.time)) this.sound(FIGHT_TIMER.sound);
      this.checkStars();
      return;
    }
    this.farewell?.update(dt);
    this.ending.wait -= dt;
    if (this.ending.wait <= 0) this.showResult(this.ending.result);
  }

  checkStars() {
    const { stars, foe, entry, missed } = this;
    stars.update({ time: this.time, stun: foe.stun });
    const { stars: owned } = this.game.run.arena.record(entry.id);
    stars.status().forEach((state, index) => {
      if (state !== 'failed' || missed.has(index)) return;
      missed.add(index);
      if (owned[index]) return;
      const { text, need } = entry.stars[index];
      const star = TutorialText.pick(text, this.simple, { need });
      this.banner.show(TutorialText.pick(ARENA_TEXT.starMissed, this.simple, { star }));
      this.sound('starMissed');
    });
  }

  noteBossHit(moveId) {
    this.stars.noteHit(moveId);
  }

  noteBreath() {
    this.stars.noteBreath();
  }

  noteAnswer(answered) {
    this.stars.noteAnswer(answered);
  }

  updateRealtime(realDt) {
    const { visuals } = this.map;
    const change = realDt / ARENA_STUN.calm;
    visuals.calm = Math.max(0, Math.min(1, visuals.calm + (this.foe?.stun.active ? change : -change)));
    this.banner.update(realDt);
    this.fadeAge += realDt;
    this.followLens(realDt);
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
    const best = this.game.run.arena.noteStun(this.entry.id, damage);
    this.stunned = { damage: Math.max(this.stunned.damage, damage), best: this.stunned.best || best };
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
    const { arena } = game.run;
    this.stars.update({ time, stun: this.foe.stun });
    const { time: before } = arena.record(entry.id);
    const by = { classId: player.classDef.id, level: player.level, date: ClearTime.date(game.now()) };
    const news = arena.noteWin(entry.id, { time, stars: this.stars.result(true), by });
    const { stars, rewarded } = arena.record(entry.id);
    const allStars = stars.every(Boolean) && !rewarded;
    const reward = allStars ? this.onThreeStars(entry) : null;
    this.farewell = this.foe.farewell?.(this) ?? null;
    this.ending = { wait: Math.max(ARENA_FLOOR.ending, this.farewell?.length ?? 0), result: { won: true, time, before, stun: this.stunned, allStars, reward, ...news } };
    this.projectiles = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    player.guard(game.clock, ARENA_FLOOR.ending * 4);
    if (!player.alive) player.hp = 1;
    game.saveRun();
  }

  onThreeStars(entry) {
    return ArenaReward.claim(entry, this.game.run);
  }

  onPlayerDefeated() {
    this.dying = null;
    const { time, stunned: stun, entry } = this;
    this.showResult({ won: false, time, before: this.game.run.arena.record(entry.id).time, stun, newStars: [], bestTime: false });
  }

  showResult(result) {
    this.result = result;
    this.ending = null;
    this.paused = true;
    this.banner.clear();
    this.stopStunLoop();
    this.sound(result.won ? 'arenaWon' : 'arenaLost');
    this.game.input.suppressHeld();
    this.resultView.open({ entry: this.entry, result, record: this.game.run.arena.record(this.entry.id) });
  }

  updatePaused() {
    const { info } = this.pauseMenu;
    if (info.active && !this.result) {
      info.handleInput(this.game.input);
      this.game.setPointer(this.pauseMenu.isHovering(this.game.input.mouse));
      return;
    }
    if (!this.result) {
      super.updatePaused();
      return;
    }
    const { input } = this.game;
    this.resultView.update(this.game.step).forEach((name) => this.sound(name));
    this.game.setPointer(this.resultView.isHovering(input.mouse));
    const action = this.resultView.handleInput(input);
    if (action === 'again') this.retry();
    if (action === 'other') this.leave({ list: true });
    if (action === 'leave') this.leave();
  }

  renderArea(ctx, clock) {
    super.renderArea(ctx, clock);
    if (this.farewell?.alive) this.farewell.render(ctx);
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
    if (!this.cinematic && !this.lens) this.moveSign.render(ctx, this.foe, this.camera.visibleBounds(), this.simple);
  }

  renderHud(ctx) {
    if (this.boss) this.bossPanel.render(ctx, this.boss);
    const { hits, damage } = this.foe.stun;
    const record = this.game.run.arena.record(this.entry.id);
    FightTimer.render(ctx, { entry: this.entry, time: this.time, best: this.ending?.result.before ?? record.time, simple: this.simple, clock: this.game.clock });
    StunCounter.render(ctx, { hits, damage, best: record.stun, simple: this.simple, opacity: this.counterOpacity() });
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

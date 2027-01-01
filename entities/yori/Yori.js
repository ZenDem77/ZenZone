import { YoriBrain } from '../../ai/YoriBrain.js';
import { BOSS_PHASE } from '../../data/dungeonBosses.js';
import { YORI, YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_GHOST, YORI_INTRO, YORI_MOTION, YORI_POSES, YORI_ROADS_LOOK } from '../../data/yori/look.js';
import { YORI_VOICES } from '../../data/yori/sounds.js';
import { LastCatch } from '../../cinematics/yori/LastCatch.js';
import { Easing } from '../../cinematics/Easing.js';
import { BladeCut } from '../../effects/yori/BladeCut.js';
import { BladesHome } from '../../effects/yori/BladesHome.js';
import { BladeStroke } from '../../effects/yori/BladeStroke.js';
import { CloakGhost } from '../../effects/yori/CloakGhost.js';
import { FloorChips } from '../../effects/yori/FloorChips.js';
import { ThreadWhip } from '../../effects/yori/ThreadWhip.js';
import { WheelScar } from '../../effects/yori/WheelScar.js';
import { ThreadArt } from '../../render/bosses/ThreadArt.js';
import { CONFIG } from '../../data/config.js';
import { BladeShards } from '../../effects/yori/BladeShards.js';
import { MaskFall } from '../../effects/yori/MaskFall.js';
import { StarFold } from '../../effects/yori/StarFold.js';
import { MaskArt } from '../../render/bosses/MaskArt.js';
import { YoriArt } from '../../render/bosses/YoriArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DungeonBoss } from '../dungeon/DungeonBoss.js';
import { BladePath } from './BladePath.js';
import { FallingBlade } from './FallingBlade.js';
import { HomeBlade } from './HomeBlade.js';
import { Needle } from './Needle.js';
import { YoriFigure } from './YoriFigure.js';
import { YoriPoses } from './YoriPoses.js';

const ALL = 4;

export class Yori extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.blades = [];
    this.brokenSeen = 0;
    this.star = null;
    this.starsDone = 0;
    this.cracked = false;
    this.homing = null;
    this.fellApart = true;
    this.caughtAt = -Infinity;
    this.brokenAt = -Infinity;
    this.yankedAt = -Infinity;
    this.jerked = false;
    this.night = 0;
    this.ghostFrom = null;
    this.breathAt = YORI_MOTION.breath.first;
    this.brokeAway = false;
    this.maskSeen = 'whole';
    this.arrival = null;
    this.figure = new YoriFigure(this);
  }

  get kit() {
    return YORI;
  }

  get voices() {
    return YORI_VOICES;
  }

  get ownMultipliers() {
    return this.kit.multipliers;
  }

  get stunShare() {
    return this.kit.stunShare;
  }

  get leastHp() {
    return this.maxHp * (this.kit.star.at[this.starsDone] ?? 0);
  }

  floorFor(attackType) {
    const { at, keeps } = this.kit.star;
    const pushed = (attackType === 'ultimate' || this.held) && this.script?.name !== 'star' && this.starsDone < at.length;
    return pushed ? this.maxHp * (at[this.starsDone + 1] ?? keeps) : this.leastHp;
  }

  get due() {
    return this.starsDone < this.kit.star.at.length && this.hp <= this.leastHp + 1;
  }

  get immune() {
    return this.due;
  }

  get falling() {
    return this.hazards.filter(({ blade, landed }) => blade && !landed).length;
  }

  get onBack() {
    return this.star ? 0 : Math.max(0, (this.gauge.left ?? ALL) - this.blades.length - this.falling - (this.homing?.away ?? 0));
  }

  get maskLook() {
    if (!this.starsDone && !this.cracked) return 'whole';
    return this.star || this.starsDone < this.kit.star.at.length ? 'cracked' : 'half';
  }

  get inHand() {
    if (this.arrival) return this.arrival.share >= 1 ? [0] : [];
    return YoriPoses.held(this).slice(0, this.onBack);
  }

  get wheeling() {
    return this.state === 'windup' ? this.moveId === 'wheel' : this.figure.blow?.id === 'wheel';
  }

  get stowed() {
    if (this.arrival) return this.arrival.spare;
    return this.wheeling || this.collapsed ? 0 : this.onBack - this.inHand.length;
  }

  get shotType() {
    return Needle;
  }

  get rooted() {
    return this.blades.length > 0 || this.falling > 0;
  }

  get hand() {
    return { x: this.x + Math.cos(this.angle) * this.radius * 1.25, y: this.y + Math.sin(this.angle) * this.radius * 1.25 };
  }

  get announced() {
    if (this.state !== 'busy' || !this.script) return super.announced;
    const { name, type, lands = type } = this.moves[this.script.name];
    return { name, type: lands, at: this.script.at, fires: this.script.at + 1 };
  }

  createBrain() {
    return new YoriBrain(this, this.kit.brain);
  }

  setRank(rank) {
    super.setRank(rank);
    this.rules = { ...this.rules, ...this.kit.rules };
  }

  update(dt, clock, world) {
    const before = this.time;
    if (this.due && this.state === 'staggered') this.wake(world);
    this.countBlades(world);
    if (this.rooted && !this.brain.combo) this.brain.restUntil = Math.max(this.brain.restUntil, this.time + this.kit.blade.rest);
    super.update(dt, clock, world);
    if (!this.alive) return;
    this.showBroken(world);
    this.updateLook(this.time - before, world);
  }

  endure(dt, clock, world) {
    const before = this.time;
    super.endure(dt, clock, world);
    if (this.alive) this.updateLook(this.time - before, world);
  }

  updateLook(dt, world) {
    const look = this.maskLook;
    if (look !== this.maskSeen && look === 'cracked') this.voice('yoriMaskCrack', world);
    if (look !== this.maskSeen && look === 'half') {
      this.voice('yoriMaskFall', world);
      world.effects.add(new MaskFall(this));
    }
    this.maskSeen = look;
    const wanted = this.script?.name === 'roads' ? 1 : 0;
    const step = YORI_ROADS_LOOK.rate * dt;
    this.night += Math.max(-step, Math.min(step, wanted - this.night));
    this.leaveGhosts(world);
    if (this.time >= this.breathAt) {
      this.breathAt = this.time + YORI_MOTION.breath.every;
      const bare = look === 'half';
      if (this.state === 'chasing') this.voice(bare ? 'yoriBreathBare' : 'yoriBreath', world);
    }
    this.figure.update(dt);
  }

  leaveGhosts(world) {
    if (this.figure.blow?.id !== 'reach') {
      this.ghostFrom = null;
      return;
    }
    const { x, y } = this;
    if (this.ghostFrom && Math.hypot(x - this.ghostFrom.x, y - this.ghostFrom.y) < YORI_GHOST.every) return;
    this.ghostFrom = { x, y };
    world.effects.add(new CloakGhost(this));
  }

  introduce({ time }, dt) {
    const { land, from, stow, spare } = YORI_INTRO;
    this.time += dt;
    this.arrival = time < stow ? { share: Easing.clamp01(time / land), from, turns: 2.5, spare } : null;
    this.figure.staged = time < land ? { ...YoriPoses.facing(YORI_POSES.waiting, this.angle), stiff: YORI_MOTION.springs.sign } : time < land + YORI_MOTION.caught * 1.5 ? { ...YoriPoses.facing(YORI_POSES.caught, this.angle), stiff: YORI_MOTION.springs.catch } : null;
    this.figure.update(dt);
  }

  endIntroduction() {
    this.arrival = null;
    this.figure.staged = null;
  }

  farewell(world) {
    return new LastCatch(this, world);
  }

  letGo() {
    this.blades = [];
    this.hazards = [];
    Object.assign(this, { star: null, homing: null });
  }

  strike(clock, world) {
    const { state, moveId, move } = this;
    super.strike(clock, world);
    if (state === 'windup' && (!move.blades || moveId === 'anchor')) {
      this.figure.strike(moveId);
      this.showStrike(moveId, world);
    }
  }

  showStrike(moveId, { effects }) {
    if (moveId === 'wheel') effects.add(new WheelScar(this));
    if (moveId === 'reach') effects.add(new BladeStroke(this, 'reach', CONFIG.theme.telegraph.gold));
    if (moveId === 'cut') effects.add(new BladeStroke(this, 'cut', this.kit.colors.shot));
  }

  countBlades({ projectiles }) {
    this.blades = projectiles.filter((shot) => shot instanceof HomeBlade && shot.owner === this && shot.alive);
  }

  showBroken(world) {
    this.countBlades(world);
    const { broken, left } = this.gauge;
    const spare = this.hazards.filter(({ blade, landed }) => blade && !landed).slice(left);
    if (spare.length) this.hazards = this.hazards.filter((hazard) => !spare.includes(hazard));
    spare.forEach((blade) => this.shatter(blade, world));
    this.blades.slice(Math.max(0, left - this.falling)).forEach((blade) => {
      blade.alive = false;
      this.shatter(blade, world);
    });
    if (broken > this.brokenSeen) {
      world.sound('yoriBreak', { at: this, pitch: 1 + (broken - 1) * 0.12 });
      if (!this.brokeAway) this.shatter(this, world);
      this.jerked = this.brokeAway;
      this.brokenAt = this.time;
    }
    this.brokenSeen = broken;
    this.brokeAway = false;
  }

  shatter({ x, y, opened = 0 }, world) {
    this.flash({ x, y, big: opened > 0 }, world);
    world.effects.add(new BladeShards({ x, y, big: opened > 0 }));
  }

  flash({ x, y, big = false }, world) {
    const { ring, sparks } = big ? YORI_VIEW.brokenStar : YORI_VIEW.broken;
    world.effects.ring(x, y, this.kit.colors.glow, ring);
    world.effects.sparks(x, y, this.kit.colors.glow, sparks);
  }

  breakBlade(blade, world) {
    this.gauge.add('blade', this.time);
    this.brokeAway = true;
    this.shatter(blade, world);
    const { x, y, angle = this.angle, turn = 0, opened = 0, radius } = blade;
    const last = this.gauge.full;
    world.effects.add(new BladeCut({ x, y, angle, turn, color: CONFIG.theme.telegraph.gold, strong: last, star: opened > 0 ? radius : 0 }));
    world.effects.add(new ThreadWhip(blade, () => this.figure.spot(0)));
    world.sound('yoriSplit', { at: blade });
    if (last) world.camera.shake(YORI_VIEW.last);
  }

  yankBlade({ x, y }, world) {
    this.yankedAt = this.time;
    world.effects.add(new FloorChips({ x, y }, 'rip'));
    world.effects.sparks(x, y, CONFIG.theme.telegraph.gold, YORI_VIEW.ripped);
    world.sound('yoriRip', { at: { x, y } });
  }

  catchBlade(blade, world) {
    blade.alive = false;
    this.caughtAt = this.time;
    world.sound('yoriCatch', { at: this });
    const { x, y } = this.figure.spot(0);
    world.effects.ring(x, y, this.kit.colors.glow, YORI_VIEW.caught);
    world.effects.add(new StarFold(blade, () => this.figure.spot(0)));
    world.camera.shake(YORI_VIEW.tug);
  }

  onDefended(clock, world) {
    if (this.moveId === 'reach') this.breakBlade(this.hand, world);
  }

  pin(holder, clock, world) {
    super.pin(holder, clock, world);
    this.dropBlades(world);
  }

  collapse(world, seconds) {
    if (this.due || this.star) return;
    this.dropBlades(world);
    super.collapse(world, seconds);
    this.voice('yoriGasp', world);
    this.brokenSeen = 0;
  }

  wake(world) {
    Object.assign(this, { state: 'chasing', collapseEndsAt: this.time, staggerEndsAt: this.time, vulnerable: { bonus: 0, until: -Infinity } });
    this.stun?.end(world);
  }

  dropBlades(world) {
    world.projectiles = world.projectiles.filter(({ owner }) => owner !== this);
    this.blades = [];
    Object.assign(this, { star: null, homing: null });
  }

  applyKnockback(direction, settings) {
    if (this.script?.name !== 'star') super.applyKnockback(direction, settings);
  }

  applyParryStagger(duration) {
    if (!this.rooted) super.applyParryStagger(duration);
  }

  startAction(world) {
    if (!this.due) return false;
    if (!this.isQuiet(world)) {
      this.brain.combo = null;
      this.brain.restUntil = Math.max(this.brain.restUntil, this.time + 0.1);
      return false;
    }
    this.startStar(world);
    return true;
  }

  startStar(world) {
    this.phase = 2;
    this.brain.combo = null;
    this.gauge.reset();
    this.brokenSeen = 0;
    this.star = null;
    this.startScript('star', world);
    world.playStar('gather', this);
  }

  onScriptStart(name, world) {
    if (name === 'roads') this.throwRoads(world);
  }

  runScript(dt, clock, world) {
    if (this.script.name === 'roads') this.runRoads();
    else this.runStar(world);
  }

  runRoads() {
    if (this.scriptTime > this.kit.roads.poise && !this.rooted) this.finishScript();
  }

  runStar(world) {
    const { star } = this;
    if (star?.stage === 'locked') world.playStar('answer', this);
    else if (star?.stage === 'cut') world.playStar('cut', this);
    else if (star && !world.projectiles.includes(star)) {
      this.scatter(world);
      this.endStar();
    } else if (!star) this.endStar();
  }

  throwStar(clock, world, turn) {
    const { player } = world;
    Object.assign(player, { defend: null, staggeredUntil: Math.min(player.staggeredUntil, clock) });
    this.starsDone++;
    this.star.turn = turn;
    this.star.launch(player);
    world.projectiles.push(this.star);
    world.map.visuals.carve(this, this.star.angle);
    this.figure.strike('star');
    world.camera.shake(BOSS_PHASE.shake);
    world.sound('yoriStarComes', { at: this });
  }

  scatter(world) {
    const { star: { x, y, angle, turn }, kit: { star: { radius } } } = this;
    const edge = { x: x + Math.cos(angle) * radius * 0.5, y: y + Math.sin(angle) * radius * 0.5 };
    this.star.judge(false, world);
    this.star = null;
    this.homing = new BladesHome({ ...world.map.hold(edge, world.map.floor), turn }, () => this.figure.spot(0), (count) => {
      this.caughtAt = this.time;
      world.sound('yoriCatch', { at: this, pitch: 1 + count * 0.06 });
    });
    world.effects.add(this.homing);
    world.sound('yoriStarApart', { at: edge });
  }

  endStar() {
    const { rest, signature } = this.kit.star;
    this.star = null;
    this.finishScript();
    this.brain.restUntil = Math.max(this.brain.restUntil, this.time + rest);
    this.brain.signatureAt = this.time + signature;
  }

  struckByStar(clock, world) {
    this.star = null;
    world.projectiles = world.projectiles.filter(({ owner }) => owner !== this);
    world.sound('yoriStarBreak', { at: this });
    world.camera.shake(YORI_VIEW.struck);
    this.brain.signatureAt = this.time + this.kit.star.stun + this.kit.star.signature;
    CombatSystem.resolveHit(world.player, this, { attackType: 'parry', clock, world });
    if (this.alive) this.collapse(world, this.kit.star.stun);
  }

  releaseSurge(clock, world) {
    const { reach, ...push } = this.kit.mending.push;
    const { player } = world;
    this.surge = null;
    this.gauge.mend();
    this.brokenSeen = this.gauge.broken;
    this.voice('yoriMended', world);
    this.flash(this.figure.spot(0), world);
    if (!player.alive || player.captor || player.forcedMove || Math.hypot(player.x - this.x, player.y - this.y) > reach) return;
    player.startForcedMove(clock, CombatSystem.directionBetween(this, player), push);
  }

  throwBlade(world, path, options = {}) {
    const { wait, tight } = this.move;
    const blade = new HomeBlade({ owner: this, map: world.map, moveId: this.moveId, path, wait, tight, curved: this.phase > 1, ...options });
    blade.goal = this.quarry(world);
    world.projectiles.push(blade);
    this.blades.push(blade);
    return blade;
  }

  edgeAt(angle, map) {
    const distance = map.edgeDistance(this, angle, this.kit.blade.inset);
    return { x: this.x + Math.cos(angle) * distance, y: this.y + Math.sin(angle) * distance };
  }

  towardQuarry(world) {
    const { x, y } = this.quarry(world);
    return Math.atan2(y - this.y, x - this.x);
  }

  throwLine(world, angle, options) {
    return this.throwBlade(world, BladePath.line({ x: this.x, y: this.y }, this.edgeAt(angle, world.map), world.map), options);
  }

  throwStraight(world) {
    this.throwLine(world, this.towardQuarry(world));
  }

  throwWide(world) {
    const { x, y } = this.quarry(world);
    const side = Math.random() < 0.5 ? 1 : -1;
    const end = this.edgeAt(this.towardQuarry(world) + side * this.move.aside, world.map);
    this.throwBlade(world, BladePath.through({ x: this.x, y: this.y }, { x, y }, end, world.map));
  }

  throwCrossing(world) {
    const { aside, arrivals } = this.move;
    const toward = this.towardQuarry(world);
    [-1, 1].forEach((side, index) => this.throwLine(world, toward + side * aside, { arriveIn: arrivals[index] }));
  }

  throwRoads(world) {
    const { poise, first, every } = this.kit.roads;
    const count = this.onBack;
    const toward = this.towardQuarry(world);
    this.voice(this.voices.moves.roads[0], world);
    Array.from({ length: count }, (_, index) => this.throwLine(world, toward + (index * Math.PI * 2) / count, { poise, arriveIn: first + every * index }));
  }

  throwAnchor(world) {
    const { delay, radius, wait, tight } = this.move;
    const { x, y } = this.quarry(world);
    const { moveId } = this;
    const hazard = new FallingBlade(this, {
      x, y, delay, radius,
      type: 'red',
      sound: 'yoriAnchor',
      onLand: (land) => {
        land.camera.shake(YORI_VIEW.slam);
        land.effects.add(new FloorChips({ x, y }, 'anchor'));
        const blade = new HomeBlade({ owner: this, map: land.map, moveId, spot: { x, y }, wait, tight, curved: this.phase > 1 });
        blade.goal = this.quarry(land);
        land.projectiles.push(blade);
        this.blades.push(blade);
      },
    });
    this.hazards.push(hazard);
  }

  landings(moveId, strikeIn, world) {
    const move = this.moves[moveId];
    const { player, map } = world;
    const { out, home, poise, starRadius } = this.kit.blade;
    const distance = Math.max(0, Math.hypot(player.x - this.x, player.y - this.y) - this.radius);
    if (!move.blades) return move.type === 'normal' ? [] : [{ answer: move.type === 'red' ? 'dash' : 'defend', at: strikeIn }];
    if (move.delay) return [{ answer: 'dash', at: strikeIn + move.delay }, { answer: 'defend', at: strikeIn + move.delay + move.wait + move.tight }];
    if (move.arrivals) return move.arrivals.map((at) => ({ answer: 'defend', at: strikeIn + at }));
    const whole = map.edgeDistance(this, this.towardQuarry(world), this.kit.blade.inset);
    return [
      { answer: 'dash', at: strikeIn + poise + distance / out },
      { answer: 'defend', at: strikeIn + poise + whole / out + move.wait + move.tight + Math.max(0, whole - distance - starRadius - world.player.radius) / home },
    ];
  }

  dangers(world) {
    const { player } = world;
    const flying = this.blades.filter(({ canHit, leaving }) => canHit && leaving).map((blade) => ({ answer: 'dash', at: blade.timeToReach(player) }));
    const coming = this.blades.filter(({ alive, coming: back, canHit }) => alive && (!back || canHit)).map((blade) => ({ answer: 'defend', at: blade.homeIn(player) }));
    const ground = this.hazards.filter(({ blade, landed }) => blade && !landed).flatMap(({ age }) => this.landings('anchor', -age, world));
    const winding = this.state === 'windup' && this.attackType !== 'blue' ? this.landings(this.moveId, this.hitAt - this.time, world) : [];
    const star = this.star ? [{ answer: 'defend', at: this.star.timeToReach(player) }] : [];
    return [...flying, ...coming, ...ground, ...winding, ...star].filter(({ at }) => Number.isFinite(at));
  }

  bodyColor(clock) {
    return clock < this.hitFlashUntil ? super.bodyColor(clock) : this.tier.color;
  }

  holdSpot(blade) {
    const poised = this.blades.filter(({ stage, moveId }) => moveId === blade.moveId && (stage === 'poised' || stage === 'out'));
    return poised.length > 2 ? YoriArt.aroundSpot(this, blade.path.at(0).angle) : this.figure.spot(Math.max(0, poised.indexOf(blade)));
  }

  paintWhole(ctx, pose, body, clock) {
    ctx.save();
    this.figure.apply(ctx, body, this.radius);
    super.paintWhole(ctx, pose, body, clock);
    ctx.restore();
  }

  renderFace(ctx, clock, body) {
    ctx.save();
    this.figure.apply(ctx, body, this.radius);
    MaskArt.render(ctx, this, body);
    ctx.restore();
  }

  render(ctx, clock) {
    super.render(ctx, clock);
    YoriArt.arriving(ctx, this);
  }

  renderScript(ctx) {
    ThreadArt.night(ctx, this, this.night);
    if (this.surge) ThreadArt.roots(ctx, this);
    if (this.script?.name === 'roads') ThreadArt.web(ctx, this.blades);
    const sooner = (one, other) => one.left - other.left;
    const [first] = this.blades.filter(({ coming }) => coming).sort(sooner);
    const [next] = this.blades.filter(({ stage, arriveIn }) => stage === 'stuck' && arriveIn !== null).sort((one, other) => one.arriveIn - other.arriveIn);
    this.blades.forEach((blade) => blade.renderGround(ctx, this.figure.spot(0), { first: blade === first, next: blade === next }));
  }

  renderLabels(ctx, simple, camera) {
    super.renderLabels(ctx, simple);
    this.star?.renderRing(ctx, camera.zoom);
    const view = camera.visibleBounds();
    this.blades.filter(({ coming }) => coming).forEach((blade) => YoriArt.arrow(ctx, blade, view));
  }
}

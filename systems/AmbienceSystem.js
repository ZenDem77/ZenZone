import { MOONGLASS_VIEW } from '../data/arena.js';
import { CONFIG } from '../data/config.js';
import { AMBIENCE } from '../data/sounds.js';

export class AmbienceSystem {
  constructor(audio) {
    this.audio = audio;
    this.timers = new Map();
  }

  get settings() {
    return CONFIG.audio.ambience;
  }

  update(realDt, state, clock) {
    const area = AMBIENCE[state.soundscape];
    const player = area ? state.player : null;
    this.audio.space.listen(player);
    this.audio.stepBack(Boolean(player?.alive && player.farAway && !state.paused && !state.dying));
    if (!this.audio.canPlay || !player) {
      this.audio.syncBeds(this.audio.canPlay ? state.beds ?? {} : {});
      return;
    }
    const active = !state.paused && !state.cinematic && !state.dying && player.alive;
    const wanted = { [area.bed]: { level: (state.paused || state.hushed ? this.settings.pausedLevel : 1) * (active ? 1 - player.hush(clock) : 1) } };
    if (active) {
      this.addEmitters(wanted, state, player);
      const wading = state.water.wading(player);
      if (wading > 0) wanted.wading = { level: wading };
      this.addLair(wanted, state, player);
      const held = player.heldSound(clock);
      if (held) wanted[held.name] = { level: held.level };
      this.playDetails(realDt, area, state, player);
      this.playHeartbeat(realDt, player);
    }
    this.audio.syncBeds(wanted);
  }

  static closeness(distance, range) {
    return Math.max(0, 1 - Math.max(0, distance) / range) ** 2;
  }

  static distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  nearest(sources, player, reach = () => 0) {
    return sources
      .map((source) => ({ source, distance: AmbienceSystem.distance(source, player) - reach(source) }))
      .reduce((best, entry) => (!best || entry.distance < best.distance ? entry : best), null);
  }

  addEmitter(wanted, name, nearest, range, floor = 0) {
    if (!nearest) return 0;
    const level = Math.max(floor, AmbienceSystem.closeness(nearest.distance, range));
    if (level > 0) wanted[name] = { level, at: nearest.source };
    return level;
  }

  addLair(wanted, { lair }, player) {
    if (!lair) return;
    ['pondLap', 'riverFlow', 'wading'].filter((name) => wanted[name]).forEach((name) => { wanted[name].level *= 1 - lair.hush; });
    lair.beds(player).forEach(({ name, level, at }) => { wanted[name] = { level, at }; });
  }

  addEmitters(wanted, state, player) {
    const { pond, river, fall, campfire, portal, legend, boss, dungeonBoss } = this.settings;
    const tier = (id) => state.enemies.filter((enemy) => enemy.alive && enemy.tierId === id);
    state.weatherBeds(player).forEach(({ name, level }) => { wanted[name] = { level }; });
    this.addEmitter(wanted, 'pondLap', this.nearest(state.water.ponds.filter((source) => !source.flows), player, (source) => source.extent), pond.range);
    const { rivers = [], falls = [], fires = [] } = state.natureNear(player);
    this.addEmitter(wanted, 'riverFlow', this.nearest(rivers, player, (source) => source.half), river.range);
    this.addEmitter(wanted, 'waterfall', this.nearest(falls, player), fall.range);
    this.addEmitter(wanted, 'campfire', this.nearest(fires, player), campfire.range);
    this.addEmitter(wanted, 'portalHum', this.nearest([state.portal].filter(Boolean), player, (source) => source.radius), portal.range);
    this.addEmitter(wanted, 'legendMenace', this.nearest(tier('legend'), player, (source) => source.radius), legend.range);
    state.enemies.filter((enemy) => enemy.alive && enemy.soundBeds).forEach((source) => {
      source.soundBeds.forEach((name) => this.addEmitter(wanted, name, this.nearest([source], player), dungeonBoss.range, dungeonBoss.floor));
    });
    if (state.moonglass) this.addEmitter(wanted, 'moonglassHum', this.nearest([state.moonglass.place], player), MOONGLASS_VIEW.hum);
    this.addEmitter(wanted, 'zenPresence', this.nearest(tier('boss'), player), boss.range, boss.floor);
  }

  due(name, every, realDt) {
    const between = () => every[0] + Math.random() * (every[1] - every[0]);
    const left = (this.timers.get(name) ?? between()) - realDt;
    this.timers.set(name, left > 0 ? left : between());
    return left <= 0;
  }

  isCalm(state) {
    return !state.enemies.some((enemy) => enemy.alive && this.settings.restlessStates.includes(enemy.state));
  }

  playDetails(realDt, area, state, player) {
    if (state.lair?.omens.silent) return;
    for (const { sound, every, distance, calmOnly } of area.details) {
      if (!this.due(sound, every, realDt) || (calmOnly && !this.isCalm(state))) continue;
      const angle = Math.random() * Math.PI * 2;
      const away = distance[0] + Math.random() * (distance[1] - distance[0]);
      this.audio.play(sound, { at: { x: player.x + Math.cos(angle) * away, y: player.y + Math.sin(angle) * away } });
    }
    const { range, whisper } = this.settings.portal;
    if (!state.portal || AmbienceSystem.closeness(AmbienceSystem.distance(state.portal, player), range) < whisper.from) return;
    if (this.due('portalWhisper', whisper.every, realDt)) this.audio.play('portalWhisper', { at: state.portal });
  }

  playHeartbeat(realDt, player) {
    const { below } = CONFIG.hud.healthBar.low;
    const share = player.hp / player.maxHp;
    if (share >= below) {
      this.timers.delete('heartbeat');
      return;
    }
    const { slow, fast } = this.settings.heartbeat;
    const wait = fast + (slow - fast) * (share / below);
    const left = (this.timers.get('heartbeat') ?? 0) - realDt;
    this.timers.set('heartbeat', left > 0 ? left : wait);
    if (left <= 0) this.audio.play('heartbeat');
  }
}

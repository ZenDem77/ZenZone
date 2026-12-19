import { CONFIG } from '../../data/config.js';
import { RemoteTimeline } from '../../net/RemoteTimeline.js';
import { InputCodec } from '../../net/InputCodec.js';
import { Prediction } from '../../net/Prediction.js';

export class SoloSession {
  constructor(room, slot) {
    this.room = room;
    this.slot = slot;
    room.reconnection.minUptime = 0;
    this.started = false;
    this.dropped = false;
    this.rejoining = false;
    this.resetTimeline();
    this.seq = 0;
    this.area = null;
    this.worldId = null;
    this.endKey = null;
    this.updateNotice = false;
    this.closed = false;
    this.handlers = { area: () => {}, events: () => {}, closed: () => {}, levelUp: () => {} };
    room.onMessage('snapshot', (snapshot) => {
      this.timeline.receive(snapshot, SoloSession.now());
      this.prediction.reconcile(snapshot);
    });
    room.onMessage('started', (message) => {
      this.updateNotice = message.updateNotice === true;
      if (this.started) this.resetTimeline();
      this.started = true;
    });
    room.onDrop(() => {
      this.dropped = true;
    });
    room.onReconnect(() => {
      this.dropped = false;
    });
    room.onMessage('levelUpResult', (result) => {
      this.prediction.release();
      this.handlers.levelUp(result);
    });
    room.onLeave((code) => {
      this.closed = true;
      this.handlers.closed(code);
    });
  }

  get reconnecting() {
    return this.dropped || this.rejoining;
  }

  resetTimeline() {
    const world = this.prediction?.world.source ?? null;
    this.timeline = new RemoteTimeline();
    this.prediction = new Prediction(this.timeline.latest, this.timeline.reader);
    this.prediction.onEvent = (type, data) => this.handlers.events([{ type, data }]);
    if (world) this.prediction.world.use(world);
  }

  static dropCode(code) {
    const { closeCodes, errorCodes } = CONFIG.net;
    return ![...Object.values(closeCodes), ...Object.values(errorCodes), ...CONFIG.net.cleanCloseCodes].includes(code);
  }

  static now() {
    return performance.now() / 1000;
  }

  static async join(connection, slot) {
    const client = await connection.createClient();
    const room = await connection.withTimeout(client.create(CONFIG.net.soloRoom, { protocolVersion: CONFIG.net.protocolVersion, slot }));
    const session = new SoloSession(room, slot);
    await session.firstSnapshot();
    return session;
  }

  firstSnapshot() {
    return new Promise((resolve, reject) => {
      const started = SoloSession.now();
      const poll = () => {
        if (this.timeline.queue.length) {
          this.timeline.applyNow(SoloSession.now(), (snapshot) => this.track(snapshot, false));
          resolve();
        } else if (this.closed || SoloSession.now() - started > CONFIG.net.connectTimeout) reject(new Error('no snapshot'));
        else setTimeout(poll, 20);
      };
      poll();
    });
  }

  on(name, handler) {
    this.handlers[name] = handler;
  }

  get snapshot() {
    return this.timeline.current;
  }

  get lists() {
    return this.timeline.lists();
  }

  get player() {
    return this.timeline.lists().player;
  }

  advance() {
    const result = this.timeline.advance(SoloSession.now(), (snapshot) => this.track(snapshot, true));
    return result ? result.clock : null;
  }

  track(snapshot, live) {
    const events = this.timeline.events(snapshot).filter(({ type, data }) => !Prediction.isPredicted(type, data));
    const endKey = snapshot.end ? `${snapshot.worldId}:${snapshot.end.result}` : null;
    const changed = snapshot.area !== this.area || snapshot.worldId !== this.worldId || endKey !== this.endKey;
    this.area = snapshot.area;
    this.worldId = snapshot.worldId;
    this.endKey = endKey;
    if (changed && live) this.handlers.area(snapshot);
    if (live && events.length) this.handlers.events(events);
  }

  sendInput(frame, viewClock = null) {
    if (this.closed || this.dropped) return;
    const pressed = InputCodec.actions.filter((action) => frame.pressed(action) !== null);
    const wire = InputCodec.encode(this.seq++, { move: frame.move, aim: frame.aim, attackDown: frame.attackDown, uiBlocked: frame.uiBlocked, pressed, viewClock });
    this.room.send('input', [wire]);
    this.prediction.step(wire);
  }

  get playerClock() {
    return this.prediction.clock;
  }

  choose(action) {
    if (!this.closed) this.room.send('choose', action);
  }

  levelUp(materials) {
    if (this.closed) return;
    this.prediction.hold();
    this.room.send('levelUp', materials);
  }

  introDone() {
    if (!this.closed) this.room.send('introDone');
  }

  pause(paused) {
    if (!this.closed) this.room.send('pause', paused === true);
  }

  acknowledgeNotice() {
    this.updateNotice = false;
    if (!this.closed) this.room.send('ackNotice');
  }

  leave() {
    if (this.closed) return;
    this.closed = true;
    this.room.send('leave');
  }
}

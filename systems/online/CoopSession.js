import { CONFIG } from '../../data/config.js';
import { SoloSession } from './SoloSession.js';

export class CoopSession extends SoloSession {
  constructor(room, roomId) {
    super(room, null);
    this.roomId = roomId;
    this.members = [];
    this.bossId = null;
    this.result = null;
    room.onMessage('coopStarted', ({ bossId, members }) => {
      this.bossId = bossId;
      this.members = members;
    });
    room.onMessage('coopEnded', ({ result }) => {
      this.result = result;
    });
  }

  static async join(connection, roomId) {
    const client = await connection.createClient();
    const room = await connection.withTimeout(client.joinById(roomId, { protocolVersion: CONFIG.net.protocolVersion }));
    const session = new CoopSession(room, roomId);
    await session.firstSnapshot();
    return session;
  }

  get coop() {
    return this.snapshot?.coop ?? null;
  }

  memberOf(entity) {
    const coop = this.coop;
    if (!coop || !entity) return null;
    const id = this.timeline.reader.idOf(entity);
    const entry = coop.members.find((member) => member.playerId === id);
    if (!entry) return null;
    return { ...entry, username: this.members.find((member) => member.userId === entry.userId)?.username ?? '' };
  }

  get target() {
    const id = this.coop?.targetId;
    return id ? this.timeline.reader.resolve(id) : null;
  }

  choose() {}

  levelUp() {}

  introDone() {}

  pause() {}

  acknowledgeNotice() {}
}

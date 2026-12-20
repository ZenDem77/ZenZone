import { CONFIG } from '../../data/config.js';
import { SoloSession } from './SoloSession.js';

export class PvpSession extends SoloSession {
  constructor(room, roomId) {
    super(room, null);
    this.roomId = roomId;
    this.mode = null;
    this.members = [];
    this.result = null;
    room.onMessage('pvpStarted', ({ mode, members }) => {
      this.mode = mode;
      this.members = members;
    });
    room.onMessage('pvpEnded', (result) => {
      this.result = result;
    });
  }

  static async join(connection, roomId) {
    const client = await connection.createClient();
    const room = await connection.withTimeout(client.joinById(roomId, { protocolVersion: CONFIG.net.protocolVersion }));
    const session = new PvpSession(room, roomId);
    await session.firstSnapshot();
    return session;
  }

  get pvp() {
    return this.snapshot?.pvp ?? null;
  }

  member(userId) {
    return this.members.find((member) => member.userId === userId) ?? null;
  }

  entityOf(userId) {
    const id = this.pvp?.members.find((member) => member.userId === userId)?.playerId;
    return id ? this.timeline.reader.resolve(id) : null;
  }

  winsOf(userId) {
    return this.pvp?.members.find((member) => member.userId === userId)?.wins ?? 0;
  }

  choose() {}

  levelUp() {}

  introDone() {}

  pause() {}

  acknowledgeNotice() {}
}

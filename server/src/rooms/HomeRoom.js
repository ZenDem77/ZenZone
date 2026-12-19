import { Room } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';
import { CLASSES } from '../../../data/classes.js';
import { SaveFormat } from '../../../systems/SaveFormat.js';
import { RoomAuth } from './RoomAuth.js';

export class HomeRoom extends Room {
  static services = null;

  onCreate() {
    this.maxMessagesPerSecond = CONFIG.net.server.maxMessagesPerSecond;
    this.onMessage('ping', (client, sentAt) => client.send('pong', { sentAt, serverTime: Date.now() }));
    this.onMessage('request', (client, request) => this.answer(client, request));
  }

  onAuth(client, options, context) {
    return RoomAuth.verify(HomeRoom.services.tokens, options, context);
  }

  onJoin(client) {
    const { userId } = client.auth;
    const replaced = HomeRoom.services.sessions.claim(userId, client);
    if (replaced) HomeRoom.services.solo.closeFor(userId, CONFIG.net.closeCodes.elsewhere);
    client.send('welcome', { protocolVersion: CONFIG.net.protocolVersion, serverTime: Date.now() });
    HomeRoom.services.social.online(client);
  }

  onLeave(client) {
    const { userId } = client.auth;
    if (HomeRoom.services.sessions.release(userId, client)) HomeRoom.services.social.offline(userId);
  }

  async answer(client, request) {
    const id = request?.id;
    const { social } = HomeRoom.services;
    const { userId } = client.auth;
    const handler = {
      slots: () => this.slots(client),
      newCharacter: () => this.newCharacter(client, request),
      deleteCharacter: () => this.deleteCharacter(client, request),
      refreshProfile: () => social.refreshProfile(userId),
      createLobby: () => social.createLobby(userId),
      invite: () => social.invite(userId, request.userId),
      challenge: () => social.challenge(userId, request.userId),
      respond: () => social.respond(userId, request.requestId, request.accept === true),
      cancelRequest: () => social.cancel(userId, request.requestId),
      leaveLobby: () => social.leaveLobby(userId),
      setBoss: () => social.setBoss(userId, request.bossId),
      setMode: () => social.setMode(userId, request.mode),
      pickFighter: () => social.pickFighter(userId, request.classId, request.level),
      pickSlot: () => social.pickSlot(userId, request.slot),
      setReady: () => social.setReady(userId, request.ready === true),
      startRun: () => social.startRun(userId),
    }[request?.type];
    if (!handler) {
      client.send('reply', { id, ok: false, error: 'unknown' });
      return;
    }
    try {
      client.send('reply', { id, ok: true, data: await handler() });
    } catch (error) {
      client.send('reply', { id, ok: false, error: error.code ?? 'unknown' });
      if (!error.code) console.error(`home ${request.type}: ${error.message}`);
    }
  }

  async slots(client) {
    const records = await HomeRoom.services.characters.list(client.auth.userId);
    return records.map(({ slot, classId, level, difficulty, playtime }) => ({ slot, classId, level, difficulty, playtime }));
  }

  static invalid(code) {
    return Object.assign(new Error(code), { code });
  }

  async newCharacter(client, { slot, classId }) {
    if (!SaveFormat.slots.includes(slot)) throw HomeRoom.invalid('invalidSlot');
    if (!CLASSES.some((entry) => entry.id === classId)) throw HomeRoom.invalid('invalidClass');
    const { userId } = client.auth;
    await HomeRoom.services.solo.closeFor(userId, CONFIG.net.closeCodes.replaced);
    await HomeRoom.services.characters.create(userId, slot, classId);
    return this.slots(client);
  }

  async deleteCharacter(client, { slot }) {
    if (!SaveFormat.slots.includes(slot)) throw HomeRoom.invalid('invalidSlot');
    const { userId } = client.auth;
    await HomeRoom.services.solo.closeFor(userId, CONFIG.net.closeCodes.replaced);
    await HomeRoom.services.characters.remove(userId, slot);
    return this.slots(client);
  }
}

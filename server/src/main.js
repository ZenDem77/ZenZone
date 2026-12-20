import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { CONFIG } from '../../data/config.js';
import { ServerEnv } from './ServerEnv.js';
import { TokenVerifier } from './TokenVerifier.js';
import { SessionRegistry } from './SessionRegistry.js';
import { SoloRegistry } from './SoloRegistry.js';
import { PlayerDirectory } from './social/PlayerDirectory.js';
import { LobbyRegistry } from './social/LobbyRegistry.js';
import { RequestRegistry } from './social/RequestRegistry.js';
import { SocialService } from './social/SocialService.js';
import { AdminClient } from './persistence/AdminClient.js';
import { CharacterStore } from './persistence/CharacterStore.js';
import { HomeRoom } from './rooms/HomeRoom.js';
import { SoloRoom } from './rooms/SoloRoom.js';
import { CoopRoom } from './rooms/CoopRoom.js';
import { MatchStore } from './persistence/MatchStore.js';
import { CoopResults } from './persistence/CoopResults.js';
import { PvpResults } from './persistence/PvpResults.js';
import { PlayerStatsStore } from './persistence/PlayerStatsStore.js';
import { PvpRoom } from './rooms/PvpRoom.js';

ServerEnv.loadLocalFile();
const env = ServerEnv.read();
if (!env.serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is missing');
const db = AdminClient.create(env);
const services = {
  tokens: new TokenVerifier(env),
  sessions: new SessionRegistry(),
  solo: new SoloRegistry(),
  characters: new CharacterStore(db),
  directory: new PlayerDirectory(db),
  lobbies: new LobbyRegistry(),
};
services.requests = new RequestRegistry((request) => services.social.expired(request));
services.social = new SocialService(services);
services.coopResults = new CoopResults(services.characters, new MatchStore(db));
services.pvpResults = new PvpResults(new PlayerStatsStore(db), new MatchStore(db));
services.solo.onChange = (userId) => services.social.presenceChanged(userId);
await services.directory.load();
HomeRoom.services = services;
SoloRoom.services = services;
CoopRoom.services = services;
PvpRoom.services = services;
const startedAt = Date.now();

const server = new Server({
  transport: new WebSocketTransport(),
  greet: false,
  express: (app) => {
    app.get(CONFIG.net.server.healthPath, (request, response) => {
      response.json({
        ok: true,
        protocolVersion: CONFIG.net.protocolVersion,
        uptime: Math.round((Date.now() - startedAt) / 1000),
        sessions: services.sessions.count,
        soloRooms: services.solo.count,
        soloHeld: services.solo.holding,
        lobbies: services.lobbies.count,
        requests: services.requests.count,
      });
    });
  },
});

server.define(CONFIG.net.homeRoom, HomeRoom);
server.define(CONFIG.net.soloRoom, SoloRoom);
server.define(CONFIG.net.coopRoom, CoopRoom);
server.define(CONFIG.net.pvpRoom, PvpRoom);
await server.listen(env.port, '0.0.0.0');
console.log(`ZenZone server listening on ${env.port}, protocol ${CONFIG.net.protocolVersion}`);

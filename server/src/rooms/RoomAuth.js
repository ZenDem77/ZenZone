import { ServerError } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';

export class RoomAuth {
  static async verify(tokens, options, context) {
    if (options?.protocolVersion !== CONFIG.net.protocolVersion) {
      throw new ServerError(CONFIG.net.errorCodes.outdated, `protocol ${CONFIG.net.protocolVersion}`);
    }
    try {
      return await tokens.verify(context.token);
    } catch {
      throw new ServerError(CONFIG.net.errorCodes.unauthorized, 'unauthorized');
    }
  }
}

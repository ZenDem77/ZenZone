import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import { CONFIG } from '../../data/config.js';

export class TokenVerifier {
  constructor({ supabaseUrl, jwtSecret }) {
    this.issuer = `${supabaseUrl}/auth/v1`;
    this.jwks = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`), {
      cacheMaxAge: CONFIG.net.server.jwksCacheTime * 1000,
    });
    this.secret = jwtSecret ? new TextEncoder().encode(jwtSecret) : null;
  }

  async verify(token) {
    if (typeof token !== 'string' || token.length === 0) throw new Error('missing token');
    const { alg } = decodeProtectedHeader(token);
    const key = alg === 'HS256' ? this.secret : this.jwks;
    if (!key) throw new Error('HS256 tokens need SUPABASE_JWT_SECRET');
    const { payload } = await jwtVerify(token, key, {
      issuer: this.issuer,
      audience: 'authenticated',
      clockTolerance: CONFIG.net.server.clockTolerance,
    });
    if (typeof payload.sub !== 'string') throw new Error('token has no subject');
    return { userId: payload.sub };
  }
}

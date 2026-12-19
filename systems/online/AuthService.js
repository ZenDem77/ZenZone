import { CONFIG } from '../../data/config.js';
import { SupabaseClient } from './SupabaseClient.js';

export class AuthService {
  static errorCodes = {
    invalid_credentials: 'wrongCredentials',
    invalid_grant: 'wrongCredentials',
    email_not_confirmed: 'emailNotVerified',
    weak_password: 'weakPassword',
    same_password: 'samePassword',
    email_address_invalid: 'invalidEmail',
    validation_failed: 'invalidEmail',
    over_email_send_rate_limit: 'rateLimited',
    over_request_rate_limit: 'rateLimited',
    over_sms_send_rate_limit: 'rateLimited',
    otp_expired: 'linkExpired',
    flow_state_expired: 'linkExpired',
    flow_state_not_found: 'linkExpired',
    bad_code_verifier: 'linkExpired',
    session_not_found: 'sessionExpired',
    reauthentication_needed: 'sessionExpired',
    user_already_exists: 'accountExists',
    email_exists: 'accountExists',
    signup_disabled: 'unavailable',
    email_provider_disabled: 'unavailable',
    email_address_not_authorized: 'unavailable',
  };

  static get auth() {
    return SupabaseClient.client?.auth ?? null;
  }

  static get redirectUrl() {
    return `${window.location.origin}${window.location.pathname}`;
  }

  static isValidEmail(email) {
    const { pattern, maxLength } = CONFIG.online.email;
    return typeof email === 'string' && email.length <= maxLength && new RegExp(pattern).test(email);
  }

  static isStrongPassword(password) {
    return typeof password === 'string' && password.length >= CONFIG.online.password.minLength;
  }

  static async signUp(email, password) {
    const invalid = AuthService.validate(email, password);
    if (invalid) return invalid;
    return AuthService.call(async (auth) => {
      const { error } = await auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: AuthService.redirectUrl } });
      if (error && AuthService.errorId(error) === 'accountExists') return AuthService.success();
      return error ? AuthService.failure(error) : AuthService.success();
    });
  }

  static async signInWithEmail(email, password) {
    if (!AuthService.isValidEmail(email?.trim())) return AuthService.fail('invalidEmail');
    if (!password) return AuthService.fail('wrongCredentials');
    return AuthService.call(async (auth) => {
      const { data, error } = await auth.signInWithPassword({ email: email.trim(), password });
      return error ? AuthService.failure(error) : AuthService.success(data.session);
    });
  }

  static async signInWithGoogle() {
    return AuthService.call(async (auth) => {
      const { error } = await auth.signInWithOAuth({ provider: CONFIG.online.oauthProvider, options: { redirectTo: AuthService.redirectUrl } });
      return error ? AuthService.failure(error) : AuthService.success();
    });
  }

  static async signOut() {
    return AuthService.call(async (auth) => {
      const { error } = await auth.signOut({ scope: CONFIG.online.signOutScope });
      return error ? AuthService.failure(error) : AuthService.success();
    });
  }

  static async sendPasswordReset(email) {
    if (!AuthService.isValidEmail(email?.trim())) return AuthService.fail('invalidEmail');
    return AuthService.call(async (auth) => {
      const { error } = await auth.resetPasswordForEmail(email.trim(), { redirectTo: AuthService.redirectUrl });
      const id = error ? AuthService.errorId(error) : null;
      return id === 'network' || id === 'rateLimited' ? AuthService.fail(id) : AuthService.success();
    });
  }

  static async updatePassword(password) {
    if (!AuthService.isStrongPassword(password)) return AuthService.fail('weakPassword');
    return AuthService.call(async (auth) => {
      const { error } = await auth.updateUser({ password });
      return error ? AuthService.failure(error) : AuthService.success();
    });
  }

  static async getSession() {
    if (!AuthService.auth) return null;
    try {
      const { data } = await AuthService.auth.getSession();
      return data.session ?? null;
    } catch {
      return null;
    }
  }

  static async getAccessToken() {
    return (await AuthService.getSession())?.access_token ?? null;
  }

  static onAuthStateChange(callback) {
    if (!AuthService.auth) return () => {};
    const { data } = AuthService.auth.onAuthStateChange((event, session) => {
      setTimeout(() => callback(event, session), 0);
    });
    return () => data.subscription.unsubscribe();
  }

  static async handleRedirect() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const hash = new URLSearchParams(url.hash.slice(1));
    const errorText = params.get('error_description') ?? hash.get('error_description');
    const code = params.get('code');
    const tokenHash = params.get('token_hash');
    const type = params.get('type');
    if (!errorText && !code && !tokenHash) return { handled: false, recovery: false, error: null };
    AuthService.cleanUrl(url);
    if (errorText) return { handled: true, recovery: false, error: AuthService.errorFromText(params.get('error_code') ?? hash.get('error_code')) };
    if (!AuthService.auth) return { handled: true, recovery: false, error: 'unavailable' };
    try {
      if (tokenHash) {
        const { error } = await AuthService.auth.verifyOtp({ token_hash: tokenHash, type });
        return { handled: true, recovery: !error && type === 'recovery', error: error ? AuthService.errorId(error) : null };
      }
      const { data, error } = await AuthService.auth.exchangeCodeForSession(code);
      return { handled: true, recovery: !error && data?.redirectType === 'recovery', error: error ? AuthService.errorId(error) : null };
    } catch (error) {
      return { handled: true, recovery: false, error: AuthService.errorId(error) };
    }
  }

  static cleanUrl(url) {
    ['code', 'token_hash', 'type', 'error', 'error_code', 'error_description', 'state'].forEach((key) => url.searchParams.delete(key));
    url.hash = '';
    window.history.replaceState(window.history.state, '', url.toString());
  }

  static errorFromText(code) {
    return AuthService.errorCodes[code] ?? 'linkExpired';
  }

  static validate(email, password) {
    if (!AuthService.isValidEmail(email?.trim())) return AuthService.fail('invalidEmail');
    if (!AuthService.isStrongPassword(password)) return AuthService.fail('weakPassword');
    return null;
  }

  static async call(action) {
    if (!AuthService.auth) return AuthService.fail(navigator.onLine === false ? 'network' : 'unavailable');
    try {
      return await action(AuthService.auth);
    } catch (error) {
      return AuthService.failure(error);
    }
  }

  static errorId(error) {
    if (navigator.onLine === false) return 'network';
    if (error?.name === 'AuthRetryableFetchError' || error?.status === 0 || error instanceof TypeError) return 'network';
    if (error?.status === 429) return 'rateLimited';
    return AuthService.errorCodes[error?.code] ?? 'unknown';
  }

  static success(data = null) {
    return { ok: true, data, error: null };
  }

  static failure(error) {
    return AuthService.fail(AuthService.errorId(error));
  }

  static fail(id) {
    return { ok: false, data: null, error: id };
  }
}

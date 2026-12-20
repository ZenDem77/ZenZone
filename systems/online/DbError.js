export class DbError {
  static codes = {
    23505: 'duplicate',
    23514: 'invalid',
    42501: 'forbidden',
    PGRST301: 'sessionExpired',
    PGRST303: 'sessionExpired',
  };

  static id(error) {
    if (!error) return null;
    if (navigator.onLine === false) return 'network';
    if (error instanceof TypeError || /fetch|network|load failed/i.test(error.message ?? '')) return 'network';
    if (error.status === 401) return 'sessionExpired';
    return DbError.codes[error.code] ?? 'unknown';
  }

  static isTransient(id) {
    return id === 'network' || id === 'unknown';
  }
}

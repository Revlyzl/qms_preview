/* Persistence + session — ports lib/core/manager/session.dart (SharedPreferences)
   localStorage can be blocked (private mode, previews) so every access is guarded
   and falls back to an in-memory map. */
(function () {
  const PREFIX = 'qms.';
  const memory = {};

  const Persist = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        if (raw != null) return JSON.parse(raw);
      } catch (_) { /* storage unavailable */ }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (_) { /* quota / blocked */ }
    },
    remove(key) {
      delete memory[key];
      try { localStorage.removeItem(PREFIX + key); } catch (_) { /* ignore */ }
    },
    clearAll() {
      Object.keys(memory).forEach((k) => delete memory[k]);
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      } catch (_) { /* ignore */ }
    },
  };

  /* enum SessionCode (session.dart) */
  const SessionCode = {
    auth: 'auth', theme: 'theme', onGoingModule: 'onGoingModule', module: 'module', plant: 'plant',
    alertPIC: 'alertPIC', token: 'token', mUser: 'mUser', loginTime: 'loginTime', history: 'history',
    tokenInbox: 'tokenInbox', mTask: 'mTask', backdated: 'backdated', userFieldType: 'userFieldType',
    mUserSuperior: 'mUserSuperior', userSuperiorFieldType: 'userSuperiorFieldType',
    userPanelType: 'userPanelType', currPanel: 'currPanel', panelMeta: 'panelMeta',
    incomingType: 'incomingType', mVisitor: 'mVisitor',
  };

  const Session = {
    get(code, fallback = '') {
      const s = Persist.get('session', {});
      return code in s ? s[code] : fallback;
    },
    set(code, value) {
      const s = Persist.get('session', {});
      s[code] = value;
      Persist.set('session', s);
    },
    /* Session.invalidate(): prefs.clear() */
    invalidate() { Persist.set('session', {}); },
    user() { return Session.get(SessionCode.mUser, null); },
  };

  window.Persist = Persist;
  window.SessionCode = SessionCode;
  window.Session = Session;
})();

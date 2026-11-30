/* Hash router with a GetX-style page stack — ports lib/navigation/{routes,pages}.dart,
   core/base/auth_middleware.dart and MainService (theme + onGoingModule). */
(function () {
  const Routes = {
    landing: 'LandingPage', login: 'LoginPage', faq: 'FaqPage', homepage: 'HomePage',
    browse: 'Browse', inbox: 'Inbox', inboxdetail: 'InboxDetail',
    field: 'Field', preview: 'Preview', menufield: 'MenuField', activity: 'Activity',
    activitydetail: 'ActivityDetail', finished: 'Finished', incident: 'Incident', incidentdetail: 'IncidentDetail',
    panelPreparation: 'Panel', panelRegister: 'PanelRegister', panelProduct: 'PanelProduct', panelMain: 'PanelMain',
    panelLogin: 'PanelLogin', panelActivity: 'PanelActivity',
    incoming: 'Incoming', incomingMain: 'IncomingMain', incomingMenu: 'IncomingMenu', incomingTruck: 'IncomingTruck',
    incomingMaterial: 'IncomingMaterial', incomingMaterialDetail: 'IncomingMaterialDetail',
    incomingPackagingDetail: 'IncomingPackagingDetail', incomingLab: 'IncomingLab', incomingLabDetail: 'IncomingLabDetail',
    incomingCreate: 'IncomingCreate',
    finishGoodAccess: 'FinishGoodAccess', finishGood: 'FinishGood', finishGoodPhysique: 'FinishGoodPhysique',
    finishGoodMenu: 'FinishGoodMenu', finishGoodMaterial: 'FinishGoodMaterial', finishGoodTruck: 'FinishGoodTruck',
    finishGoodSample: 'FinishGoodSample', finishGoodCreate: 'FinishGoodCreate',
  };

  /* Pages reachable without a logged-in user */
  const PUBLIC = [Routes.landing, Routes.login, Routes.faq, Routes.inbox, Routes.inboxdetail];

  const screens = {};
  let current = null;
  let internalHash = false;

  const stack = () => Persist.get('nav.stack', []) || [];
  const saveStack = (s) => Persist.set('nav.stack', s);
  const top = () => { const s = stack(); return s[s.length - 1] || null; };
  const hashName = () => decodeURIComponent((location.hash.replace(/^#\/?/, '').split('?')[0]) || '');

  /* MainService.setTheme / resetTheme → [data-mod] on the phone frame */
  const MainService = {
    currentVersion: '4.0.5',
    currentVersionName: '4.0.5+6',
    appName: 'QMS',
    setTheme(mod) { Session.set(SessionCode.theme, mod); MainService.applyTheme(); },
    resetTheme() { Session.set(SessionCode.theme, ''); MainService.applyTheme(); },
    applyTheme() {
      const phone = document.getElementById('phone');
      const t = Session.get(SessionCode.theme, '');
      if (t) phone.setAttribute('data-mod', t); else phone.removeAttribute('data-mod');
      const meta = document.querySelector('meta[name="theme-color"]');
      const colors = { Field: '#0C6DA9', Panel: '#826ACD', Incoming: '#FFB200', 'Finish Goods': '#AE0000' };
      if (meta) meta.setAttribute('content', colors[t] || '#AE0000');
    },
    get onGoingModule() { return Session.get(SessionCode.onGoingModule, ''); },
    setOnGoingModule(v) { Session.set(SessionCode.onGoingModule, v); },
  };

  function setHash(name) {
    const h = '#/' + name;
    if (location.hash === h) { render(); return; }
    internalHash = true;
    location.hash = h;
  }

  /* AuthMiddleware.redirect + login guard */
  function guard(entry) {
    const user = Session.user();
    if (!screens[entry.name]) return { name: Routes.landing, args: {} };
    if (!user && !PUBLIC.includes(entry.name)) return { name: Routes.landing, args: {} };
    if (entry.name === Routes.landing && user && MainService.onGoingModule && screens[MainService.onGoingModule]) {
      return { name: MainService.onGoingModule, args: {} };
    }
    return entry;
  }

  function render() {
    if (!Object.keys(screens).length) return;
    let s = stack();
    if (!s.length) { s = [{ name: Routes.landing, args: {} }]; saveStack(s); }
    let entry = s[s.length - 1];
    const g = guard(entry);
    if (g !== entry) {
      s = [g];
      saveStack(s);
      entry = g;
      if (hashName() !== entry.name) { setHash(entry.name); return; }
    }
    if (hashName() !== entry.name) { try { history.replaceState(null, '', '#/' + entry.name); } catch (_) { /* file:// quirks */ } }
    const app = document.getElementById('app');
    document.querySelectorAll('#phone .dlg-backdrop, #phone .overlay, #phone .drawer-back, #phone .menu-back, #phone .menu-pop, #phone .sheet-pick, #phone .snack-host').forEach((d) => d.remove());
    if (current && current.screen.leave) current.screen.leave();
    current = { name: entry.name, screen: screens[entry.name], args: entry.args || {} };
    MainService.applyTheme();
    app.innerHTML = '';
    app.scrollTop = 0;
    screens[entry.name].render(app, entry.args || {});
  }

  function onHashChange() {
    if (internalHash) { internalHash = false; render(); return; }
    const name = hashName();
    const s = stack();
    if (name === (top() || {}).name) { render(); return; }
    /* Browser back to the previous page = Get.back() (honours PopScope) */
    if (s.length >= 2 && s[s.length - 2].name === name) {
      if (current && current.screen.onBack && current.screen.onBack() === false) {
        internalHash = true;
        location.hash = '#/' + current.name;
        return;
      }
      s.pop(); saveStack(s); render(); return;
    }
    s.push({ name, args: {} });
    saveStack(s);
    render();
  }

  const Router = {
    Routes,
    register(name, screen) { screens[name] = screen; },
    /* Get.toNamed(name, arguments) */
    go(name, args = {}) {
      const s = stack(); s.push({ name, args }); saveStack(s); setHash(name);
    },
    /* Get.offNamed / Get.offAndToNamed */
    off(name, args = {}) {
      const s = stack(); s.pop(); s.push({ name, args }); saveStack(s); setHash(name);
    },
    /* Get.offAllNamed */
    offAll(name, args = {}) { saveStack([{ name, args }]); setHash(name); },
    /* Get.back() — force skips the page's PopScope (used after its own confirmation) */
    back({ force = false } = {}) {
      if (!force && current && current.screen.onBack && current.screen.onBack() === false) return;
      const s = stack();
      s.pop();
      if (!s.length) s.push({ name: Routes.landing, args: {} });
      saveStack(s);
      setHash(s[s.length - 1].name);
    },
    /* Android back button (frame navigation bar / Escape): topmost menu, dialog, picker or drawer first, then the page */
    deviceBack() {
      const phone = document.getElementById('phone');
      const menu = phone.querySelector('.menu-back');
      if (menu) { menu.click(); return; }
      const dlg = Array.from(phone.querySelectorAll('.dlg-backdrop.in')).pop();
      if (dlg) { if (!dlg.querySelector('.dlg-loading') && dlg._close) dlg._close(); return; }
      const ov = Array.from(phone.querySelectorAll('.overlay.in')).pop();
      if (ov) { const x = ov.querySelector('[data-x]'); if (x) x.click(); return; }
      const dr = phone.querySelector('.drawer-back.in');
      if (dr) { dr.click(); return; }
      const hasHook = current && current.screen.onBack;
      if (stack().length <= 1 && !hasHook) return; /* root page: nothing to pop */
      Router.back();
    },
    /* Pop pages until `name` is on top */
    backTo(name) {
      const s = stack();
      while (s.length > 1 && s[s.length - 1].name !== name) s.pop();
      saveStack(s); setHash(s[s.length - 1].name);
    },
    /* update the current page's stored arguments (survives reloads) */
    setArgs(args) { const s = stack(); if (s.length) { s[s.length - 1].args = args; saveStack(s); } if (current) current.args = args; },
    refresh() { render(); },
    current() { return current ? current.name : null; },
    args() { return current ? current.args : {}; },
    start() {
      window.addEventListener('hashchange', onHashChange);
      const h = hashName();
      const t = top();
      if (h && (!t || t.name !== h) && screens[h]) {
        const s = stack();
        if (s.length >= 2 && s[s.length - 2].name === h) s.pop(); else s.push({ name: h, args: {} });
        saveStack(s);
      }
      render();
    },
  };

  window.Routes = Routes;
  window.Router = Router;
  window.MainService = MainService;
})();

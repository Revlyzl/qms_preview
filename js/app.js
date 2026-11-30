/* App boot — ports lib/main.dart (GetMaterialApp + MainService init): seed the fake DB, render the demo
   guide (accounts + walkthrough) in the side panel, wire "Reset demo data" and start the router. */
(function () {
  const { esc } = U;
  const MOD_COLOR = { Field: '#0C6DA9', Panel: '#7458CE', Incoming: '#FFB200', 'Finish Goods': '#D20001' };
  /* Login pages that accept a given account without switching module */
  const LOGIN_FREE = ['Inbox'];

  const TRIES = [
    '<b>Field</b> as <code>qcs</code>: Start Field → pick Produk + Shift → Create. In Activity, enter a weight outside 49–52 to see <i>Out of Standards</i>.',
    '<b>Panel</b> as <code>panel</code>: Add Panelis → Start Panel → <i>Skip</i> → rate a product → Upload.',
    '<b>Incoming</b> as <code>incoming</code>: pick a PO → Check Truck + Physique → Submit. Switch to Lab for AQL samples.',
    '<b>Finish Goods</b> as <code>fg</code>: open an SPE → check truck → judge Samples 1–3 → Submit.',
    '<span class="edge">Edge cases: sign in on the wrong module (<i>Login gagal</i>), or reload mid-shift to resume it.</span>',
  ];

  /* ---------- Demo guide content ---------- */
  function renderGuide() {
    document.getElementById('demoAccounts').innerHTML = Seed.m_user.map((u) => {
      const mod = u.modules[0];
      return `<button type="button" class="acct" data-acct="${esc(u.login)}" title="Fill the ${esc(mod)} login form with ${esc(u.login)} / demo">
        <span class="a-top"><span class="dot" style="--c:${MOD_COLOR[mod] || '#999'}"></span><code>${esc(u.login)}</code><span class="a-role">${esc(u.role)}</span></span>
        <span class="a-sees">${esc(u.sees)}</span>
        <span class="a-act" data-act>Use<span class="ms xs" aria-hidden="true">arrow_forward</span></span>
      </button>`;
    }).join('');
    document.getElementById('demoTries').innerHTML = TRIES.map((t) => `<li>${t}</li>`).join('');
  }

  /* ---------- Click an account: fill the login form ---------- */
  function waitForLogin(module, cb, tries = 40) {
    const form = document.querySelector('#app form.login');
    if (form && Router.current() === Routes.login && (Router.args().title || 'Field') === module) { cb(form); return; }
    if (tries <= 0) return;
    requestAnimationFrame(() => waitForLogin(module, cb, tries - 1));
  }

  function fillLogin(form, login) {
    form.u.value = login;
    form.p.value = 'demo';
    form.querySelectorAll('.lf').forEach((f) => f.classList.remove('err'));
    form.querySelectorAll('.lf-err').forEach((e) => { e.hidden = true; });
    const btn = form.querySelector('.signin');
    if (btn) btn.focus({ preventScroll: false });
  }

  function flash(card, text) {
    const act = card.querySelector('[data-act]');
    const prev = act.innerHTML;
    card.classList.add('done');
    act.textContent = text;
    setTimeout(() => { card.classList.remove('done'); act.innerHTML = prev; }, 1400);
  }

  function useAccount(card) {
    const user = Seed.m_user.find((u) => u.login === card.dataset.acct);
    if (!user) return;
    const mod = user.modules[0];
    const route = Router.current();
    const leaveSheet = () => { if (sheetOpen()) closeSheet(); };

    if (route === Routes.login) {
      leaveSheet();
      const onPage = Router.args().title || 'Field';
      if (onPage === mod || LOGIN_FREE.includes(onPage)) {
        fillLogin(document.querySelector('#app form.login'), user.login);
      } else {
        Router.off(Routes.login, { title: mod });
        waitForLogin(mod, (f) => fillLogin(f, user.login));
      }
      flash(card, 'Filled');
      return;
    }
    if (route === Routes.landing || route === Routes.faq) {
      leaveSheet();
      Router.go(Routes.login, { title: mod });
      waitForLogin(mod, (f) => fillLogin(f, user.login));
      flash(card, 'Filled');
      return;
    }
    /* Already inside a module: don't navigate away, just copy the username (sheet stays open to show it) */
    const done = () => flash(card, 'Copied');
    if (navigator.clipboard) navigator.clipboard.writeText(user.login).then(done, done); else done();
  }

  function bindAccounts() {
    document.getElementById('demoAccounts').addEventListener('click', (e) => {
      const card = e.target.closest('[data-acct]');
      if (!card) return;
      useAccount(card);
    });
  }

  /* ---------- Small screens: guide lives in a bottom sheet ---------- */
  const sheet = document.getElementById('guideSheet');
  const tab = document.getElementById('guideOpen');
  const sheetMQ = window.matchMedia('(max-width: 760px), (max-height: 640px)');
  const sheetOpen = () => !sheet.hidden;

  function placeGuide() {
    const guide = document.getElementById('demoGuide');
    const target = sheetMQ.matches ? document.getElementById('guideSlot') : document.querySelector('#side .side-in');
    if (guide.parentElement !== target) target.appendChild(guide);
    if (!sheetMQ.matches && sheetOpen()) closeSheet(true);
  }

  function openSheet() {
    sheet.hidden = false;
    tab.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('in')));
    setTimeout(() => sheet.querySelector('.gs-x').focus(), 60);
  }

  function closeSheet(instant = false) {
    sheet.classList.remove('in');
    tab.setAttribute('aria-expanded', 'false');
    const hide = () => { sheet.hidden = true; };
    if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) hide(); else setTimeout(hide, 260);
  }

  function bindSheet() {
    tab.addEventListener('click', openSheet);
    sheet.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeSheet()));
    if (sheetMQ.addEventListener) sheetMQ.addEventListener('change', placeGuide); else sheetMQ.addListener(placeGuide);
    placeGuide();
  }

  function bindReset() {
    document.getElementById('resetDemo').addEventListener('click', () => {
      if (sheetOpen()) closeSheet();
      CDialog.confirmation({
        title: 'Reset demo data?',
        content: 'Semua data demo (shift, panel, incoming, finish goods, history) akan dikembalikan ke awal.',
        onClicked: (d) => {
          d.close();
          Persist.clearAll();
          DB.reset();
          Router.offAll(Routes.landing);
          setTimeout(() => CSnackBar.show({ title: 'Informasi', message: 'Demo data berhasil direset.', ic: 'check_circle' }), 80);
        },
      });
    });
  }

  /* ---------- Light / dark switch (stage, side panel and sheet; the app keeps its own theme) ---------- */
  const THEME_KEY = 'qmsPreview.theme';
  const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => {
    const t = document.documentElement.getAttribute('data-theme');
    return t ? t === 'dark' : darkMQ.matches;
  };
  function paintThemeButtons() {
    const dark = isDark();
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.querySelector('.ms').textContent = dark ? 'light_mode' : 'dark_mode';
      const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
      b.setAttribute('aria-label', label);
      b.title = label;
    });
  }
  function bindTheme() {
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) { /* private mode: choice lasts this visit */ }
      paintThemeButtons();
    }));
    /* No saved choice: follow the OS when it changes */
    const onOS = () => { if (!document.documentElement.hasAttribute('data-theme')) paintThemeButtons(); };
    if (darkMQ.addEventListener) darkMQ.addEventListener('change', onOS); else darkMQ.addListener(onOS);
    paintThemeButtons();
  }

  /* Device back button in the phone frame + Escape = Android back (Escape closes the guide sheet first) */
  function bindDeviceBack() {
    document.getElementById('deviceBack').addEventListener('click', () => Router.deviceBack());
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (sheetOpen()) { closeSheet(); tab.focus(); return; }
      Router.deviceBack();
    });
  }

  DB.init();
  renderGuide();
  bindAccounts();
  bindSheet();
  bindTheme();
  bindReset();
  bindDeviceBack();
  Router.start();
})();

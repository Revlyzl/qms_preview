/* Login — ports lib/modules/login (login_page_* views + LoginPageController.loginQMS / checkConnection) */
(function () {
  const { esc, icon } = U;
  const HOME_ROUTE = { Field: Routes.field, Panel: Routes.panelPreparation, Incoming: Routes.incoming, 'Finish Goods': Routes.finishGoodAccess };
  const HINT = { Field: 'qcs / qcf', Panel: 'panel', Incoming: 'incoming', 'Finish Goods': 'fg', Inbox: 'any account' };

  Router.register(Routes.login, {
    render(app, args) {
      const module = args.title || 'Field';
      let hide = true;
      app.innerHTML = `<div class="scroll"><form class="login" novalidate>
        <div class="logo"><img src="assets/mayora.png" alt="Logo"></div>
        <div class="welcome">Welcome To</div>
        <div class="appname"><hr><span>  QMS_V2 ${esc(module.toUpperCase())}  </span><hr></div>
        <div class="formcard">
          <div class="lf" data-f="u"><span class="pre">${icon('person', 'fill')}</span><input name="u" placeholder=" " autocomplete="username" autocapitalize="characters"><label>Username</label></div>
          <div class="lf-err" data-e="u" hidden>Username Required</div>
          <div class="lf" data-f="p" style="margin-top:10px"><span class="pre">${icon('lock', 'fill')}</span><input name="p" type="password" placeholder=" " autocomplete="current-password"><label>Password</label>
            <button type="button" class="suf" data-eye aria-label="Show password">${icon('visibility_off', 'fill')}</button></div>
          <div class="lf-err" data-e="p" hidden>Password Required</div>
        </div>
        <button class="signin" type="submit">SIGN IN</button>
        <div class="hint">Demo: <b>${esc(HINT[module] || 'qcs')}</b> · password <b>demo</b></div>
        <div class="conn" data-conn></div>
        <div class="copy">Copyright © Mayora ${new Date().getFullYear()}<br><span style="display:inline-block;margin-top:5px">${esc(MainService.currentVersionName)}</span></div>
      </form></div>`;

      const form = app.querySelector('form');
      const eye = app.querySelector('[data-eye]');
      eye.addEventListener('click', () => {
        hide = !hide;
        form.p.type = hide ? 'password' : 'text';
        eye.classList.toggle('on', !hide);
        eye.innerHTML = icon(hide ? 'visibility_off' : 'visibility', 'fill');
      });

      /* LoginPageConnection */
      const conn = app.querySelector('[data-conn]');
      const paintConn = (state, res = '') => {
        if (state === 'idle') conn.innerHTML = '<button type="button" data-check style="font-weight:600">Check Connection</button>';
        else if (state === 'load') conn.innerHTML = '<span class="spinner sm"></span>';
        else conn.innerHTML = `<button type="button" data-reset class="res" style="color:${res.includes('Fast') ? 'var(--success)' : 'var(--primary)'};font-weight:600">Connection ${esc(res)}</button>`;
        const c = conn.querySelector('[data-check]'); if (c) c.addEventListener('click', async () => {
          paintConn('load'); const t0 = Date.now(); const r = await DB.checkConnection();
          const s = Math.floor((Date.now() - t0) / 1000); paintConn('res', `${r}. ${s}s (${s >= 5 ? 'Slow' : 'Fast'})`);
        });
        const r = conn.querySelector('[data-reset]'); if (r) r.addEventListener('click', () => paintConn('idle'));
      };
      paintConn('idle');

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = form.u.value.trim(); const p = form.p.value;
        app.querySelector('[data-e="u"]').hidden = !!u; app.querySelector('[data-f="u"]').classList.toggle('err', !u);
        app.querySelector('[data-e="p"]').hidden = !!p.trim(); app.querySelector('[data-f="p"]').classList.toggle('err', !p.trim());
        if (!u || !p.trim()) return;

        CDialog.loading();
        const userRow = Seed.m_user.find((x) => x.login === u.toLowerCase() || x.username === u.toUpperCase());
        /* Inbox signs in with any account (the app logs in with the Field module) */
        const result = await DB.login(module === 'Inbox' ? (userRow ? userRow.modules[0] : 'Field') : module, u, p);
        CDialog.closeLoading();
        if (result) { CSnackBar.showError({ title: 'Login gagal', message: result, duration: 2000 }); return; }
        Session.set(SessionCode.loginTime, U.stamp());
        if (module === 'Inbox') {
          Session.set(SessionCode.tokenInbox, Session.get(SessionCode.token));
          MainService.resetTheme();
          Router.off(Routes.inbox);
          return;
        }
        MainService.setTheme(module);
        Router.off(Routes.homepage, { title: module, route: HOME_ROUTE[module] });
      });
    },
  });
})();

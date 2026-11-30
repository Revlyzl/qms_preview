/* Home — ports lib/modules/home (home.dart plant header, home_menu.dart, HomePageController) */
(function () {
  const { esc, icon } = U;
  const START_IMG = { Field: 'field.png', Panel: 'panel.png', Incoming: 'incoming.png', 'Finish Goods': 'finishgoods.png' };
  const HERO = { Field: 'final_inspection.png', Panel: 'choco_group.png', Incoming: 'incoming.gif', 'Finish Goods': 'finish_goods.gif' };

  function exitConfirmation(title) {
    CDialog.confirmation({
      content: `Anda akan keluar dari QMS ${title}!`,
      onClicked: (d) => {
        d.close();
        /* logOut(): invalidate session, keep the inbox token */
        const token = Session.get(SessionCode.token);
        Session.invalidate();
        MainService.resetTheme();
        Session.set(SessionCode.tokenInbox, token);
        Router.offAll(Routes.landing);
      },
    });
  }

  Router.register(Routes.homepage, {
    onBack() { exitConfirmation(Router.args().title || ''); return false; },
    render(app, args) {
      const title = args.title || 'Field';
      MainService.setTheme(title);
      const usertype = Session.get(SessionCode.userFieldType, '');
      const withBrowse = (title === 'Field' && usertype === 'QCS') || title === 'Panel' || title === 'Incoming' || title === 'Finish Goods';
      if (title === 'Panel') Session.set(SessionCode.userPanelType, 'PS');

      let plant = Session.get(SessionCode.plant, null);
      if (!plant) { plant = Seed.m_plant[0]; Session.set(SessionCode.plant, plant); }
      const multi = ['Incoming', 'Finish Goods'].includes(title);
      const plantLabel = () => {
        const p = Session.get(SessionCode.plant, plant);
        const names = String(p.plantName).split(';');
        const codes = String(p.sapCode).split(';');
        return { code: codes[codes.length - 1], name: names.length > 1 ? `${names[names.length - 1]} (${names.length})` : names[0] };
      };

      const tiles = [`Start ${title}`, ...(withBrowse ? [`Browse ${title}`] : []), `Manual/Juklak ${title}`, 'Logout'];
      const img = (t) => (t.startsWith('Start') ? START_IMG[title] : t.startsWith('Browse') ? 'browseDB.png' : t.startsWith('Manual') ? 'book.png' : 'logout.png');
      const pl = plantLabel();
      app.innerHTML = `
        <div class="home-plant" data-plant role="button" aria-label="Change plant">
          <span class="ms fill" style="color:var(--pastel)">location_on</span>
          <div class="grow"><div class="t">Plant ${icon('arrow_drop_down')}</div>
            <div class="row"><b style="white-space:nowrap">${esc(pl.code)} -&nbsp;</b><span class="n">${esc(pl.name)}</span></div></div>
        </div>
        <div class="scroll">
          <img class="home-hero ${title === 'Finish Goods' ? 'full' : ''}" src="assets/${HERO[title]}" alt="">
          ${withBrowse ? '' : '<div style="height:30px"></div>'}
          ${tiles.map((t, i) => `<div class="card e4 home-tile"><div class="ltile" data-t="${i}"><span class="lead"><img src="assets/${img(t)}" alt=""></span><span class="ttl w500">${esc(t)}</span></div></div>`).join('')}
        </div>`;

      app.querySelector('[data-plant]').addEventListener('click', async () => {
        const all = await DB.authorizedPlant();
        const cur = Session.get(SessionCode.plant, plant);
        const sel = await ListData.open({
          titles: ['Plant'], multiSelect: multi,
          dataMulti: [all.map((p) => ({ code: p.sapCode, value: p.plantName }))],
          selected: String(cur.plantName).split(';'),
        });
        if (!sel.length) return;
        const p = multi
          ? { plantCode: [...new Set(sel.map((s) => s.code))].join(';'), sapCode: [...new Set(sel.map((s) => s.code))].join(';'), plantName: sel.map((s) => s.value).join(';') }
          : all.find((x) => x.plantName === sel[0].value);
        Session.set(SessionCode.plant, p);
        Router.refresh();
      });

      app.querySelectorAll('[data-t]').forEach((el) => el.addEventListener('click', () => {
        const t = tiles[+el.dataset.t];
        if (t.startsWith('Browse')) Router.go(Routes.browse, { type: title });
        else if (t === 'Logout') exitConfirmation(title);
        else if (t.startsWith('Manual')) Router.go(Routes.faq);
        else {
          /* startModule(): session + plant check */
          if (!Session.user()) {
            CDialog.info({ title: 'Session Expired', content: 'Session anda expired, anda akan kembali ke halaman utama', onClicked: () => Router.offAll(Routes.landing) });
            return;
          }
          if (!Session.get(SessionCode.plant, null)) { CDialog.info({ content: 'Plant tidak boleh kosong' }); return; }
          if (CSnackBar.isOpen()) { CSnackBar.closeAll(); return; }
          Session.set(SessionCode.module, title);
          Router.go(args.route);
        }
      }));
    },
  });
})();

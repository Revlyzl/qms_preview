/* Inbox — ports lib/modules/inbox (inbox.dart, inbox_card.dart) and lib/modules/inbox_detail */
(function () {
  const { esc } = U;

  Router.register(Routes.inbox, {
    render(app) {
      MainService.resetTheme();
      app.innerHTML = `${Header.bar({ title: 'Inbox', back: true })}<div class="scroll" data-list><div class="loading-fill" style="padding:40px"><span class="spinner"></span></div></div>`;
      Header.bind(app, { onBack: () => Router.offAll(Routes.landing) });
      DB.lag(300, 500).then(() => {
        const list = DB.get('inbox') || [];
        const box = app.querySelector('[data-list]');
        if (!box) return;
        box.innerHTML = list.length ? list.map((m, i) => `
          <div class="card tap" data-i="${i}"><div class="inbox-card">
            <img src="assets/${m.isread ? 'readedmail' : 'newmail'}.png" alt="">
            <div class="grow"><div class="ttl ${m.isread ? 'read' : 'unread'}">${esc(m.title)}</div>
              <div style="font-size:13px">From : ${esc(U.capitalize(m.sender))}</div>
              <div style="font-size:13px;color:#757575">Date : ${esc(m.date)}</div></div></div></div>`).join('')
          : '<div class="empty">Tidak Ada Data</div>';
        box.querySelectorAll('[data-i]').forEach((c) => c.addEventListener('click', () => {
          const all = DB.get('inbox'); all[+c.dataset.i].isread = 1; DB.set('inbox', all);
          Router.go(Routes.inboxdetail, { id: all[+c.dataset.i].id });
        }));
      });
    },
    onBack() { Router.offAll(Routes.landing); return false; },
  });

  Router.register(Routes.inboxdetail, {
    render(app, args) {
      const m = (DB.get('inbox') || []).find((x) => x.id === args.id) || {};
      app.innerHTML = `${Header.bar({ title: m.title || 'Inbox', back: true })}
        <div class="scroll"><div class="inbox-detail">
          <div style="color:#757575;font-size:13px;margin-bottom:10px">From : ${esc(U.capitalize(m.sender || ''))}\nDate : ${esc(m.date || '')}</div>
          ${esc(m.msg || '')}
          <hr class="divider" style="margin:16px 0">
          <div class="foot">${esc(m.footer || '')}</div></div></div>`;
      Header.bind(app);
    },
  });
})();

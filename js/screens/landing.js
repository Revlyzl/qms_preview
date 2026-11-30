/* Landing — ports lib/modules/landing (landing_page, landing_page_menu, landing_page_helpdesk + controller) */
(function () {
  const { esc, icon } = U;
  const MODS = [['field.png', 'Field'], ['panel.png', 'Panel'], ['incoming.png', 'Incoming'], ['finishgoods.png', 'Finish Goods']];

  Router.register(Routes.landing, {
    render(app) {
      MainService.resetTheme();
      app.innerHTML = `<div class="scroll landing">
        <div class="lp-title"><hr><span> Quality Mayora System </span><hr></div>
        <div class="lp-ver"><span style="width:20%"></span><div class="v">Ver. ${esc(MainService.currentVersionName)}</div>
          <button class="ibtn" data-inbox aria-label="Inbox">${icon('mail')}</button>
          <button class="ibtn" data-faq aria-label="FAQ">${icon('info')}</button></div>
        <img class="lp-hero" src="assets/isometric_delivery_box.gif" alt="">
        <div class="lp-mods">${MODS.map(([img, m]) => `<button data-mod="${esc(m)}"><img src="assets/${img}" alt=""><span>${esc(m)}</span></button>`).join('')}</div>
        <div class="helpdesk"><div class="grad">
          <b>Jam Operasional IT Helpdesk</b>
          <p>08:00 - 17:00 (Senin - Jumat)
12:00 - 13:00 (Istirahat)
08:00 - 14:00 (Sabtu)
*Kecuali Hari Libur Nasional</p>
          <p style="margin-bottom:5px">Contact Us Internal Extension 1700 (Headquarter) atau 17-1700 (Factory)</p>
          <div class="contacts">
            <button data-contact="Whatsapp"><img src="assets/whatsapp.png" alt="">Whatsapp</button>
            <button data-contact="Phone"><img src="assets/phone.png" alt="">Phone</button>
            <button data-contact="Email"><img src="assets/email.png" alt="">Email</button>
          </div></div></div>
      </div>`;
      /* loginMenu(module) */
      app.querySelectorAll('[data-mod]').forEach((b) => b.addEventListener('click', () => Router.go(Routes.login, { title: b.dataset.mod })));
      /* onCheckInbox(): token inbox kept after logout → straight to inbox */
      app.querySelector('[data-inbox]').addEventListener('click', () => {
        if (Session.get(SessionCode.tokenInbox, '')) Router.go(Routes.inbox);
        else Router.go(Routes.login, { title: 'Inbox' });
      });
      app.querySelector('[data-faq]').addEventListener('click', () => Router.go(Routes.faq));
      app.querySelectorAll('[data-contact]').forEach((b) => b.addEventListener('click', () => CSnackBar.show({ message: `${b.dataset.contact} IT Helpdesk tidak tersedia di preview.` })));
    },
  });
})();

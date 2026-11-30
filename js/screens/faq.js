/* FAQ — ports lib/modules/faq (faq_page.dart + FaqController.download) — PDFs are not shipped in the preview */
(function () {
  const { esc, icon } = U;
  const IMG = { Field: 'field.png', Panel: 'panel.png', Incoming: 'incoming.png', 'Finish Goods': 'finishgoods.png' };

  Router.register(Routes.faq, {
    render(app) {
      const mod = Session.get(SessionCode.theme, '');
      const groups = Object.keys(Seed.faq).filter((k) => !mod || k === mod);
      app.innerHTML = `${Header.bar({ title: 'FAQ', back: true })}
        <div class="scroll">${groups.map((g) => `
          <div class="faq-head"><img src="assets/${IMG[g]}" alt="">${esc(g)}</div>
          ${Seed.faq[g].map((t) => `<div class="faq-item" data-t="${esc(t)}"><span class="grow">${esc(t)}</span>${icon('arrow_forward_ios', 'sm')}</div>`).join('')}`).join('')}
        </div>`;
      Header.bind(app);
      app.querySelectorAll('[data-t]').forEach((el) => el.addEventListener('click', () => {
        CDialog.confirmation({
          content: `Anda ingin mengunduh ${el.dataset.t}?`,
          onClicked: (d) => { d.close(); CSnackBar.show({ message: 'Dokumen juklak tidak tersedia di preview.' }); },
        });
      }));
    },
  });
})();

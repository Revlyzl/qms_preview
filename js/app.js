/* App boot — ports lib/main.dart (GetMaterialApp + MainService init): seed the fake DB, render the demo
   accounts in the side panel, wire "Reset demo data" and start the router. */
(function () {
  const { esc } = U;

  function renderAccounts() {
    const el = document.getElementById('demoAccounts');
    el.innerHTML = `<b>Demo accounts</b> · password <code>demo</code>
      <table><tbody>${Seed.m_user.map((u) => `<tr><td><code>${esc(u.login)}</code></td><td>${esc(u.role)}</td><td>${esc(u.sees)}</td></tr>`).join('')}</tbody></table>`;
  }

  function bindReset() {
    document.getElementById('resetDemo').addEventListener('click', () => {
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

  /* Device back button in the phone frame + Escape = Android back */
  function bindDeviceBack() {
    document.getElementById('deviceBack').addEventListener('click', () => Router.deviceBack());
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      Router.deviceBack();
    });
  }

  DB.init();
  renderAccounts();
  bindReset();
  bindDeviceBack();
  Router.start();
})();

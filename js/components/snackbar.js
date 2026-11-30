/* CSnackBar — ports lib/core/widgets/snackbar/csnackbar.dart (GetSnackBar at the bottom, "Ok" main button).
   show(): stays until Ok (GetSnackBar without duration); showError(): auto-closes after `duration` ms (default 1000). */
(function () {
  const { esc, icon } = U;

  function host() {
    const phone = document.getElementById('phone');
    let el = phone.querySelector('.snack-host');
    if (!el) {
      el = document.createElement('div');
      el.className = 'snack-host';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      phone.appendChild(el);
    }
    return el;
  }

  let openCount = 0;

  function show({ title, message = '', ic = 'warning', duration = null, buttonText = 'Ok', red = false }) {
    const h = host();
    h.innerHTML = '';
    const el = document.createElement('div');
    el.className = `snack ${red ? 'red' : ''}`;
    el.innerHTML = `${icon(ic)}<div class="grow"><b>${esc(title)}</b><span>${esc(message)}</span></div><button class="txtbtn">${esc(buttonText)}</button>`;
    h.appendChild(el);
    openCount++;
    requestAnimationFrame(() => el.classList.add('in'));
    let gone = false;
    const close = () => {
      if (gone) return; gone = true; openCount--;
      el.classList.remove('in');
      setTimeout(() => el.remove(), 260);
    };
    el.querySelector('button').addEventListener('click', close);
    /* Persistent snackbars still clear after a while so the demo never gets stuck behind one */
    setTimeout(close, duration || 4500);
    return { close };
  }

  window.CSnackBar = {
    show: ({ title = 'Informasi', message, ic = 'warning', buttonText = 'Ok' } = {}) => show({ title, message, ic, buttonText }),
    showError: ({ title = 'Oops, terjadi kesalahan.. :(', message, duration = 1600 } = {}) => show({ title, message, duration }),
    /* Get.snackbar(...) used by the panelis login (red, bottom) */
    raw: ({ title, message, duration = 2000 }) => show({ title, message, duration, red: true }),
    isOpen: () => openCount > 0,
    closeAll() { const h = document.querySelector('#phone .snack-host'); if (h) h.innerHTML = ''; openCount = 0; },
  };
})();

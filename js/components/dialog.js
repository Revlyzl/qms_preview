/* CDialog — ports lib/core/widgets/dialog/cdialog.dart (+ buttonConfirmation / colorSelect from app_template.dart).
   Get.back() on a dialog = d.close(). Dialogs are appended to #phone. */
(function () {
  const { esc, icon } = U;
  const loadingStack = [];

  /* colorSelect(): Approve → green, Extract → blue, else sourcingRed */
  function btn(text, attr) {
    const cls = text === 'Approve' ? 'green' : text === 'Extract' ? 'blue' : '';
    return `<button class="cbtn ${cls} ${text.length > 9 ? 'wide' : ''}" ${attr}>${esc(text)}</button>`;
  }

  function mount(html, { dismissible = true, onClose } = {}) {
    const phone = document.getElementById('phone');
    const wrap = document.createElement('div');
    wrap.className = 'dlg-backdrop';
    wrap.innerHTML = html;
    phone.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('in'));
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      wrap.classList.remove('in');
      setTimeout(() => wrap.remove(), 160);
      if (onClose) onClose();
    };
    wrap._close = close; /* used by the device back button */
    if (dismissible) wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    const first = wrap.querySelector('input, textarea, select');
    if (first) setTimeout(() => first.focus(), 60);
    return { el: wrap, close };
  }

  const CDialog = {
    mount,
    btn,

    /* CDialog.info — barrierDismissible: false */
    info({ title = 'Information', content = '', buttonText = 'Ok', onClicked } = {}) {
      const d = mount(`<div class="dlg" role="alertdialog" aria-modal="true">
        <h3>${esc(title)}</h3><div class="dlg-body">${esc(content)}</div>
        <div class="dlg-actions">${btn(buttonText, 'data-ok')}</div></div>`, { dismissible: false });
      d.el.querySelector('[data-ok]').addEventListener('click', () => (onClicked ? onClicked(d) : d.close()));
      return d;
    },

    /* CDialog.confirmation — content + red content2 */
    confirmation({ title = 'Apakah anda yakin?', content = '', content2 = '', content2Color = '', onCancel, onClicked, onClose,
      negativeButtonText = 'Tidak', positiveButtonText = 'Ya' } = {}) {
      const d = mount(`<div class="dlg" role="alertdialog" aria-modal="true">
        <h3>${esc(title)}</h3>
        <div class="dlg-body"><span class="c1">${esc(content)}</span>${content2 ? ` <span class="c2" ${content2Color ? `style="color:${content2Color}"` : ''}>${esc(content2)}</span>` : ''}</div>
        <div class="dlg-actions">${btn(negativeButtonText, 'data-cancel')}${btn(positiveButtonText, 'data-ok')}</div></div>`, { onClose });
      d.el.querySelector('[data-cancel]').addEventListener('click', () => (onCancel ? onCancel(d) : d.close()));
      d.el.querySelector('[data-ok]').addEventListener('click', () => (onClicked ? onClicked(d) : d.close()));
      return d;
    },

    /* CDialog.inputNote — TextFormField with notes icon */
    inputNote({ title = 'Apakah anda yakin?', content = '', noteText = 'Input Notes', numeric = false, onCancel, onClicked,
      negativeButtonText = 'Tidak', positiveButtonText = 'Ya', value = '' } = {}) {
      const kb = numeric || ['nomor', 'total'].some((w) => content.includes(w));
      const d = mount(`<div class="dlg" role="dialog" aria-modal="true">
        <h3>${esc(title)}</h3>
        <div class="dlg-body" style="white-space:normal">
          <div style="white-space:pre-line">${esc(content)}</div>
          <div class="lf note-input" style="--primary:var(--seed)"><span class="pre" style="color:#757575">${icon('notes')}</span>
            <input data-note ${kb ? 'inputmode="decimal"' : ''} placeholder=" " value="${esc(value)}"><label>${esc(noteText)}</label></div>
        </div>
        <div class="dlg-actions">${btn(negativeButtonText, 'data-cancel')}${btn(positiveButtonText, 'data-ok')}</div></div>`);
      const input = d.el.querySelector('[data-note]');
      d.value = () => input.value;
      d.el.querySelector('[data-cancel]').addEventListener('click', () => (onCancel ? onCancel(d) : d.close()));
      d.el.querySelector('[data-ok]').addEventListener('click', () => onClicked && onClicked(input.value, d));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') d.el.querySelector('[data-ok]').click(); });
      return d;
    },

    /* CDialog.inputMultiTask — two fields (NIK / Nama Lengkap) */
    inputMultiTask({ title = 'Apakah anda yakin?', content = '', startText = 'Start', endText = 'End', onCancel, onClicked,
      negativeButtonText = 'Tidak', positiveButtonText = 'Ya' } = {}) {
      const d = mount(`<div class="dlg" role="dialog" aria-modal="true">
        <h3>${esc(title)}</h3>
        <div class="dlg-body" style="white-space:normal;padding-top:12px">
          <div>${esc(content)}</div>
          <div class="lf" style="margin-top:10px;--primary:var(--seed)"><span class="pre" style="color:#757575">${icon('notes')}</span><input data-a placeholder=" "><label>${esc(startText)}</label></div>
          <div class="lf" style="margin-top:20px;--primary:var(--seed)"><span class="pre" style="color:#757575">${icon('notes')}</span><input data-b placeholder=" "><label>${esc(endText)}</label></div>
        </div>
        <div class="dlg-actions">${btn(negativeButtonText, 'data-cancel')}${btn(positiveButtonText, 'data-ok')}</div></div>`, { dismissible: false });
      const a = d.el.querySelector('[data-a]'); const b = d.el.querySelector('[data-b]');
      d.el.querySelector('[data-cancel]').addEventListener('click', () => (onCancel ? onCancel(d) : d.close()));
      d.el.querySelector('[data-ok]').addEventListener('click', () => onClicked && onClicked(a.value, b.value, d));
      return d;
    },

    /* CDialog.inputNoteMulti — one dialog that steps through items (Previous / Next n/N / Continue) */
    inputNoteMulti({ steps, content = 'Masukkan total pengecekan', noteText = 'Input Notes', onDone }) {
      let idx = 0;
      const values = {};
      const d = mount(`<div class="dlg" role="dialog" aria-modal="true">
        <h3 data-title></h3>
        <div class="dlg-body" style="white-space:normal">
          <div>${esc(content)}</div>
          <div class="lf note-input" style="--primary:var(--seed)"><span class="pre" style="color:#757575">${icon('notes')}</span><input data-note inputmode="numeric" placeholder=" "><label>${esc(noteText)}</label></div>
        </div>
        <div class="dlg-actions">${btn('Previous', 'data-prev')}<button class="cbtn wide" data-next></button></div></div>`, { dismissible: false });
      const t = d.el.querySelector('[data-title]'); const input = d.el.querySelector('[data-note]'); const next = d.el.querySelector('[data-next]');
      const paint = () => {
        t.textContent = `${idx + 1}. ${steps[idx]}`;
        next.textContent = idx === steps.length - 1 ? 'Continue' : `Next ${idx + 1}/${steps.length}`;
        input.value = values[idx] || '';
        input.focus();
      };
      d.el.querySelector('[data-prev]').addEventListener('click', () => { if (idx > 0) { delete values[idx]; idx--; paint(); } });
      next.addEventListener('click', () => {
        const v = input.value.trim();
        if (!v) { CSnackBar.show({ message: 'Data tidak boleh kosong' }); return; }
        if (!/^\d+(\.\d+)?$/.test(v)) { CSnackBar.show({ message: 'Data harus berupa angka' }); return; }
        values[idx] = v;
        if (idx === steps.length - 1) { d.close(); onDone(steps.map((_, i) => +values[i])); return; }
        idx++; paint();
      });
      paint();
      return d;
    },

    /* CDialog.loading — CircularProgressIndicator, barrierDismissible: false */
    loading() {
      const d = mount('<div class="dlg dlg-loading" aria-label="Loading"><span class="spinner"></span></div>', { dismissible: false });
      loadingStack.push(d);
      return d;
    },
    closeLoading() { const d = loadingStack.pop(); if (d) d.close(); },

    /* CDialog.notes — "P A S S" reason notes */
    notes({ content = '' }) {
      const d = mount(`<div class="dlg" role="dialog" aria-modal="true">
        <h3 class="row" style="gap:8px"><span style="flex:1;height:1px;background:#9E9E9E"></span><span class="spaced" style="color:var(--primary);font-size:16px">P A S S</span></h3>
        <div class="dlg-body" style="color:#000"><b>Reason Notes</b>\n\n${esc(content)}</div>
        <div class="dlg-actions">${btn('Close', 'data-ok')}</div></div>`);
      d.el.querySelector('[data-ok]').addEventListener('click', d.close);
      return d;
    },

    /* CDialog.showQR — QR image is replaced by a placeholder in the preview */
    showQR(link) {
      const d = mount(`<div class="dlg" role="dialog" aria-modal="true" style="max-width:260px">
        <div class="dlg-body tc" style="padding-top:24px;color:#000">
          <div class="center" style="height:170px">${icon('qr_code_2', '')}</div>
          <button class="row" data-copy style="margin:10px auto 0;gap:4px;background:none;border:0;color:var(--panel-purple);font-weight:600">Copy Link ${icon('copy')}</button>
        </div></div>`);
      d.el.querySelector('.center .ms').style.cssText = 'font-size:170px;color:#222';
      d.el.querySelector('[data-copy]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(link); } catch (_) { /* ignore */ }
        CSnackBar.show({ message: 'Link disalin: ' + link });
      });
      return d;
    },

    custom(html, opts) { return mount(html, opts); },
  };

  window.CDialog = CDialog;
})();

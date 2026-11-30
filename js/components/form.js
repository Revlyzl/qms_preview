/* Form fields — ports lib/core/widgets/form/{layout_form,type_1..type_11}.dart and the
   ActivityDetailType1..11 widgets (menu_activity_detail/views). Input types follow input_docs.md:
   1 Number · 2 Text · 3 Checkbox · 4 Checkbox+Text · 5 Photo · 6 Photo+Text · 7 Photo+Checkbox+Text
   9 Date · 10 Time · 11 Dropdown. Answers are plain objects { v, c, p, oos, touched }. */
(function () {
  const { esc, icon } = U;

  const num = (x) => (x === undefined || x === null || x === '' ? -1 : Number(x));

  /* ActivityDetailType1 / FormType1 validator → returns '' | 'Out of Standards' | '<title> Required' */
  function check1(q, a) {
    const min = num(q.min); const max = num(q.max);
    const raw = String(a.v ?? '').trim();
    if (!raw) { a.oos = false; return a.touched && q.required ? `${q.title} Required` : ''; }
    const v = Number(raw.replace(',', '.'));
    if (isNaN(v)) { a.oos = false; return ''; }
    if (min === -1 && max === -1) { a.oos = false; return ''; }
    if (min !== max && (v < min || v > max)) { a.oos = true; return 'Out of Standards'; }
    if (min === max && v !== min) { a.oos = true; return 'Out of Standards'; }
    a.oos = false; return '';
  }

  /* handleCheckbox(): checked == min → out of standard */
  function checkBox(q, a) {
    const min = num(q.min); const max = num(q.max);
    const c = a.c ? 1 : 0;
    if (min === -1 && max === -1) a.oos = false;
    else if (c === Math.trunc(min)) a.oos = true;
    else if (c === Math.trunc(max)) a.oos = false;
  }

  function cbxColor(module) {
    if (module === 'Incoming') return 'var(--gold)';
    if (module === 'Finish Goods') return 'var(--primary)';
    return 'var(--seed)';
  }

  function photoHtml(i, a, ro, module) {
    const border = module === 'Incoming' ? 'var(--gold)' : module === 'Finish Goods' ? 'var(--primary)' : module === 'Field' ? '#448AFF' : '#9E9E9E';
    if (ro) {
      return a.p ? `<div class="photo-box" style="--photo-border:${border}"><img src="${a.p}" alt="Foto"></div>`
        : `<div class="center" style="margin-top:10px;width:100%">${icon('no_photography')}</div>`;
    }
    return `<div class="photo-row" style="justify-content:${module === 'Field' ? 'center' : 'flex-start'};margin:${module === 'Field' ? 0 : '10px 0'}">
      <div class="photo-box" style="--photo-border:${border}" data-photo="${i}" role="button" aria-label="Add photo">${a.p ? `<img src="${a.p}" alt="Foto">` : icon('add_a_photo', '')}</div>
      ${a.p ? `<button class="photo-clear" data-clear="${i}" aria-label="Remove photo">${icon('clear')}</button>` : ''}</div>`;
  }

  /* The control part of a row (without label) */
  function control(q, i, a, { preview = false, module = 'Field' } = {}) {
    const ro = preview || q.readonly;
    const t = String(q.type);
    const cbx = `<input type="checkbox" class="cbx" style="--cbx:${cbxColor(module)}" data-cb="${i}" ${a.c ? 'checked' : ''} ${ro ? 'disabled' : ''} aria-label="${esc(q.title)}">`;
    const txt = (extra = '') => `<div class="tf" style="padding-top:0;flex:1"><input data-t="${i}" value="${esc(a.v ?? '')}" ${ro ? 'readonly' : ''} ${extra} aria-label="${esc(q.title)}"></div>`;
    switch (t) {
      case '1': {
        const err = check1(q, a);
        const red = a.oosStyle ? 'style="color:var(--primary);font-weight:600"' : '';
        return `<div class="tf ${err ? 'err' : ''}" style="padding-top:0"><input data-t="${i}" data-num inputmode="decimal" value="${esc(a.v ?? '')}" ${ro ? 'readonly' : ''} ${red} aria-label="${esc(q.title)}"><div class="err-msg" data-err="${i}" ${err ? '' : 'hidden'}>${esc(err)}</div></div>`;
      }
      case '2': return txt();
      case '3': return `<div class="row">${ro && module === 'Field' ? (a.c ? `<span style="color:#2196F3">${icon('check_box', 'fill')}</span>` : icon('check_box_outline_blank')) : cbx}</div>`;
      case '4': return `<div class="row" style="gap:6px">${ro && module === 'Field' ? (a.c ? `<span style="color:#2196F3">${icon('check_box', 'fill')}</span>` : icon('check_box_outline_blank')) : cbx}${txt()}</div>`;
      case '5': return photoHtml(i, a, ro, module);
      case '6': return `${photoHtml(i, a, ro, module)}<div style="margin-top:6px">${txt()}</div>`;
      case '7': return `${photoHtml(i, a, ro, module)}<div class="row" style="gap:6px;margin-top:6px">${cbx}${txt()}</div>`;
      case '9': return `<div class="tf has-suffix pick" style="padding-top:0"><input data-date="${i}" readonly value="${esc(a.v ?? '')}" aria-label="${esc(q.title)}"><span class="suffix">${icon('calendar_month', 'sm')}</span></div>`;
      case '10': return `<div class="tf has-suffix pick" style="padding-top:0"><input data-time="${i}" readonly value="${esc(a.v ?? '')}" aria-label="${esc(q.title)}"><span class="suffix">${icon('access_time', 'sm')}</span></div>`;
      case '11': {
        const opts = String(q.options || '').split(',').filter(Boolean);
        if (!a.v && opts.length) a.v = opts[0];
        if (ro) return `<div class="tf" style="padding-top:0"><input readonly value="${esc(a.v)}" style="color:rgba(0,0,0,.38)"></div>`;
        return `<div class="tf" style="padding-top:0"><select data-s="${i}" aria-label="${esc(q.title)}">${opts.map((o) => `<option ${o === a.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
      }
      default: return `<span style="color:var(--primary)">Expired. Task Belum Diperbarui.</span>`;
    }
  }

  const Form = {
    check1,
    control,
    newAnswer(q) { return { v: '', c: false, p: '', oos: false, touched: false }; },

    /* LayoutForm.formLayout: label (25%) · " : " · control */
    row(q, i, a, opts = {}) {
      const w = opts.labelW || '25%';
      const stacked = opts.stackPhoto && ['6', '7'].includes(String(q.type));
      if (stacked) {
        return `<div style="padding:10px 8px 5px"><div class="row"><div style="width:${w}">${esc(q.title)}</div><div> : </div></div><div style="margin-top:5px">${control(q, i, a, opts)}</div></div>`;
      }
      return `<div class="row" style="padding:0 8px 5px;align-items:center;min-height:40px"><div style="width:${w};flex-shrink:0">${esc(q.title)}</div><div style="color:#000;margin-right:${opts.gap ?? 10}px"> : </div><div class="grow">${control(q, i, a, opts)}</div></div>`;
    },

    /* Wire the inputs rendered by row()/control(). onChange(i) is called after each change. */
    bind(root, qs, answers, { module = 'Field', onChange, rerender } = {}) {
      const ch = (i) => onChange && onChange(i);
      root.querySelectorAll('[data-t]').forEach((el) => {
        const i = +el.dataset.t;
        el.addEventListener('input', () => {
          if (el.hasAttribute('data-num')) {
            let v = el.value.replace(/[^\d.,]/g, '').replace(',', '.');
            const m = v.match(/^\d+\.?\d{0,2}/); v = m ? m[0] : '';
            if (v !== el.value) el.value = v;
          }
          answers[i].v = el.value; answers[i].touched = true;
          if (String(qs[i].type) === '1') {
            const err = check1(qs[i], answers[i]);
            const box = root.querySelector(`[data-err="${i}"]`);
            if (box) { box.textContent = err; box.hidden = !err; box.parentElement.classList.toggle('err', !!err); }
          }
          ch(i);
        });
      });
      root.querySelectorAll('[data-cb]').forEach((el) => el.addEventListener('change', () => {
        const i = +el.dataset.cb; answers[i].c = el.checked; checkBox(qs[i], answers[i]); ch(i);
      }));
      root.querySelectorAll('[data-s]').forEach((el) => el.addEventListener('change', () => { answers[+el.dataset.s].v = el.value; ch(+el.dataset.s); }));
      root.querySelectorAll('[data-date]').forEach((el) => el.addEventListener('click', async () => {
        const i = +el.dataset.date; const v = await Picker.ask({ title: qs[i].title, type: 'date', value: answers[i].v });
        if (v) { answers[i].v = v; el.value = v; ch(i); }
      }));
      root.querySelectorAll('[data-time]').forEach((el) => el.addEventListener('click', async () => {
        const i = +el.dataset.time; const v = await Picker.ask({ title: qs[i].title, type: 'time', value: answers[i].v || U.hm() });
        if (v) { answers[i].v = v; el.value = v; ch(i); }
      }));
      root.querySelectorAll('[data-photo]').forEach((el) => el.addEventListener('click', async () => {
        const i = +el.dataset.photo; const p = await Form.pickPhoto();
        if (p) { answers[i].p = p; ch(i); if (rerender) rerender(); }
      }));
      root.querySelectorAll('[data-clear]').forEach((el) => el.addEventListener('click', () => {
        answers[+el.dataset.clear].p = ''; ch(+el.dataset.clear); if (rerender) rerender();
      }));
    },

    /* pickPhoto(): "Pick Image" dialog with Camera / Gallery → small JPEG data URL */
    pickPhoto() {
      return new Promise((resolve) => {
        let done = false;
        const finish = (v) => { if (!done) { done = true; resolve(v); } };
        const d = CDialog.mount(`<div class="dlg" role="dialog" aria-modal="true"><h3 class="tc">Pick Image</h3>
          <div class="dlg-body row" style="justify-content:space-between;white-space:normal;gap:10px">
            <button class="ebtn" data-src="camera">${icon('photo_camera')}Camera</button>
            <button class="ebtn" data-src="gallery">${icon('image')}Gallery</button></div></div>`, { onClose: () => setTimeout(() => finish(null), 400) });
        d.el.querySelectorAll('[data-src]').forEach((b) => b.addEventListener('click', () => {
          const inp = document.createElement('input');
          inp.type = 'file'; inp.accept = 'image/*';
          if (b.dataset.src === 'camera') inp.setAttribute('capture', 'environment');
          inp.addEventListener('change', () => {
            const f = inp.files && inp.files[0];
            if (!f) { finish(null); return; }
            const r = new FileReader();
            r.onload = () => {
              const img = new Image();
              img.onload = () => {
                const s = Math.min(1, 360 / Math.max(img.width, img.height));
                const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                finish(c.toDataURL('image/jpeg', 0.6));
              };
              img.onerror = () => finish(null);
              img.src = r.result;
            };
            r.readAsDataURL(f);
          });
          done = false;
          d.close();
          setTimeout(() => inp.click(), 0);
        }));
      });
    },
  };

  window.Form = Form;
})();

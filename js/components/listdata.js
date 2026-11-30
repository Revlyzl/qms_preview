/* ListData / BaseList — ports lib/core/widgets/listdata (Routes.listdatamulti + Routes.baselist).
   Full-screen pickers shown as overlays inside the phone; they resolve a Promise instead of Get.back(result). */
(function () {
  const { esc, icon } = U;

  function overlay(html) {
    const phone = document.getElementById('phone');
    const el = document.createElement('div');
    el.className = 'overlay';
    el.innerHTML = html;
    phone.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    return {
      el,
      close() { el.classList.remove('in'); setTimeout(() => el.remove(), 200); },
    };
  }

  const ListData = {
    /* titles: ['Line','Product'], dataMulti: [[{code,value}], [{code,value,reff}]], multiSelect, selected: [values] */
    open({ titles, dataMulti, multiSelect = true, selected = [] }) {
      return new Promise((resolve) => {
        const deep = dataMulti.length;
        let level = 1;
        let ref = '';
        let query = '';
        const sel = new Set(selected);
        const ov = overlay(`
          <header class="appbar"><div class="appbar-row">
            <button class="ibtn" data-x aria-label="Back">${icon('arrow_back')}</button>
            <div class="appbar-title" data-title></div>
            <div class="appbar-actions" data-acts></div></div></header>
          <div style="padding:10px"><div class="ofwrap">${icon('search')}<input class="of round" data-q placeholder="Search" aria-label="Search"></div></div>
          <div class="scroll" data-list></div>`);
        const $ = (s) => ov.el.querySelector(s);
        const last = () => dataMulti[deep - 1];
        const countFor = (code) => last().filter((m) => m.reff === code && sel.has(m.value)).length;

        function items() {
          const q = query.toUpperCase();
          return dataMulti[level - 1].filter((m) => (level === 1 || !ref || m.reff === ref)
            && (!q || String(m.code).toUpperCase().includes(q) || String(m.value).toUpperCase().includes(q)));
        }
        function paint() {
          $('[data-title]').textContent = 'Choose ' + titles[level - 1];
          const acts = $('[data-acts]');
          if (sel.size > 0) acts.innerHTML = '<button class="txtbtn" style="color:#fff" data-done>DONE</button>';
          else if (level === deep && multiSelect) acts.innerHTML = '<button class="txtbtn" style="color:#fff" data-all>SELECT ALL</button>';
          else acts.innerHTML = '';
          const list = items();
          $('[data-list]').innerHTML = list.length ? list.map((m, i) => level < deep
            ? `<div class="ltile" data-i="${i}" style="border-bottom:1px solid rgba(0,0,0,.12)"><div class="grow"><div style="font-size:16px">(${esc(m.code)}) ${esc(m.value)}</div>${countFor(m.code) > 0 ? `<div style="color:var(--success);font-size:14px">${countFor(m.code)} item(s)</div>` : ''}</div><span class="trail">${icon('arrow_forward_ios', 'sm')}</span></div>`
            : `<label class="ltile" style="border-bottom:1px solid rgba(0,0,0,.12)"><span class="grow" style="font-size:16px">(${esc(m.code)}) ${esc(m.value)}</span><input type="checkbox" class="cbx" data-c="${i}" ${sel.has(m.value) ? 'checked' : ''}></label>`).join('')
            : '<div class="ltile"><span class="grow" style="font-size:16px">-</span></div>';
          ov.el.querySelectorAll('[data-i]').forEach((row) => row.addEventListener('click', () => {
            ref = list[+row.dataset.i].code; level++; query = ''; $('[data-q]').value = ''; paint();
          }));
          ov.el.querySelectorAll('[data-c]').forEach((c) => c.addEventListener('change', () => {
            const v = list[+c.dataset.c].value;
            if (!multiSelect) { sel.clear(); if (c.checked) sel.add(v); } else if (c.checked) sel.add(v); else sel.delete(v);
            paint();
          }));
          const done = $('[data-done]'); if (done) done.addEventListener('click', back);
          const all = $('[data-all]'); if (all) all.addEventListener('click', () => { list.forEach((m) => sel.add(m.value)); paint(); });
        }
        function back() {
          if (level === 1) {
            ov.close();
            resolve(last().filter((m) => sel.has(m.value)));
          } else { level--; ref = ''; query = ''; $('[data-q]').value = ''; paint(); }
        }
        $('[data-x]').addEventListener('click', back);
        $('[data-q]').addEventListener('input', (e) => { query = e.target.value; paint(); });
        paint();
      });
    },

    /* BaseList: tap an item to return it (panel register Line / Shift / Product / Group) */
    pick({ title, data }) {
      return new Promise((resolve) => {
        let query = '';
        const ov = overlay(`
          <header class="appbar"><div class="appbar-row">
            <button class="ibtn" data-x aria-label="Back">${icon('arrow_back')}</button>
            <div class="appbar-title">Choose ${esc(title)}</div></div></header>
          <div style="padding:10px"><div class="ofwrap">${icon('search')}<input class="of round" data-q placeholder="Search" aria-label="Search"></div></div>
          <div class="scroll" data-list></div>`);
        const $ = (s) => ov.el.querySelector(s);
        function paint() {
          const q = query.toUpperCase();
          const list = data.filter((m) => !q || m.code.toUpperCase().includes(q) || m.name.toUpperCase().includes(q));
          $('[data-list]').innerHTML = list.map((m, i) => `<div class="ltile" data-i="${i}" style="border-bottom:1px solid rgba(0,0,0,.12)"><span class="grow" style="font-size:16px">(${esc(m.code)}) ${esc(m.name)}</span></div>`).join('') || '<div class="ltile muted">-</div>';
          ov.el.querySelectorAll('[data-i]').forEach((r) => r.addEventListener('click', () => { ov.close(); resolve(list[+r.dataset.i]); }));
        }
        $('[data-x]').addEventListener('click', () => { ov.close(); resolve(null); });
        $('[data-q]').addEventListener('input', (e) => { query = e.target.value; paint(); });
        paint();
      });
    },
  };

  /* End drawer (Scaffold.endDrawer) + PopupMenuButton */
  const Drawer = {
    open(html, { onClose } = {}) {
      const phone = document.getElementById('phone');
      const back = document.createElement('div');
      back.className = 'drawer-back';
      back.innerHTML = `<aside class="drawer">${html}</aside>`;
      phone.appendChild(back);
      requestAnimationFrame(() => back.classList.add('in'));
      const close = () => { back.classList.remove('in'); setTimeout(() => back.remove(), 220); if (onClose) onClose(); };
      back.addEventListener('click', (e) => { if (e.target === back) close(); });
      return { el: back.querySelector('.drawer'), close };
    },
    menu(anchor, items, onSelect) {
      const phone = document.getElementById('phone');
      const pr = phone.getBoundingClientRect(); const ar = anchor.getBoundingClientRect();
      const back = document.createElement('div'); back.className = 'menu-back';
      const pop = document.createElement('div'); pop.className = 'menu-pop'; pop.setAttribute('role', 'menu');
      pop.innerHTML = items.map((it, i) => `<button role="menuitem" data-i="${i}">${it}</button>`).join('');
      phone.appendChild(back); phone.appendChild(pop);
      const top = ar.top - pr.top; const right = pr.right - ar.right;
      pop.style.top = Math.max(8, top) + 'px'; pop.style.right = Math.max(8, right - 8) + 'px';
      const close = () => { back.remove(); pop.remove(); };
      back.addEventListener('click', close);
      pop.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { close(); onSelect(+b.dataset.i); }));
    },
  };

  /* Native date / time pickers wrapped in a dialog (showDatePicker / showTimePicker / showDateRangePicker) */
  const Picker = {
    ask({ title, type, value = '', min = '', max = '' }) {
      return new Promise((resolve) => {
        const d = CDialog.mount(`<div class="dlg" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>
          <div class="dlg-body" style="white-space:normal"><input class="of" type="${type}" data-v value="${esc(value)}" ${min ? `min="${esc(min)}"` : ''} ${max ? `max="${esc(max)}"` : ''}></div>
          <div class="dlg-actions"><button class="txtbtn" data-c>CANCEL</button><button class="txtbtn" data-o>OK</button></div></div>`, { onClose: () => resolve(null) });
        const v = d.el.querySelector('[data-v]');
        d.el.querySelector('[data-c]').addEventListener('click', d.close);
        d.el.querySelector('[data-o]').addEventListener('click', () => { const x = v.value; resolve(x || null); d.close(); });
        try { setTimeout(() => v.showPicker && v.showPicker(), 80); } catch (_) { /* not allowed */ }
      });
    },
    range({ start, end, max }) {
      return new Promise((resolve) => {
        const d = CDialog.mount(`<div class="dlg" role="dialog" aria-modal="true"><h3>Select range</h3>
          <div class="dlg-body" style="white-space:normal"><div class="muted" style="font-size:12px">Start date</div><input class="of" type="date" data-s value="${esc(start)}" max="${esc(max)}" min="2024-01-01">
          <div class="muted" style="font-size:12px;margin-top:12px">End date</div><input class="of" type="date" data-e value="${esc(end)}" max="${esc(max)}" min="2024-01-01"></div>
          <div class="dlg-actions"><button class="txtbtn" data-c>CANCEL</button><button class="txtbtn" data-o>SAVE</button></div></div>`, { onClose: () => resolve(null) });
        d.el.querySelector('[data-c]').addEventListener('click', d.close);
        d.el.querySelector('[data-o]').addEventListener('click', () => {
          const s = d.el.querySelector('[data-s]').value; const e = d.el.querySelector('[data-e]').value;
          resolve(s && e ? (s <= e ? { start: s, end: e } : { start: e, end: s }) : null);
          d.close();
        });
      });
    },
  };

  window.ListData = ListData;
  window.Drawer = Drawer;
  window.Picker = Picker;
})();

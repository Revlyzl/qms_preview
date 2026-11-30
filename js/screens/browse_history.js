/* Browse History — ports lib/modules/browse_history (BrowseHistoryController, filter endDrawer, history cards with Show More / Show Less) */
(function () {
  const { esc, icon } = U;

  function fields(type, h) {
    const mat = (s) => String(s || '').split(';').join('\n');
    if (type === 'Field') {
      return [['Name', h.username], ['Date / Shift', `${U.fmtDate(h.date_.slice(0, 10))} / ${h.shiftcode}`, h.type === 'B' ? ' <span class="emblem">Backdated</span>' : ''], ['Start', h.starttime], ['End', h.finishtime],
        ['Verified by', h.verifiedby || '-'], ['Version', h.version], ['Reff', U.formatDocno(h.reff)], ['Module', mat(h.module)]];
    }
    if (type === 'Panel') {
      return [['Preparator', h.username], ['Date', U.fmtDate(h.date_)], ['Finish', h.finishtime], ['Version', h.version], ['Verified by', h.verifiedby || '-'], ['Reff', U.formatDocno(h.reff)], ['Product', mat(h.product)]];
    }
    const rej = h.is_reject === 'true';
    return [['Docno', U.formatDocno(h.docno)], ['Entry Date', h.end_check], [type === 'Incoming' ? 'No. PO' : 'No. SPE', type === 'Incoming' ? h.no_po : h.no_spe], ['Truck', h.license_no],
      ['QC', h.qc], ['Version', h.version], ['Status', rej ? 'REJECTED' : 'APPROVED', '', rej ? 'var(--primary)' : 'var(--success)'], ['Material', mat(h.material)]];
  }

  Router.register(Routes.browse, {
    render(app, args) {
      const type = args.type || 'Field';
      MainService.setTheme(type);
      const today = U.ymd();
      const f = args.filter || { q: '', start: U.ymd(U.addDays(new Date(), -30)), end: today, mat: 'All', status: 'All' };
      const open = args.open || {};
      const statuses = ['Incoming', 'Finish Goods'].includes(type) ? ['All', 'Approved', 'Rejected'] : ['All', 'Unverified Only'];

      app.innerHTML = `${Header.bar({ title: `Browse History ${type}`, back: true, actions: `<button class="ibtn" data-filter aria-label="Filter">${icon('menu')}</button>` })}
        <div class="scroll" data-list style="padding:6px 0 10px"><div class="loading-fill" style="padding:40px"><span class="spinner"></span></div></div>`;
      Header.bind(app);

      const load = () => DB.lag(300, 500).then(() => {
        const box = app.querySelector('[data-list]'); if (!box) return;
        const list = DB.history(type).filter((h) => {
          const d = String(h.date_ || h.end_check || '').slice(0, 10);
          if (d < f.start || d > f.end) return false;
          if (f.q && !JSON.stringify(h).toUpperCase().includes(f.q.toUpperCase())) return false;
          if (type === 'Incoming' && f.mat !== 'All' && h.materialType !== f.mat) return false;
          if (f.status === 'Approved' && h.is_reject !== 'false') return false;
          if (f.status === 'Rejected' && h.is_reject !== 'true') return false;
          if (f.status === 'Unverified Only' && h.verifiedby) return false;
          return true;
        });
        box.innerHTML = list.length ? list.map((h, i) => {
          const fs = fields(type, h); const more = !!open[i];
          return `<div class="card bh-card">
            <div class="pl">${icon('double_arrow')}<span>(${esc(h.plant_code)}) ${esc(h.plant_name)}</span></div>
            ${(more ? fs : fs.slice(0, 4)).map(([k, v, em, c]) => U.kv(k, v, { w: '30%', emblem: em || '', color: c || '' })).join('')}
            <button class="bh-more" data-more="${i}">${more ? 'Show Less' : 'Show More'}</button></div>`;
        }).join('') : '<div class="empty">No History</div>';
        box.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => {
          open[b.dataset.more] = !open[b.dataset.more]; Router.setArgs({ ...args, filter: f, open }); load();
        }));
      });
      load();

      app.querySelector('[data-filter]').addEventListener('click', () => {
        const t = { ...f };
        const radios = (name, opts, cur) => opts.map((o) => `<label class="rtile" style="padding:6px 0"><input type="radio" class="rdo" name="${name}" value="${esc(o)}" ${o === cur ? 'checked' : ''}>${esc(o)}</label>`).join('');
        const dr = Drawer.open(`<div class="drawer-head">Filter</div><div class="scroll">
          <div class="drawer-sec"><h4>Filter By Keyword</h4><input class="of" data-q placeholder="Cari..." value="${esc(t.q)}"></div>
          <div class="drawer-sec"><h4>Filter By Date</h4><div class="of pick" data-range role="button" tabindex="0">${esc(U.fmtDate(t.start))} - ${esc(U.fmtDate(t.end))}</div></div>
          ${type === 'Incoming' ? `<div class="drawer-sec"><h4>Filter By Material Type</h4>${radios('mat', ['All', 'RM', 'PM', 'LAB'], t.mat)}</div>` : ''}
          <div class="drawer-sec"><h4>Filter By Status</h4>${radios('status', statuses, t.status)}</div>
          <div class="drawer-sec"><button class="ebtn block" data-go>Filter</button></div></div>`);
        dr.el.querySelector('[data-range]').addEventListener('click', async (e) => {
          const r = await Picker.range({ start: t.start, end: t.end, max: today });
          if (r) { t.start = r.start; t.end = r.end; e.target.textContent = `${U.fmtDate(t.start)} - ${U.fmtDate(t.end)}`; }
        });
        dr.el.querySelector('[data-go]').addEventListener('click', () => {
          t.q = dr.el.querySelector('[data-q]').value.trim();
          const m = dr.el.querySelector('input[name="mat"]:checked'); if (m) t.mat = m.value;
          const s = dr.el.querySelector('input[name="status"]:checked'); if (s) t.status = s.value;
          Object.assign(f, t); Router.setArgs({ ...args, filter: f, open: {} }); dr.close(); Router.refresh();
        });
      });
    },
  });
})();

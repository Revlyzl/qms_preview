/* Summary / Finished / Revision — ports lib/modules/field/pages/menu_finished (FinishedController, CardList3,
   finished_end_shift.dart) and menu_incident + menu_incident_detail (Incident List, Create/Edit/Preview Incident). */
(function () {
  const { esc, icon } = U;

  const TABS = {
    End: ['Finished', 'Revision 1', 'Revision 2', 'Incident', 'Missed'],
    Finished: ['Finished', 'Revision 1', 'Revision 2', 'Incident'],
    Revision: ['Revision 1', 'Revision 2'],
  };
  const TITLE = { End: 'Summary / End Shift', Finished: 'Finished Task', Revision: 'Revision Task' };

  function rows(mode, tab, s) {
    const ts = s.tasks;
    const r = [];
    if (mode === 'Revision') {
      const n = tab === 'Revision 1' ? 1 : 2;
      ts.filter((t) => FieldStore.toRevision(t, n)).forEach((t) => r.push({ t, kind: 'toRev', rev: n }));
      return r;
    }
    if (tab === 'Finished') ts.filter((t) => t.status === 'submitted' || t.status === 'pass').forEach((t) => r.push({ t, kind: t.status === 'pass' ? 'pass' : 'ok', rev: 0 }));
    if (tab === 'Revision 1') ts.filter((t) => (t.revisions || []).length >= 1).forEach((t) => r.push({ t, kind: 'ok', rev: 1 }));
    if (tab === 'Revision 2') ts.filter((t) => (t.revisions || []).length >= 2).forEach((t) => r.push({ t, kind: 'ok', rev: 2 }));
    if (tab === 'Incident') ts.filter((t) => t.status === 'incident').forEach((t) => r.push({ t, kind: 'incident', rev: 0 }));
    if (tab === 'Missed') ts.filter((t) => !t.status && t.multitask !== '1').forEach((t) => r.push({ t, kind: 'missed', rev: 0 }));
    return r;
  }

  const LABEL = { pass: ['P A S S', 'var(--primary)'], incident: ['I N C I D E N T', 'var(--orange)'], missed: ['M I S S E D', '#9E9E9E'] };

  function card(row, s) {
    const { t, kind, rev } = row;
    const rec = rev && kind !== 'toRev' ? t.revisions[rev - 1] : t;
    const border = { pass: 'var(--primary)', incident: 'var(--orange)', missed: '#9E9E9E' }[kind] || 'var(--success)';
    const lb = LABEL[kind];
    return `<div class="leftbar sum-card tap" style="border-left-color:${border}" data-id="${t.id}" data-kind="${kind}" data-rev="${rev}">
      ${lb ? `<div class="lbl"><span class="spaced" style="color:${lb[1]};font-size:13px">${lb[0]}</span><hr></div>` : ''}
      ${U.kv('Docno', rec.docno ? U.formatDocno(rec.docno) : '-', { w: '35%' })}
      ${U.kv('Product / Module', `${t.line} - ${t.type}`, { w: '35%' })}
      ${U.kv('Task', `(${t.taskcode} #${t.id}) ${t.activity}`, { w: '35%' })}
      ${U.kv('Shift / Time', `${s.shift.shiftcode} / ${t.starttime} - ${t.endtime}`, { w: '35%' })}
    </div>`;
  }

  Router.register(Routes.finished, {
    render(app, args) {
      const s = FieldStore.get();
      if (!s) { Router.offAll(Routes.landing); return; }
      const mode = args.pagename || 'Finished';
      const tabs = TABS[mode];
      let tab = args.tab || 0; let q = ''; let searching = false; let fabOpen = false;

      const head = () => Header.bar({
        back: true,
        titleHtml: searching ? '<input data-search placeholder="Search Summary" aria-label="Search Summary" style="width:100%;background:none;border:0;outline:0;color:#fff;font-size:18px">' : esc(TITLE[mode]),
        actions: mode === 'End' ? `<button class="ibtn" data-sbtn aria-label="Search">${icon(searching ? 'close' : 'search')}</button>` : '',
        tabs, activeTab: tab, scrollableTabs: mode === 'End',
      });

      function shell() {
        app.innerHTML = `${head()}<div class="scroll" data-list style="padding:6px 0 90px"></div>${mode === 'End' ? '<div class="fab-stack" data-fab></div>' : ''}`;
        Header.bind(app, { onTab: (i) => { tab = i; Router.setArgs({ ...args, tab }); list(); } });
        const sb = app.querySelector('[data-sbtn]');
        if (sb) sb.addEventListener('click', () => { searching = !searching; q = ''; shell(); const i = app.querySelector('[data-search]'); if (i) i.focus(); });
        const si = app.querySelector('[data-search]');
        if (si) si.addEventListener('input', () => { q = si.value; list(); });
        fab(); list();
      }

      function list() {
        const st = FieldStore.get();
        const r = rows(mode, tabs[tab], st).filter(({ t }) => !q || `${t.activity} ${t.type} ${t.taskcode} ${t.docno || ''}`.toUpperCase().includes(q.toUpperCase()));
        const box = app.querySelector('[data-list]');
        box.innerHTML = r.length ? r.map((x) => card(x, st)).join('') : '<div class="empty">Tidak Ada Data</div>';
        box.querySelectorAll('[data-id]').forEach((el) => el.addEventListener('click', () => {
          const id = +el.dataset.id; const kind = el.dataset.kind; const rev = +el.dataset.rev;
          const t = FieldStore.task(id);
          if (kind === 'pass') CDialog.notes({ content: t.notes });
          else if (kind === 'missed') CDialog.info({ content: `Task (${t.taskcode} #${t.id}) ${t.activity} tidak dikerjakan.` });
          else if (kind === 'incident') Router.go(Routes.incidentdetail, { mode: 'Preview', docno: t.incidentDocno });
          else if (kind === 'toRev') Router.go(Routes.activitydetail, { id, mode: 'Revision' });
          else Router.go(Routes.activitydetail, { id, mode, rev });
        }));
      }

      function fab() {
        const f = app.querySelector('[data-fab]');
        if (!f) return;
        f.innerHTML = `${fabOpen ? `<div class="kids">
            <button class="fab ext blue" data-fi>${icon('info')}  Info</button>
            <button class="fab ext red" data-fe>${icon('upload')}End Shift</button></div>` : ''}
          <button class="fab" data-ft style="background:var(--link-blue)" aria-label="More">${icon(fabOpen ? 'close' : 'more_vert')}</button>`;
        f.querySelector('[data-ft]').addEventListener('click', () => { fabOpen = !fabOpen; fab(); });
        const fi = f.querySelector('[data-fi]'); if (fi) fi.addEventListener('click', () => { fabOpen = false; fab(); FieldStore.popUpInfo(); });
        const fe = f.querySelector('[data-fe]'); if (fe) fe.addEventListener('click', () => { fabOpen = false; fab(); endShift(); });
      }

      function endShift() {
        CDialog.confirmation({
          content: 'Aktivitas akan diakhiri dan semua data akan diupload.',
          onClicked: async (d) => {
            d.close(); CDialog.loading(); await DB.lag(800, 1200);
            const st = FieldStore.get(); const c = FieldStore.counts(st);
            const w = st.tasks[0];
            DB.addHistory('Field', {
              plant_code: st.plant.plantCode, plant_name: st.plant.plantName, username: st.user, date_: `${st.date2} ${st.starttime}:00`,
              module: st.products.map((p) => `${p.modulename} - ${p.description}`).join(';'), shiftcode: st.shift.shiftcode, reff: st.reff,
              verifiedby: st.user, type: st.backdated ? 'B' : 'N', starttime: st.starttime, finishtime: U.hm(), version: st.version,
              summary: { finished: c.finished, rev1: c.rev1, rev2: c.rev2, incident: c.incident, missed: st.tasks.filter((t) => !t.status).length },
              _first: w ? w.id : 0,
            });
            FieldStore.save(null);
            Session.set(SessionCode.backdated, false);
            MainService.setOnGoingModule('');
            CDialog.closeLoading();
            Router.offAll(Routes.homepage, { route: Routes.field, title: 'Field' });
            setTimeout(() => CSnackBar.show({ title: 'Informasi', message: 'Data shift berhasil diupload.', ic: 'cloud_done' }), 80);
          },
        });
      }

      shell();
    },
  });

  /* ---------------- Incident List ---------------- */
  Router.register(Routes.incident, {
    render(app, args) {
      const s = FieldStore.get();
      if (!s) { Router.offAll(Routes.landing); return; }
      const select = args.mode === 'Select';
      app.innerHTML = `${Header.bar({ title: 'Incident List', back: true })}
        <div class="scroll" style="padding:6px 0 90px">${s.incidents.length ? s.incidents.map((x, i) => `
          <div class="leftbar sum-card tap" style="border-left-color:var(--primary)" data-i="${i}">
            ${U.kv('Docno', U.formatDocno(x.docno), { w: '30%' })}${U.kv('Incident', x.name, { w: '30%' })}${U.kv('Date & Time', `${U.fmtDate(x.date)} ${x.start} - ${x.end}`, { w: '30%' })}
          </div>`).join('') : '<div class="empty">Tidak Ada Data</div>'}</div>
        <button class="fab ext" data-new>${icon('add')}New Incident</button>`;
      Header.bind(app);
      app.querySelector('[data-new]').addEventListener('click', () => Router.go(Routes.incidentdetail, { mode: 'Create' }));
      app.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => {
        const inc = s.incidents[+el.dataset.i];
        if (!select) { Router.go(Routes.incidentdetail, { mode: 'Edit', docno: inc.docno }); return; }
        const t = FieldStore.task(args.taskId);
        CDialog.confirmation({
          content: `Task ${t.activity} akan disubmit sebagai incident: ${inc.name}`,
          onClicked: async (d) => {
            d.close(); CDialog.loading(); await DB.lag();
            FieldStore.updateTask(args.taskId, (x) => { x.status = 'incident'; x.incidentDocno = inc.docno; x.docno = U.docno(); x.submitAt = U.stamp(); x.revisions = []; });
            CDialog.closeLoading();
            Router.back({ force: true });
            setTimeout(() => CSnackBar.show({ title: 'Informasi', message: 'Submitted as Incident', ic: 'warning' }), 50);
          },
        });
      }));
    },
  });

  /* ---------------- Create / Edit / Preview Incident ---------------- */
  Router.register(Routes.incidentdetail, {
    render(app, args) {
      const s = FieldStore.get();
      if (!s) { Router.offAll(Routes.landing); return; }
      const mode = args.mode || 'Create';
      const ro = mode === 'Preview';
      const cur = args.docno ? s.incidents.find((x) => x.docno === args.docno) : null;
      const v = args.draft || (cur ? U.clone(cur) : { code: Seed.mdincident[0].dincidentcode, notes: '', start: U.hm(), end: U.hm(U.addMin(new Date(), 15)), photo: '' });
      const keep = () => Router.setArgs({ ...args, draft: v });

      const paint = () => {
        app.innerHTML = `${Header.bar({ title: `${mode} Incident`, back: true })}
          <div class="scroll" style="padding:12px">
            ${mode !== 'Create' && cur ? `<div style="font-weight:700;color:#000;margin-bottom:10px">Incident No. ${esc(U.formatDocno(cur.docno))}</div>` : ''}
            <div class="muted" style="font-size:12px">Six Big Loses</div>
            <select class="of" data-code ${ro ? 'disabled' : ''} style="margin-bottom:14px">${Seed.mdincident.map((m) => `<option value="${esc(m.dincidentcode)}" ${m.dincidentcode === v.code ? 'selected' : ''}>${esc(m.dincidentname)}</option>`).join('')}</select>
            <div class="muted" style="font-size:12px">Notes</div>
            <textarea class="of" rows="8" data-notes placeholder="Enter your text here" ${ro ? 'readonly' : ''}>${esc(v.notes)}</textarea>
            <div class="err-msg" data-nerr hidden style="color:#D32F2F;font-size:12px;margin-top:4px">Notes Required</div>
            <div class="row" style="gap:12px;margin-top:14px">
              <div class="grow"><div class="muted" style="font-size:12px">Start Incident</div><div class="tf has-suffix pick" style="padding-top:0"><input readonly data-st value="${esc(v.start)}"><span class="suffix">${icon('schedule', 'sm')}</span></div></div>
              <div class="grow"><div class="muted" style="font-size:12px">End Incident</div><div class="tf has-suffix pick" style="padding-top:0"><input readonly data-en value="${esc(v.end)}"><span class="suffix">${icon('schedule', 'sm')}</span></div></div>
            </div>
            <div class="muted" style="font-size:12px;margin-top:16px">Photo Incident</div>
            <div class="photo-row" style="margin-top:6px">
              ${v.photo ? `<div class="photo-box" data-ph><img src="${v.photo}" alt="Foto incident"></div>` : ro ? `<div>${icon('no_photography')}</div>` : `<div class="photo-box" data-ph role="button" aria-label="Add photo">${icon('add_a_photo')}</div>`}
              ${v.photo && !ro ? `<button class="photo-clear" data-clr aria-label="Remove photo">${icon('clear')}</button>` : ''}
            </div>
          </div>
          ${ro ? '' : `<div class="bottombar" style="padding:8px"><button class="ebtn block ${mode === 'Edit' ? 'green' : ''}" data-save style="height:44px">${mode === 'Edit' ? 'Edit' : 'Submit'}</button></div>`}`;
        Header.bind(app);
        if (ro) return;
        app.querySelector('[data-code]').addEventListener('change', (e) => { v.code = e.target.value; keep(); });
        app.querySelector('[data-notes]').addEventListener('input', (e) => { v.notes = e.target.value; keep(); });
        app.querySelector('[data-st]').addEventListener('click', async () => { const x = await Picker.ask({ title: 'Start Incident', type: 'time', value: v.start }); if (x) { v.start = x; keep(); paint(); } });
        app.querySelector('[data-en]').addEventListener('click', async () => { const x = await Picker.ask({ title: 'End Incident', type: 'time', value: v.end }); if (x) { v.end = x; keep(); paint(); } });
        const ph = app.querySelector('[data-ph]'); if (ph) ph.addEventListener('click', async () => { const p = await Form.pickPhoto(); if (p) { v.photo = p; paint(); } });
        const clr = app.querySelector('[data-clr]'); if (clr) clr.addEventListener('click', () => { v.photo = ''; paint(); });
        app.querySelector('[data-save]').addEventListener('click', async () => {
          if (!v.notes.trim()) { app.querySelector('[data-nerr]').hidden = false; return; }
          CDialog.loading(); await DB.lag();
          const st = FieldStore.get();
          const name = Seed.mdincident.find((m) => m.dincidentcode === v.code).dincidentname;
          if (mode === 'Create') st.incidents.unshift({ ...v, name, docno: U.docno(), date: st.date2 });
          else { const i = st.incidents.findIndex((x) => x.docno === cur.docno); st.incidents[i] = { ...st.incidents[i], ...v, name }; }
          FieldStore.save(st);
          CDialog.closeLoading();
          CDialog.info({ content: mode === 'Create' ? 'Submit incident sukses' : 'Edit incident sukses', onClicked: (d) => { d.close(); Router.back({ force: true }); } });
        });
      };
      paint();
    },
  });
})();

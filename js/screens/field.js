/* Field — ports lib/modules/field/pages/access_field (FieldController: product/shift pickers, openMenu, toCreate,
   createMultiTask), preview_task and menu_field (MenuFieldController + PopUpInfo). Shared task helpers live in FieldStore. */
(function () {
  const { esc, icon, pad, hm, ymd, dmyhm, parseDmyhm, addDays, addMin } = U;

  /* ---------------- FieldStore: local DB of the running shift (DbHelperField) ---------------- */
  const FieldStore = {
    get() { return DB.get('field'); },
    save(s) { DB.set('field', s); },
    tasks() { return (FieldStore.get() || {}).tasks || []; },
    task(id) { return FieldStore.tasks().find((t) => t.id === id); },
    updateTask(id, fn) { const s = FieldStore.get(); const t = s.tasks.find((x) => x.id === id); fn(t, s); FieldStore.save(s); return t; },

    start(t) { return new Date(t.startAt); },
    end(t) { return t.endtime === '?' ? null : new Date(t.endAt); },
    /* isActive(): backdated, scheduletype 3 or now within start..end */
    isActive(t, s = FieldStore.get()) {
      if (s.backdated || t.scheduletype === '3') return true;
      const now = new Date(); return now >= FieldStore.start(t) && now <= FieldStore.end(t);
    },
    /* isOnGoingUpcoming(): end time not passed yet (endtime '?' = any time) */
    isOnGoingUpcoming(t, s = FieldStore.get()) {
      if (s.backdated || t.endtime === '?') return true;
      return new Date() <= FieldStore.end(t);
    },
    done(t) { return !!t.status; },
    /* AUTO_VERIFY: every submitted task is verified at once */
    toRevision(t, n) {
      if (t.status !== 'submitted') return false;
      const revs = t.revisions || [];
      if (n === 1) return t.oos && revs.length === 0;
      return revs.length === 1 && revs[0].oos;
    },
    counts(s = FieldStore.get()) {
      const ts = s.tasks;
      return {
        finished: ts.filter((t) => t.status === 'submitted' || t.status === 'pass').length,
        rev1: ts.filter((t) => (t.revisions || []).length >= 1).length,
        rev2: ts.filter((t) => (t.revisions || []).length >= 2).length,
        incident: ts.filter((t) => t.status === 'incident').length,
        missed: ts.filter((t) => !t.status && !FieldStore.isOnGoingUpcoming(t, s)).length,
        toRevision: ts.filter((t) => FieldStore.toRevision(t, 1) || FieldStore.toRevision(t, 2)).length,
      };
    },
  };

  /* Shift window of a given date: S-3 after midnight belongs to the previous day (generateDate) */
  function shiftWindow(shift, date) {
    const [sh, sm] = shift.startshift.split(':').map(Number);
    const [eh, em] = shift.endshift.split(':').map(Number);
    let base = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (eh < sh && date.getHours() < eh + 1) base = addDays(base, -1);
    const start = new Date(base); start.setHours(sh, sm, 0, 0);
    const end = new Date(base); end.setHours(eh, em, 0, 0);
    if (end <= start) end.setDate(end.getDate() + 1);
    return { start, end, date2: ymd(base) };
  }

  /* runProcessStartShift(): m_task rows for every selected product */
  function generateTasks(products, shift, date) {
    const w = shiftWindow(shift, date);
    const out = [];
    let id = 1001;
    products.forEach((p) => {
      Seed.taskTemplates.forEach((tpl) => {
        const base = { taskcode: tpl.taskcode, activity: tpl.activity, modulecode: p.modulecode, submodulecode: p.submodulecode,
          type: p.description, line: p.modulename, scheduletype: tpl.scheduletype, multitask: tpl.multitask || '0', details: tpl.details, date2: w.date2 };
        if (tpl.scheduletype === '3') {
          out.push({ ...base, id: id++, starttime: hm(w.start), endtime: '?', startAt: w.start.getTime(), endAt: null });
        } else {
          for (let t = new Date(w.start); t < w.end; t = addMin(t, tpl.every * 60)) {
            const e = new Date(Math.min(addMin(t, tpl.every * 60).getTime(), w.end.getTime()));
            out.push({ ...base, id: id++, starttime: hm(t), endtime: hm(e), startAt: t.getTime(), endAt: e.getTime() });
          }
        }
      });
    });
    return out;
  }

  function productsText(ps) { return ps.map((p) => `${p.modulename} - ${p.description}`).join('\n'); }

  /* ---------------- Start QMS Field (access_field) ---------------- */
  Router.register(Routes.field, {
    render(app, args) {
      MainService.setTheme('Field');
      const user = Session.user() || {};
      const usertype = Session.get(SessionCode.userFieldType, 'QCF');
      const st = { date: args.date || dmyhm(), products: args.products || [], shift: args.shift || null };
      const save = () => Router.setArgs({ date: st.date, products: st.products, shift: st.shift });

      app.innerHTML = `${Header.bar({ title: 'Start QMS Field', back: true })}
        <div class="scroll" style="padding-bottom:15px">
          <div class="whitebox" style="padding:15px">
            <div class="row"><span class="fline grow" style="padding:4px 0">${icon('person')}<span>${esc(user.name || '')}</span></span>
              <b style="font-size:13px;width:15%;text-align:right">(${esc(usertype)})</b></div>
            <div class="row" style="margin-top:5px"><span class="fline grow" style="padding:4px 0">${icon('date_range')}<span data-date>${esc(st.date)}</span></span>
              ${usertype === 'QCS' ? `<button class="ibtn" data-edit aria-label="Edit date" style="color:var(--primary);width:36px;height:36px">${icon('edit', 'fill')}</button>` : ''}</div>
          </div>
          <div class="whitebox" style="padding:15px;margin-top:15px">
            <div style="color:#000">Produk</div>
            <div class="row" style="gap:16px;margin-top:15px"><span class="ms" style="color:var(--seed)">shopping_bag</span><div class="of pick grow" data-prod role="button" tabindex="0">${esc(productsText(st.products)) || '&nbsp;'}</div></div>
            <div style="color:#000;margin-top:15px">Shift</div>
            <div class="row" style="gap:16px;margin-top:10px;margin-bottom:15px"><span class="ms" style="color:var(--seed)">schedule</span><div class="of pick grow" data-shift role="button" tabindex="0">${st.shift ? esc(st.shift.shiftname) : '&nbsp;'}</div></div>
          </div>
          <div class="whitebox fbig" style="margin-top:15px;justify-content:space-evenly">
            <button data-menu="Preview"><img src="assets/previewqms.png" alt="" style="width:56px;height:56px">Preview</button>
            <button data-menu="Create"><img src="assets/createqms.png" alt="" style="width:56px;height:56px">Create</button>
          </div>
        </div>`;
      Header.bind(app);

      const edit = app.querySelector('[data-edit]');
      if (edit) edit.addEventListener('click', async () => {
        /* pickDateTimeSuperior(): date then time */
        const cur = parseDmyhm(st.date);
        const d = await Picker.ask({ title: 'Select date', type: 'date', value: ymd(cur), max: ymd() });
        if (!d) return;
        const t = await Picker.ask({ title: 'Select time', type: 'time', value: hm(cur) });
        if (!t) return;
        const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number);
        st.date = dmyhm(new Date(y, m - 1, dd, h, mi));
        st.shift = null; save(); Router.refresh();
      });

      app.querySelector('[data-prod]').addEventListener('click', async () => {
        const sel = await ListData.open({
          titles: ['Line', 'Product'],
          dataMulti: [Seed.allmodule.map((m) => ({ code: m.modulecode, value: m.modulename })),
            Seed.allsubmodule.map((s) => ({ code: `${s.modulecode}-${s.submodulecode}`, value: s.description, reff: s.modulecode }))],
          selected: st.products.map((p) => p.description),
        });
        st.products = sel.map((s) => {
          const sub = Seed.allsubmodule.find((x) => `${x.modulecode}-${x.submodulecode}` === s.code);
          return { ...sub, modulename: Seed.allmodule.find((m) => m.modulecode === sub.modulecode).modulename };
        });
        save(); Router.refresh();
      });

      app.querySelector('[data-shift]').addEventListener('click', async () => {
        /* openListDataShift(): only shifts within ±30 minutes of the selected date/time */
        const d = parseDmyhm(st.date);
        const list = Seed.allshift.filter((s) => {
          const w = shiftWindow(s, d);
          return d >= addMin(w.start, -30) && d <= addMin(w.end, 30);
        });
        const sel = await ListData.open({ titles: ['Shift'], multiSelect: false, dataMulti: [list.map((s) => ({ code: s.shiftcode, value: s.shiftname }))], selected: st.shift ? [st.shift.shiftname] : [] });
        if (sel.length) { st.shift = Seed.allshift.find((s) => s.shiftcode === sel[0].code); save(); Router.refresh(); }
      });

      app.querySelectorAll('[data-menu]').forEach((b) => b.addEventListener('click', () => {
        if (!user.name || !st.products.length || !st.shift) { CDialog.info({ content: 'Harap mengisi seluruh data!' }); return; }
        const d = parseDmyhm(st.date);
        if (d > new Date()) { CDialog.info({ content: 'Tanggal dan waktu yang diinput tidak valid!' }); return; }
        if (b.dataset.menu === 'Preview') { Router.go(Routes.preview, { tasks: generateTasks(st.products, st.shift, d) }); return; }
        const backdated = Math.abs(new Date() - d) / 60000 >= 10;
        CDialog.confirmation({
          content: backdated ? 'Anda akan melakukan penginputan Backdated?' : 'Anda akan segera memulai proses QC Field',
          onClicked: (dlg) => { dlg.close(); toCreate(st, d, backdated); },
        });
      }));
    },
  });

  async function toCreate(st, d, backdated) {
    CDialog.loading();
    await DB.lag(600, 900);
    let tasks = generateTasks(st.products, st.shift, d);
    const s0 = { backdated };
    const upcoming = tasks.filter((t) => t.multitask !== '1' && FieldStore.isOnGoingUpcoming(t, s0));
    CDialog.closeLoading();
    if (!backdated && upcoming.length === 0) { CDialog.info({ content: `Tidak ada task di ${st.shift.shiftname}` }); return; }
    const user = Session.user();
    const state = {
      plant: Session.get(SessionCode.plant), user: user.name, usertype: Session.get(SessionCode.userFieldType, 'QCF'),
      date: st.date, date2: tasks[0] ? tasks[0].date2 : ymd(d), shift: st.shift, products: st.products, backdated,
      reff: U.docno(), starttime: hm(), version: MainService.currentVersion, incidents: [], tasks: [],
    };
    Session.set(SessionCode.backdated, backdated);
    const multi = tasks.filter((t) => t.multitask === '1');
    const finish = (extra) => {
      state.tasks = tasks.filter((t) => t.multitask !== '1').concat(extra);
      FieldStore.save(state);
      MainService.setOnGoingModule(Routes.menufield);
      Router.offAll(Routes.menufield);
    };
    if (!multi.length) { finish([]); return; }
    /* createMultiTask(): ask the total checks for every multitask task */
    CDialog.inputNoteMulti({
      steps: multi.map((t) => `${t.type} : ${t.activity}`),
      onDone: (totals) => {
        let id = 5001; const extra = [];
        multi.forEach((t, i) => { for (let k = 1; k <= totals[i]; k++) extra.push({ ...t, id: id++, multitask: '0', activity: `${t.activity} ${k}` }); });
        finish(extra);
      },
    });
  }

  /* ---------------- Preview Activity (preview_task) ---------------- */
  Router.register(Routes.preview, {
    render(app, args) {
      const tasks = args.tasks || [];
      app.innerHTML = `${Header.bar({ title: 'Preview Activity', back: true })}
        <div class="scroll" style="padding:4px 0 10px">${tasks.map((t) => `
          <div class="task"><div class="th">${icon('double_arrow')}<span>(${esc(t.taskcode)}) ${esc(t.activity)}</span></div>
            <div style="margin-top:6px">${U.kv('Module', `${t.line} - ${t.type}`, { light: true })}${U.kv('Date', U.fmtDate(t.date2), { light: true })}${U.kv('Time', `${t.starttime} - ${t.endtime}`, { light: true })}</div></div>`).join('') || '<div class="empty">No Task</div>'}</div>`;
      Header.bind(app);
    },
  });

  /* ---------------- PopUpInfo (menu_field info dialog) ---------------- */
  function popUpInfo() {
    const s = FieldStore.get(); const c = FieldStore.counts(s);
    const item = (ic, t, v, extra = '') => `<div class="infodata">${icon(ic, 'sm')}<div><b>${esc(t)}</b><span class="v">${esc(v)}</span>${extra}</div></div>`;
    let tab = 0;
    const d = CDialog.custom(`<div class="dlg" role="dialog" aria-modal="true">
      <h3>Information <small style="font-size:12px;color:#757575;font-weight:400">v${esc(MainService.currentVersion)}</small></h3>
      <div class="seg"><button data-s="0" class="on">Data</button><button data-s="1">Total</button></div>
      <div class="dlg-body" data-b style="white-space:normal;padding-top:8px"></div>
      <div class="dlg-actions">${CDialog.btn('Extract', 'data-x')}${CDialog.btn('Tutup', 'data-c')}</div></div>`);
    const body = d.el.querySelector('[data-b]');
    const paint = () => {
      d.el.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('on', +b.dataset.s === tab));
      body.innerHTML = tab === 0
        ? `<div style="font-weight:700;color:#000;margin-bottom:4px">QC Field ${esc(s.plant.plantName)}</div>
          ${item('date_range', 'Date / Shift', `${U.fmtDate(s.date2)} / ${s.shift.shiftcode}`, s.backdated ? ' <span class="emblem">Backdated</span>' : '')}
          ${item('schedule', 'Start Time', s.starttime)}${item('timer_off', 'End Time', '-')}
          ${item('verified_user', 'Verified by', s.usertype === 'QCS' ? s.user : '-')}${item('tag', 'Refference', U.formatDocno(s.reff))}
          ${item('inventory_2', 'Product/Module', productsText(s.products))}`
        : `${item('task_alt', 'Finished Task(s)', String(c.finished))}${item('looks_one', 'Revision 1', String(c.rev1))}${item('looks_two', 'Revision 2', String(c.rev2))}
          ${item('warning', 'Incident', String(c.incident))}${item('event_busy', 'Missed Task(s)', String(c.missed))}`;
    };
    d.el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { tab = +b.dataset.s; paint(); }));
    d.el.querySelector('[data-c]').addEventListener('click', d.close);
    d.el.querySelector('[data-x]').addEventListener('click', () => CSnackBar.show({ message: 'Extract database tidak tersedia di preview.' }));
    paint();
  }
  FieldStore.popUpInfo = popUpInfo;

  /* ---------------- QC Field Menu (menu_field) ---------------- */
  function backButton() {
    CDialog.confirmation({
      content: 'Anda akan kembali ke halaman awal dan task yang sudah dikerjakan tidak bisa dilanjutkan.',
      onClicked: (d) => {
        d.close();
        MainService.setOnGoingModule('');
        Router.offAll(Routes.homepage, { route: Routes.field, title: 'Field' });
      },
    });
  }

  Router.register(Routes.menufield, {
    onBack() { backButton(); return false; },
    render(app) {
      MainService.setTheme('Field');
      const s = FieldStore.get();
      if (!s) { MainService.setOnGoingModule(''); Router.offAll(Routes.homepage, { route: Routes.field, title: 'Field' }); return; }
      const c = FieldStore.counts(s);
      const groups = [
        ['Task', [['Activity', 'Activity.png'], [`Revision (${c.toRevision})`, 'Revision.png', 'Revision'], ['Finished', 'Finished.png']]],
        ['Incident', [['New Incident', 'NewIncident.png'], ['View Incident', 'ViewIncident.png']]],
        ['End', [['Summary / End', 'End.png', 'End']]],
      ];
      app.innerHTML = `${Header.bar({ back: true, titleHtml: `QC Field Menu<span class="sub">v${esc(MainService.currentVersion)}</span>`,
        actions: `<button class="ibtn" data-info aria-label="Information">${icon('info')}</button>` })}
        <div class="scroll">${groups.map(([g, items]) => `<div class="group-h">${g}</div>${items.map(([t, img, key]) => `
          <div class="card" style="margin:4px 8px"><div class="mtile tap" data-k="${esc(key || t)}"><span class="avatar"><img src="assets/${img}" alt=""></span><span class="ttl">${esc(t)}</span></div></div>`).join('')}`).join('')}
        </div>
        <div class="bottombar tc" data-conn style="padding:8px"></div>`;
      Header.bind(app, { onBack: backButton });
      app.querySelector('[data-info]').addEventListener('click', popUpInfo);

      const conn = app.querySelector('[data-conn]');
      const idle = () => { conn.innerHTML = '<button class="txtbtn" style="color:var(--link-blue);text-transform:none;font-weight:600">Check Connection</button>'; conn.querySelector('button').addEventListener('click', check); };
      async function check() {
        conn.innerHTML = '<span class="spinner sm"></span>';
        const t0 = Date.now(); const r = await DB.checkConnection(); const sec = Math.floor((Date.now() - t0) / 1000);
        conn.innerHTML = `<button class="txtbtn" style="color:var(--success);text-transform:none;font-weight:600">Connection ${esc(r)}. ${sec}s (Fast)</button>`;
        conn.querySelector('button').addEventListener('click', idle);
      }
      idle();

      app.querySelectorAll('[data-k]').forEach((el) => el.addEventListener('click', () => {
        const k = el.dataset.k;
        if (k === 'Activity') Router.go(Routes.activity);
        else if (k === 'Revision') Router.go(Routes.finished, { pagename: 'Revision' });
        else if (k === 'Finished') Router.go(Routes.finished, { pagename: 'Finished' });
        else if (k === 'New Incident') Router.go(Routes.incidentdetail, { mode: 'Create' });
        else if (k === 'View Incident') Router.go(Routes.incident, { mode: 'View' });
        else if (k === 'End') {
          /* verifyOrEndField("End") */
          const n = FieldStore.counts().toRevision;
          const toEnd = () => Router.go(Routes.finished, { pagename: 'End' });
          CDialog.confirmation({
            negativeButtonText: 'Kembali', positiveButtonText: 'Ya', content: 'Lihat summary / akhiri aktivitas di shift ini?',
            onClicked: (d) => {
              d.close();
              if (n > 0) {
                CDialog.confirmation({ content: `Ada (${n}) task yang belum direvisi`, negativeButtonText: 'Kembali', positiveButtonText: 'Lanjutkan', onClicked: (d2) => { d2.close(); toEnd(); } });
              } else toEnd();
            },
          });
        }
      }));
    },
  });

  window.FieldStore = FieldStore;
})();

/* Panel (sensory evaluation) — ports lib/modules/panel/pages: panel_preparation, panel_register, panel_main (+ upload),
   panel_login, panel_product and panel_activity. Local state = DB 'panel' (DbHelperPanel). */
(function () {
  const { esc, icon } = U;
  const P = Seed.panel;
  const ACTIONS = ['Add Product', 'Duplicate Panelis', 'Delete Panelis'];
  const ACT_ICON = ['add_circle', 'content_copy', 'delete'];

  const store = () => DB.get('panel') || { prep: [], session: null };
  const save = (s) => DB.set('panel', s);

  function prodRows(p) {
    return [['Product', p.product_name], ['Prod. Date', p.production_date], ['Line', p.line_name], ['Shift', p.shift_name], ['Group', p.group_name || ''], ['Kodifikasi', p.kodifikasi]]
      .map(([k, v]) => U.kv(k, v, { w: '30%', light: true })).join('');
  }

  /* ---------------- Preparation ---------------- */
  function prepBack() {
    const s = store();
    if (!s.prep.length) { Router.back({ force: true }); return; }
    CDialog.confirmation({
      content: 'Anda akan kembali ke halaman awal, data yang sudah diinput tidak dapat dilanjutkan kembali.',
      onClicked: (d) => { d.close(); s.prep = []; save(s); Router.back({ force: true }); },
    });
  }

  Router.register(Routes.panelPreparation, {
    onBack() { prepBack(); return false; },
    render(app, args) {
      MainService.setTheme('Panel');
      const s = store();
      const mode = args.action || 0;
      const open = args.open || {};
      const canAdd = s.prep.length < P.lsPanelis.length;

      app.innerHTML = `${Header.bar({ title: 'Preparation', back: true, actions: `<button class="ibtn" data-more aria-label="Options">${icon('more_vert')}</button>` })}
        <div class="scroll" style="padding:6px 0">${s.prep.length ? s.prep.map((pn, i) => `
          <div class="pn-card"><div class="hd" data-open="${i}">
            <div class="grow"><div class="nm">${esc(pn.panelis_name)}</div><div class="ct">${pn.products.length} Product(s)</div></div>
            <button class="ibtn" data-act="${i}" aria-label="${esc(ACTIONS[mode])}" style="color:${mode === 2 ? 'var(--primary)' : 'var(--seed)'}">${icon(ACT_ICON[mode], 'fill')}</button>
            ${icon(open[i] ? 'expand_less' : 'expand_more')}</div>
            ${open[i] ? pn.products.map((p, j) => `<div class="pn-prod"><div class="grow">${prodRows(p)}</div><button class="ibtn" data-edit="${i}:${j}" aria-label="Edit" style="width:36px;height:36px;color:var(--seed)">${icon('edit')}</button></div>`).join('') : ''}
          </div>`).join('')
          : `<div class="pn-empty"><img src="assets/pro_doc.png" alt=""><div>Add Panelis untuk memulai Penilaian</div></div>`}
        </div>
        <div class="bottombar row" style="gap:10px;padding:8px">
          <button class="ebtn grow ${canAdd ? 'purple' : 'grey'}" data-add style="height:44px" ${canAdd ? '' : 'disabled'}>Add Panelis</button>
          ${s.prep.length ? '<button class="ebtn grow green" data-start style="height:44px">Start Panel</button>' : ''}
        </div>`;
      Header.bind(app, { onBack: prepBack });

      app.querySelector('[data-more]').addEventListener('click', (e) => {
        Drawer.menu(e.currentTarget, ACTIONS.map((a, i) => `${icon(ACT_ICON[i], 'sm')} ${esc(a)} ${i === mode ? `<span style="color:var(--success)">${icon('check', 'sm')}</span>` : ''}`), (i) => Router.setArgs({ ...args, action: i }) || Router.refresh());
      });
      app.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('[data-act]')) return;
        const i = el.dataset.open; Router.setArgs({ ...args, open: { ...open, [i]: !open[i] } }); Router.refresh();
      }));
      app.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.act;
        if (mode === 0) Router.go(Routes.panelRegister, { panelis: i });
        else if (mode === 1) {
          if (!canAdd) { CSnackBar.show({ message: 'Jumlah panelis sudah maksimal' }); return; }
          const st = store(); const nxt = P.lsPanelis[st.prep.length];
          st.prep.push({ ...nxt, products: U.clone(st.prep[i].products) }); save(st); Router.refresh();
        } else {
          const st = store(); st.prep.splice(i, 1);
          st.prep = st.prep.map((x, k) => ({ ...x, ...P.lsPanelis[k] })); save(st); Router.refresh();
        }
      }));
      app.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
        const [i, j] = b.dataset.edit.split(':').map(Number); Router.go(Routes.panelRegister, { panelis: i, product: j });
      }));
      const add = app.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => Router.go(Routes.panelRegister, { panelis: store().prep.length, isNew: true }));
      const start = app.querySelector('[data-start]');
      if (start) start.addEventListener('click', () => CDialog.confirmation({
        content: 'Anda akan segera memulai proses sensory evaluation.',
        onClicked: async (d) => {
          d.close(); CDialog.loading(); await DB.lag(700, 1000);
          const st = store();
          st.session = {
            reff: U.docno(), date: U.ymd(), plant: Session.get(SessionCode.plant), user: (Session.user() || {}).name,
            panelis: st.prep.map((pn) => ({ ...pn, docno: U.docno(), name: null, nik: '', start: '', end: '',
              products: pn.products.map((p) => ({ ...p, docno: U.docno(), answers: {}, note: '', done: false, revisi: 0 })) })),
          };
          st.prep = []; save(st);
          CDialog.closeLoading();
          MainService.setOnGoingModule(Routes.panelMain);
          Router.offAll(Routes.panelMain);
        },
      }));
    },
  });

  /* ---------------- Register (Add / Edit Panelis product) ---------------- */
  Router.register(Routes.panelRegister, {
    render(app, args) {
      const s = store();
      const pi = args.panelis; const pj = args.product;
      const pn = s.prep[pi] || P.lsPanelis[pi];
      const edit = pj !== undefined;
      const v = args.draft || (edit ? U.clone(s.prep[pi].products[pj]) : { line_code: '', line_name: '', shift_code: '', shift_name: '', product_code: '', product_name: '', group_code: '', group_name: '', kodifikasi: '' });
      const keep = () => Router.setArgs({ ...args, draft: v });
      const F = [['Line', 'line', 'line_style'], ['Shift', 'shift', 'timelapse'], ['Product', 'product', 'backpack'], ['Group', 'group', 'group_work']];

      app.innerHTML = `${Header.bar({ white: true, back: true, titleHtml: `<span class="row"><span class="grow" style="overflow:hidden;text-overflow:ellipsis">${esc(pn.panelis_name)}</span><small style="font-size:13px;color:#757575">${esc(U.fmtDate(U.ymd()))}</small></span>` })}
        <form class="scroll" style="padding:16px" novalidate>
          ${F.map(([label, key, ic]) => `<div style="margin-bottom:14px"><div class="row" style="gap:8px;margin-bottom:6px"><span class="ms" style="color:var(--seed)">${ic}</span>${label}</div>
            <div class="of pick" data-pick="${key}" role="button" tabindex="0">${esc(v[key + '_name']) || '&nbsp;'}</div>
            <div class="err-msg" data-err="${key}" hidden style="color:#D32F2F;font-size:12px;margin-top:4px">Please fill ${label}</div></div>`).join('')}
          <div class="row" style="gap:8px;margin-bottom:6px"><span class="ms" style="color:var(--seed)">numbers</span>Kodifikasi</div>
          <input class="of" data-kod value="${esc(v.kodifikasi)}" autocomplete="off">
        </form>
        <div class="bottombar" style="padding:8px"><button class="ebtn block purple" data-save style="height:44px">${icon('person_add')}${edit ? 'Edit Panelis' : 'Add Panelis'}</button></div>`;
      Header.bind(app);

      app.querySelectorAll('[data-pick]').forEach((el) => el.addEventListener('click', async () => {
        const k = el.dataset.pick;
        const data = k === 'line' ? P.lsLine : k === 'shift' ? P.lsShift : k === 'group' ? P.lsGroup
          : P.lsProductPanel.filter((x) => !v.line_code || x.reff === v.line_code);
        const r = await ListData.pick({ title: k[0].toUpperCase() + k.slice(1), data });
        if (!r) return;
        v[k + '_code'] = r.code; v[k + '_name'] = r.name;
        if (k === 'line') { v.product_code = ''; v.product_name = ''; }
        keep(); Router.refresh();
      }));
      app.querySelector('[data-kod]').addEventListener('input', (e) => { v.kodifikasi = e.target.value; keep(); });
      app.querySelector('[data-save]').addEventListener('click', () => {
        let bad = false;
        ['line', 'shift', 'product'].forEach((k) => { const miss = !v[k + '_code']; app.querySelector(`[data-err="${k}"]`).hidden = !miss; bad = bad || miss; });
        if (bad) return;
        if (!v.kodifikasi.trim()) { CSnackBar.show({ message: 'Kodifikasi Tidak Boleh Kosong' }); return; }
        const st = store();
        const rec = { ...v, production_date: U.ymd() };
        delete rec.draft;
        if (!st.prep[pi]) st.prep[pi] = { ...P.lsPanelis[pi], products: [] };
        if (edit) st.prep[pi].products[pj] = rec; else st.prep[pi].products.push(rec);
        save(st);
        Router.back();
      });
    },
  });

  /* ---------------- Sensory Evaluation (panel_main) ---------------- */
  function exitMain() {
    CDialog.confirmation({
      content: 'Anda akan kembali ke halaman awal, panel dapat dilanjutkan di menu browse history.',
      onClicked: (d) => { d.close(); MainService.setOnGoingModule(''); Router.offAll(Routes.homepage, { route: Routes.panelPreparation, title: 'Panel' }); },
    });
  }

  Router.register(Routes.panelMain, {
    onBack() { exitMain(); return false; },
    render(app) {
      MainService.setTheme('Panel');
      const s = store();
      if (!s.session) { MainService.setOnGoingModule(''); Router.offAll(Routes.homepage, { route: Routes.panelPreparation, title: 'Panel' }); return; }
      const ps = s.session.panelis;
      app.innerHTML = `${Header.bar({ title: 'Sensory Evaluation', back: true, actions: `<button class="ibtn" data-sync aria-label="Sync">${icon('replay')}</button>` })}
        <div class="scroll" style="padding:6px 0">${ps.map((p, i) => {
          const done = p.products.filter((x) => x.done).length; const tot = p.products.length;
          return `<div class="card pn-main tap ${done >= tot ? 'done' : ''}" data-i="${i}">
            <span class="avatar r25"><img src="assets/worker.png" alt="" style="object-fit:contain"></span>
            <div class="grow"><div style="font-weight:700;margin-bottom:4px">${esc(p.panelis_code)}</div>
              ${U.kv('Name', p.name || '-', { w: '25%', light: true })}
              <div class="kv light"><div class="k" style="width:25%">Product</div><div>:&nbsp;</div><div class="v" style="${done >= tot ? 'color:var(--success);font-style:italic' : ''}">${done} / ${tot}</div></div>
              ${U.kv('Start', p.start || '-', { w: '25%', light: true })}${U.kv('End', p.end || '-', { w: '25%', light: true })}</div></div>`;
        }).join('')}</div>
        <div class="bottombar" style="padding:8px"><button class="ebtn block green" data-up style="height:44px">${icon('cloud_upload')}UPLOAD SENSORY EVALUATION</button></div>`;
      Header.bind(app, { onBack: exitMain });
      app.querySelector('[data-sync]').addEventListener('click', () => CDialog.confirmation({
        content: 'Sinkronisasi Data Panel?',
        onClicked: async (d) => { d.close(); CDialog.loading(); await DB.lag(); CDialog.closeLoading(); Router.refresh(); },
      }));
      app.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => {
        const p = ps[+el.dataset.i];
        Router.go(p.name ? Routes.panelProduct : Routes.panelLogin, { i: +el.dataset.i });
      }));
      app.querySelector('[data-up]').addEventListener('click', () => {
        const all = ps.flatMap((p) => p.products);
        const done = all.filter((x) => x.done).length;
        if (done === 0) { CDialog.info({ content: 'Ada Product yang Belum di Evaluasi' }); return; }
        const upload = async () => {
          CDialog.loading(); await DB.lag(800, 1200);
          const st = store(); const se = st.session;
          DB.addHistory('Panel', {
            plant_code: se.plant.plantCode, plant_name: se.plant.plantName, username: se.user, date_: se.date, finishtime: U.hm(),
            version: MainService.currentVersion, verifiedby: '', reff: se.reff,
            product: [...new Set(se.panelis.flatMap((p) => p.products.map((x) => x.product_name)))].join(';'), panelis: se.panelis.length,
          });
          st.session = null; save(st);
          CDialog.closeLoading();
          CDialog.info({
            content: 'Harap periksa kembali Data Panel yang sudah dikerjakan.\n\nData yang belum selesai dapat dilanjutkan di menu browse history',
            onClicked: (d) => { d.close(); MainService.setOnGoingModule(''); Router.offAll(Routes.homepage, { route: Routes.panelPreparation, title: 'Panel' }); },
          });
        };
        if (done < all.length) {
          CDialog.confirmation({ content: 'Ada Product yang Belum di Evaluasi', negativeButtonText: 'Batal', positiveButtonText: 'Lanjut', onClicked: (d) => { d.close(); upload(); } });
        } else upload();
      });
    },
  });

  /* ---------------- Panelis login ---------------- */
  Router.register(Routes.panelLogin, {
    render(app, args) {
      const s = store(); const p = s.session.panelis[args.i];
      let hide = true;
      const setPanelis = (name, nik) => {
        const st = store(); const x = st.session.panelis[args.i];
        x.name = name; x.nik = nik; x.start = U.stamp(); save(st);
        Router.off(Routes.panelProduct, { i: args.i });
      };
      app.innerHTML = `${Header.bar({ title: p.panelis_name, back: true, actions: `<button class="txtbtn" data-skip style="color:#fff;text-transform:none">Skip ⏩</button>` })}
        <form class="scroll" style="padding:20px" novalidate>
          <img src="assets/Option.png" alt="" style="width:45%;margin:10px auto 0">
          <div class="tc" style="font-size:20px;font-weight:600;color:var(--seed);margin:16px 0">Panelis Authorization</div>
          <input class="of" name="u" placeholder="Username" autocomplete="off">
          <div class="err-msg" data-eu hidden style="color:#D32F2F;font-size:12px;margin:4px 0 0">Username Required</div>
          <div class="ofwrap" style="margin-top:14px"><input class="of" name="p" type="password" placeholder="Password" style="padding-right:44px">
            <button type="button" class="ibtn" data-eye style="position:absolute;right:0;top:0;height:44px;color:#9E9E9E" aria-label="Show password">${icon('visibility_off')}</button></div>
          <div class="err-msg" data-ep hidden style="color:#D32F2F;font-size:12px;margin:4px 0 0">Password Required</div>
          <button class="ebtn block red" type="submit" style="height:44px;margin-top:20px;text-transform:none">Sign in</button>
          <div class="tc muted" style="font-size:12px;margin-top:10px">* Need Internet Connection *</div>
          <div class="tc muted" style="font-size:12px;margin-top:4px">Demo: any account · password <b>demo</b></div>
          <div class="row" style="justify-content:center;gap:30px;margin-top:24px">
            <button type="button" class="txtbtn" data-qr style="text-transform:none">${icon('qr_code')} Share QR</button>
            <button type="button" class="txtbtn" data-mail style="text-transform:none">${icon('mail')} Send Mail</button>
          </div>
        </form>`;
      Header.bind(app);
      const form = app.querySelector('form');
      app.querySelector('[data-eye]').addEventListener('click', (e) => { hide = !hide; form.p.type = hide ? 'password' : 'text'; e.currentTarget.innerHTML = icon(hide ? 'visibility_off' : 'visibility'); });
      app.querySelector('[data-skip]').addEventListener('click', () => CDialog.inputMultiTask({
        title: 'Data Panelis', content: 'Kosongkan nik jika bukan karyawan', startText: 'NIK', endText: 'Nama Lengkap',
        onClicked: (nik, name, d) => { if (!name.trim()) { CDialog.info({ content: 'Nama tidak boleh kosong' }); return; } d.close(); setPanelis(name.trim().toUpperCase(), nik.trim()); },
      }));
      app.querySelector('[data-qr]').addEventListener('click', () => CDialog.showQR(`https://qms.example.invalid/panel/${p.docno}`));
      app.querySelector('[data-mail]').addEventListener('click', () => CDialog.inputNote({
        content: 'Masukan alamat email', noteText: 'Email',
        onClicked: (v, d) => {
          if (!v.trim()) { CSnackBar.show({ message: 'Email tidak boleh kosong' }); return; }
          if (!/^\S+@\S+\.\S+$/.test(v.trim())) { CSnackBar.show({ message: 'Email yang dimasukan tidak valid' }); return; }
          d.close(); CSnackBar.show({ message: 'Email tidak dikirim di preview.' });
        },
      }));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = form.u.value.trim(); const pw = form.p.value;
        app.querySelector('[data-eu]').hidden = !!u; app.querySelector('[data-ep]').hidden = !!pw.trim();
        if (!u || !pw.trim()) return;
        CDialog.loading(); await DB.lag();
        const user = Seed.m_user.find((x) => x.login === u.toLowerCase() || x.username === u.toUpperCase());
        CDialog.closeLoading();
        if (!user || pw !== 'demo') { CSnackBar.showError({ message: 'Login Gagal' }); return; }
        setPanelis(user.name, user.username);
      });
    },
  });

  /* ---------------- Panelis products ---------------- */
  Router.register(Routes.panelProduct, {
    render(app, args) {
      const p = store().session.panelis[args.i];
      app.innerHTML = `${Header.bar({ title: p.panelis_name, back: true, actions: `<button class="appbar-calc" data-qr>${icon('qr_code_2')}<span>QR CODE</span></button>` })}
        <div class="scroll" style="padding:6px 0">${p.products.map((x, j) => `
          <div class="card tap" data-j="${j}" style="margin:6px 8px;padding:10px">
            <div class="row" style="gap:12px"><span class="avatar"><img src="assets/wafer.png" alt="" style="object-fit:contain"></span>
              <div class="grow"><div style="font-weight:700">${esc(x.product_name)}</div><div style="color:#9E9E9E;font-size:13px">${esc(x.shift_name)}, ${esc(x.line_name)}, ${esc(x.group_name || '-')}</div></div>
              <span class="ms ${x.done ? 'fill' : ''}" style="color:${x.done ? 'var(--success)' : '#BDBDBD'}">check_circle</span></div>
            <div style="margin-top:8px">${U.kv('Prod. Date', x.production_date, { w: '30%', light: true })}${U.kv('Kodifikasi', x.kodifikasi, { w: '30%', light: true })}${U.kv('Revisi', String(x.revisi), { w: '30%', light: true })}${U.kv('Note', x.note || '-', { w: '30%', light: true })}</div>
          </div>`).join('')}</div>`;
      Header.bind(app);
      app.querySelector('[data-qr]').addEventListener('click', () => CDialog.showQR(`https://qms.example.invalid/panel/${p.docno}`));
      app.querySelectorAll('[data-j]').forEach((el) => el.addEventListener('click', () => Router.go(Routes.panelActivity, { i: args.i, j: +el.dataset.j })));
    },
  });

  /* ---------------- Panel activity (spec radios) ---------------- */
  Router.register(Routes.panelActivity, {
    render(app, args) {
      const x = store().session.panelis[args.i].products[args.j];
      const ans = args.draft || { ...x.answers };
      app.innerHTML = `${Header.bar({ title: store().session.panelis[args.i].panelis_name, back: true, flat: true })}
        <div class="scroll"><div class="pn-band"></div>
          <div class="card" style="margin:0 12px 6px;padding:14px;position:relative">
            <div style="color:var(--panel-purple);font-size:18px;font-weight:600">${esc(x.product_name)}</div>
            <div>${esc(x.shift_name)} - ${esc(x.line_name)}</div>
            <div>Prod. Date : ${esc(x.production_date)}</div>
            <div style="font-weight:600">${esc(x.kodifikasi)}</div></div>
          ${P.specs.map((sp, k) => `<div class="card spec"><h5>${k + 1}. ${esc(sp.specification_name)}</h5>
            ${sp.details.map((d, n) => `<label class="rtile" style="--rdo:var(--dark-purple)"><input type="radio" class="rdo" name="${esc(sp.specification_code)}" value="${n}" ${ans[sp.specification_code] === n ? 'checked' : ''}>${esc(d)}</label>`).join('')}</div>`).join('')}
        </div>
        <div class="bottombar" style="padding:8px"><button class="ebtn block purple" data-sub style="height:44px">Submit</button></div>`;
      Header.bind(app);
      app.querySelectorAll('.rdo').forEach((r) => r.addEventListener('change', () => { ans[r.name] = +r.value; Router.setArgs({ ...args, draft: ans }); }));
      const finish = () => CDialog.inputNote({
        title: 'Input Notes (Optional)', content: '', noteText: 'Enter your notes here', negativeButtonText: 'Cancel', positiveButtonText: 'Submit', value: x.note,
        onClicked: async (note, d) => {
          d.close(); CDialog.loading(); await DB.lag();
          const st = store(); const pn = st.session.panelis[args.i]; const pr = pn.products[args.j];
          if (pr.done) pr.revisi += 1;
          pr.answers = ans; pr.note = note.trim(); pr.done = true;
          if (pn.products.every((y) => y.done)) pn.end = U.stamp();
          save(st); CDialog.closeLoading(); Router.back();
        },
      });
      app.querySelector('[data-sub]').addEventListener('click', () => {
        if (P.specs.some((sp) => ans[sp.specification_code] === undefined)) {
          CDialog.confirmation({ title: 'Information', content: 'Data Sensory Ada yang Belum Terisi', negativeButtonText: 'Cancel', positiveButtonText: 'Lanjut', onClicked: (d) => { d.close(); finish(); } });
        } else finish();
      });
    },
  });
})();

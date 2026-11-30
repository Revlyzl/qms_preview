/* Finish Goods — ports lib/modules/finished_goods/pages: access (Preaparing Data), main (SPE list + create),
   menu, truck, material list, physique (form + samples) and sample. Local state = DB 'fg' { spe }. */
(function () {
  const { esc, icon } = U;
  const CF = CheckForm;

  const st = () => DB.get('fg');
  const put = (s) => DB.set('fg', s);
  const spe = (docno) => st().spe.find((x) => x.docno === docno);
  const upd = (docno, fn) => { const s = st(); const x = s.spe.find((y) => y.docno === docno); fn(x, s); put(s); return x; };
  const tag = (n) => (String(n).length === 12 ? 'SI EMKL' : 'SPE');
  const plantOk = (code) => String((Session.get(SessionCode.plant) || {}).sapCode || '').split(';').includes(code);

  function backHome() { MainService.setOnGoingModule(''); Router.offAll(Routes.homepage, { route: Routes.finishGoodAccess, title: 'Finish Goods' }); }

  Router.register(Routes.finishGoodAccess, {
    render(app) {
      MainService.setTheme('Finish Goods');
      app.innerHTML = `${Header.bar({ title: 'Preaparing Data', back: true })}
        <div class="loading-fill col" style="gap:14px"><img src="assets/finish_goods.gif" alt="" style="width:80%"><div style="font-weight:600">Fetching data . . .</div><span class="spinner"></span></div>`;
      Header.bind(app);
      this.timer = setTimeout(() => { MainService.setOnGoingModule(Routes.finishGood); Router.offAll(Routes.finishGood); }, 1300);
    },
    leave() { clearTimeout(this.timer); },
  });

  function exitMain() {
    CDialog.confirmation({ content: 'Anda akan keluar dari QMS Finish Goods dan kembali ke halaman awal', onClicked: (d) => { d.close(); backHome(); } });
  }

  Router.register(Routes.finishGood, {
    onBack() { exitMain(); return false; },
    render(app) {
      MainService.setTheme('Finish Goods');
      app.innerHTML = `${Header.bar({ back: true, titleHtml: `QMS Finish Goods<span class="sub">v. ${esc(MainService.currentVersion)}</span>` })}
        <div class="scroll" data-list style="padding:6px 0 90px"><div class="loading-fill" style="padding:40px"><span class="spinner"></span></div></div>
        <button class="fab red" data-fab aria-label="Create">${icon('add')}</button>`;
      Header.bind(app, { onBack: exitMain });
      app.querySelector('[data-fab]').addEventListener('click', () => CDialog.confirmation({
        title: 'Create Finish Goods', content: 'Anda akan memulai pengecekan tanpa visitor',
        onClicked: (d) => { d.close(); Router.go(Routes.finishGoodCreate); },
      }));
      DB.lag(250, 450).then(() => {
        const box = app.querySelector('[data-list]'); if (!box) return;
        const ls = st().spe.filter((x) => !x.is_submit && plantOk(x.plantcode));
        box.innerHTML = ls.length ? ls.map((x) => `<div class="card po-card tap" data-d="${esc(x.docno)}">
          <span class="avatar r25"><img src="assets/finishgoods.png" alt="" style="object-fit:contain"></span>
          <div class="grow"><span class="po-tag red">${tag(x.spenumber)} : ${esc(x.spenumber)}</span>
            ${U.kv('Docno', U.formatDocno(x.docno))}${U.kv('Date', x.createddate)}${U.kv('No. Pol', x.licenseno)}${U.kv('Plant', x.plant)}${U.kv('Ekspedisi', x.vendorcode)}</div></div>`).join('')
          : '<div class="empty col" style="gap:12px">No Data<button class="ebtn red" data-reload>Reload</button></div>';
        box.querySelectorAll('[data-d]').forEach((c) => c.addEventListener('click', () => Router.go(Routes.finishGoodMenu, { docno: c.dataset.d })));
        const rl = box.querySelector('[data-reload]'); if (rl) rl.addEventListener('click', () => Router.refresh());
      });
    },
  });

  Router.register(Routes.finishGoodCreate, {
    render(app, args) {
      const v = args.draft || { no: '', plant: String((Session.get(SessionCode.plant) || {}).sapCode).split(';')[0], eks: '' };
      const keep = () => Router.setArgs({ ...args, draft: v });
      app.innerHTML = `${Header.bar({ title: 'Create Finish Goods', back: true })}
        <div class="scroll" style="padding:12px">
          <div style="margin-bottom:12px"><div class="muted" style="font-size:12px">Nomor SPE/SI EMKL</div>
            <div class="ofwrap"><input class="of" data-k="no" value="${esc(v.no)}" style="padding-right:46px"><button class="ibtn" data-search style="position:absolute;right:0;top:0;height:44px;color:var(--primary)" aria-label="Cari SPE">${icon('search')}</button></div></div>
          <div style="margin-bottom:12px"><div class="muted" style="font-size:12px">Plant Code SAP</div>
            <select class="of" data-k="plant">${Seed.m_plant.map((p) => `<option value="${esc(p.sapCode)}" ${p.sapCode === v.plant ? 'selected' : ''}>${esc(p.sapCode)} - ${esc(p.plantName)}</option>`).join('')}</select></div>
          <div><div class="muted" style="font-size:12px">Nama Ekspedisi</div><input class="of" data-k="eks" value="${esc(v.eks)}"></div>
        </div>
        <div class="bottombar" style="padding:8px"><button class="ebtn block red" data-save style="height:44px">Create</button></div>`;
      Header.bind(app);
      app.querySelectorAll('[data-k]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { v[el.dataset.k] = el.value; keep(); }));
      app.querySelector('[data-search]').addEventListener('click', async () => {
        if (!v.no.trim()) { CSnackBar.show({ message: 'Mohon isi SPE terlebih dahulu' }); return; }
        CDialog.loading(); await DB.lag(); CDialog.closeLoading();
        v.eks = Seed.expedisi[v.no.length % Seed.expedisi.length]; keep(); Router.refresh();
        CDialog.info({ content: 'Nomor SPE berhasil ditemukan' });
      });
      app.querySelector('[data-save]').addEventListener('click', async () => {
        if (!v.no.trim() || !v.plant || !v.eks.trim()) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
        CDialog.loading(); await DB.lag();
        const s = st(); const docno = U.docno();
        s.spe.unshift({ docno, spenumber: v.no.trim().toUpperCase(), createddate: U.stamp(), licenseno: '-', plant: v.plant, plantcode: v.plant, vendorcode: v.eks.trim().toUpperCase(),
          cardno: '-', driver: '-', is_submit: false, truck: null, statusqc: '', notesqc: '',
          materials: Seed.fgMaterials.slice(0, 2).map((m, j) => ({ id_: j + 1, materialcode: m[0], materialname: m[1], quantity: String(m[2]), quantityuom: m[3], is_filled: null, is_passed: null, reason: '', answers: null, samples: null, decision: null })) });
        put(s); CDialog.closeLoading(); Router.off(Routes.finishGoodMenu, { docno });
      });
    },
  });

  Router.register(Routes.finishGoodMenu, {
    render(app, args) {
      const x = spe(args.docno); if (!x) { Router.back(); return; }
      const filled = x.materials.filter((m) => m.is_filled || m.is_passed).length;
      app.innerHTML = `${Header.bar({ title: `${tag(x.spenumber)} : ${x.spenumber}`, back: true })}
        <div class="scroll">
          ${CF.infoCard([['Docno', U.formatDocno(x.docno)], ['No. Kartu', x.cardno], ['Ekspedisi', x.vendorcode], ['No. Pol', x.licenseno]],
            [['Plant', x.plant], ['Entry Date', x.createddate], ['Driver', x.driver], ['Created By', (Session.user() || {}).name], ['Status', x.statusqc || '-'], ['Notes', x.notesqc || '-']], args.info)}
          <div class="card menu-check" data-go="truck"><img src="assets/truck.png" alt=""><span class="ttl">Check Truck</span>${x.truck ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
          <div class="card menu-check" data-go="mat"><img src="assets/incoming_fg.png" alt=""><span class="ttl">Check Material (${filled}/${x.materials.length})</span>${filled === x.materials.length ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
        </div>
        <button class="sbtn ${filled ? '' : 'grey'}" data-submit>Submit</button>`;
      Header.bind(app);
      app.querySelector('[data-info]').addEventListener('click', () => { Router.setArgs({ ...args, info: !args.info }); Router.refresh(); });
      app.querySelector('[data-go="truck"]').addEventListener('click', () => Router.go(Routes.finishGoodTruck, { docno: x.docno }));
      app.querySelector('[data-go="mat"]').addEventListener('click', () => Router.go(Routes.finishGoodMaterial, { docno: x.docno }));
      app.querySelector('[data-submit]').addEventListener('click', () => {
        if (!filled) { CDialog.info({ content: 'Harap isi minimal 1 pengecekan material' }); return; }
        CF.decide({
          content: 'Pilish keputusan akhir pengecekan',
          onDone: async (ok, reason) => {
            CDialog.loading(); await DB.lag(700, 1000);
            upd(x.docno, (y) => { y.is_submit = true; y.statusqc = ok ? 'APPROVED' : 'REJECTED'; y.notesqc = reason; });
            DB.addHistory('Finish Goods', { plant_code: x.plantcode, plant_name: (Seed.m_plant.find((p) => p.sapCode === x.plantcode) || {}).plantName, docno: x.docno, end_check: U.stamp(),
              no_spe: x.spenumber, license_no: x.licenseno, qc: (Session.user() || {}).name, version: MainService.currentVersion, is_reject: ok ? 'false' : 'true', material: x.materials.map((m) => m.materialname).join(';') });
            CDialog.closeLoading(); Router.backTo(Routes.finishGood);
            setTimeout(() => CSnackBar.show({ title: 'Informasi', message: `${tag(x.spenumber)} ${x.spenumber} berhasil di${ok ? 'approve' : 'reject'}.`, ic: 'check_circle' }), 60);
          },
        });
      });
    },
  });

  Router.register(Routes.finishGoodTruck, {
    render(app, args) {
      const x = spe(args.docno);
      const qs = Seed.checkTruck.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, x.truck);
      const paint = () => {
        app.innerHTML = `${Header.bar({ title: 'Check Truck', back: true })}<div class="scroll">${CF.list(qs, ans, { module: 'Finish Goods' })}</div><button class="sbtn" data-submit>Submit</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Finish Goods', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          CDialog.confirmation({ content: 'Submit data yang sudah di input?', onClicked: async (d) => {
            d.close(); CDialog.loading(); await DB.lag(); upd(x.docno, (y) => { y.truck = ans; }); CDialog.closeLoading(); Router.back();
          } });
        });
      };
      paint();
    },
  });

  Router.register(Routes.finishGoodMaterial, {
    render(app, args) {
      const x = spe(args.docno);
      app.innerHTML = `${Header.bar({ title: 'Check Material', back: true })}
        <div class="scroll" style="padding:6px 0">${x.materials.map((m, i) => `
          <div class="card po-card tap" data-i="${i}"><span class="avatar r25"><img src="assets/incoming_fg.png" alt="" style="object-fit:contain"></span>
            <div class="grow"><div class="row" style="align-items:flex-start;gap:8px"><div class="grow"><div style="font-weight:700">${esc(m.materialname)}</div><div class="muted" style="font-size:12px">${esc(m.materialcode)}</div></div>
              ${m.is_passed ? '<span class="status-chip" style="color:var(--primary)">P A S S</span>' : m.is_filled ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
              <div style="margin-top:6px">${U.kv('Quantity', `${U.formatNumber(m.quantity)} ${m.quantityuom}`)}${U.kv('Status', m.decision === true ? 'APPROVED' : m.decision === false ? 'REJECTED' : '-', { color: m.decision === false ? 'var(--primary)' : m.decision ? 'var(--success)' : '' })}</div></div></div>`).join('')}</div>`;
      Header.bind(app);
      app.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => {
        const m = x.materials[+el.dataset.i];
        if (m.is_passed) { CDialog.notes({ content: m.reason }); return; }
        Router.go(Routes.finishGoodPhysique, { docno: x.docno, i: +el.dataset.i });
      }));
    },
  });

  const SAMPLES = 3;

  Router.register(Routes.finishGoodPhysique, {
    render(app, args) {
      const x = spe(args.docno); const m = x.materials[args.i];
      const qs = Seed.fgPhysique.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, m.answers);
      const samples = m.samples || Array.from({ length: SAMPLES }, () => ({ ok: null, answers: null }));
      const paint = () => {
        app.innerHTML = `${Header.bar({ back: true, titleHtml: `<span style="font-size:14px">${esc(m.materialname)}</span>`, actions: CF.passChip(true) })}
          <div class="scroll">${CF.list(qs, ans, { module: 'Finish Goods' })}
            <div class="sec-h">Check Material</div>
            ${samples.map((s, k) => `<div class="card sample-card" data-k="${k}"><img src="assets/packaging_box.png" alt=""><span class="grow" style="font-weight:600">Sample ${k + 1}</span>${CF.statusChip(s.ok)}</div>`).join('')}
            <div style="height:10px"></div></div>
          <button class="sbtn ${m.is_filled ? 'blue' : ''}" data-submit>${m.is_filled ? 'Update' : 'Submit'}</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Finish Goods', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-pass]').addEventListener('click', () => CF.askPass('Alasan Pass (tidak boleh kosong)', async (reason) => {
          CDialog.loading(); await DB.lag();
          upd(x.docno, (y) => { const mm = y.materials[args.i]; mm.is_passed = true; mm.reason = reason; mm.is_filled = null; });
          CDialog.closeLoading(); Router.back();
        }));
        app.querySelectorAll('[data-k]').forEach((el) => el.addEventListener('click', () => {
          upd(x.docno, (y) => { if (!y.materials[args.i].samples) y.materials[args.i].samples = samples; });
          Router.go(Routes.finishGoodSample, { docno: x.docno, i: args.i, k: +el.dataset.k });
        }));
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          if (samples.some((s) => s.ok === null)) { CDialog.info({ content: 'Harap mengisi seluruh sample' }); return; }
          CF.decide({
            content: 'Pilih Keputusan Terakhir Pengecekan',
            onDone: async (ok, reason) => {
              CDialog.loading(); await DB.lag();
              upd(x.docno, (y) => { const mm = y.materials[args.i]; mm.answers = ans; mm.is_filled = true; mm.is_passed = null; mm.decision = ok; mm.reason = reason; });
              CDialog.closeLoading(); Router.back();
            },
          });
        });
      };
      paint();
    },
  });

  Router.register(Routes.finishGoodSample, {
    render(app, args) {
      const x = spe(args.docno); const s = x.materials[args.i].samples[args.k];
      const qs = Seed.fgSample.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, s.answers);
      const paint = () => {
        app.innerHTML = `${Header.bar({ title: `Sample ${args.k + 1}`, back: true })}<div class="scroll">${CF.list(qs, ans, { module: 'Finish Goods' })}</div>
          <button class="sbtn ${s.ok !== null ? 'blue' : ''}" data-submit>${s.ok !== null ? 'Update' : 'Submit'}</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Finish Goods', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          const decide = (ok) => async () => {
            CDialog.loading(); await DB.lag();
            upd(x.docno, (y) => { y.materials[args.i].samples[args.k] = { ok, answers: ans }; });
            CDialog.closeLoading(); Router.back();
          };
          CDialog.confirmation({
            content: `Pilih keputusan akhir untuk sample ${args.k + 1}`, negativeButtonText: 'Reject', positiveButtonText: 'Approve',
            onCancel: (d) => { d.close(); decide(false)(); }, onClicked: (d) => { d.close(); decide(true)(); },
          });
        });
      };
      paint();
    },
  });
})();

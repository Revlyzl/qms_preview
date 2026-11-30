/* Incoming — ports lib/modules/incoming/pages: access_incoming, incoming_main, incoming_create, incoming_menu,
   incoming_truck, incoming_material, incoming_material_detail (RM), incoming_packaging_detail (PM),
   incoming_lab and incoming_lab_detail. Local state = DB 'incoming' { visitors, labs }. */
(function () {
  const { esc, icon } = U;
  const CF = CheckForm;
  const TYPES = [['RM', 'QC: Raw Material'], ['PM', 'QC: Packaging Material'], ['LAB', 'QC: Lab']];

  const st = () => DB.get('incoming');
  const put = (s) => DB.set('incoming', s);
  const visitor = (docno) => st().visitors.find((v) => v.docno === docno);
  const updV = (docno, fn) => { const s = st(); const v = s.visitors.find((x) => x.docno === docno); fn(v, s); put(s); return v; };
  const lab = (docno) => st().labs.find((l) => l.docno_t_material === docno);
  const updL = (docno, fn) => { const s = st(); const l = s.labs.find((x) => x.docno_t_material === docno); fn(l, s); put(s); return l; };
  const type = () => Session.get(SessionCode.incomingType, 'RM');
  const plantOk = (code) => String((Session.get(SessionCode.plant) || {}).sapCode || '').split(';').includes(code);

  function backHome() {
    MainService.setOnGoingModule('');
    Router.offAll(Routes.homepage, { route: Routes.incoming, title: 'Incoming' });
  }

  /* ---------------- Access: "Preparation / Downloading data.." ---------------- */
  Router.register(Routes.incoming, {
    render(app) {
      MainService.setTheme('Incoming');
      app.innerHTML = `${Header.bar({ title: 'Preparation', back: true })}
        <div class="loading-fill col" style="gap:14px"><img src="assets/incoming.gif" alt="" style="width:70%"><div style="font-weight:600">Downloading data..</div><span class="spinner"></span></div>`;
      Header.bind(app);
      this.timer = setTimeout(() => { MainService.setOnGoingModule(Routes.incomingMain); Router.offAll(Routes.incomingMain); }, 1300);
    },
    leave() { clearTimeout(this.timer); },
  });

  /* ---------------- Main list ---------------- */
  function exitMain() {
    CDialog.confirmation({ content: 'Anda akan keluar dari QMS Incoming dan kembali ke halaman awal', onClicked: (d) => { d.close(); backHome(); } });
  }

  Router.register(Routes.incomingMain, {
    onBack() { exitMain(); return false; },
    render(app) {
      MainService.setTheme('Incoming');
      const t = type();
      const user = Session.user() || {};
      app.innerHTML = `${Header.bar({ back: true, titleHtml: `${esc(user.name || '')}<span class="sub">QMS Incoming  (v. ${esc(MainService.currentVersion)})</span>` })}
        <div class="mod-select"><select class="of" data-type aria-label="Jenis pengecekan">${TYPES.map(([k, l]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="scroll" data-list style="padding-bottom:90px"><div class="loading-fill" style="padding:40px"><span class="spinner"></span></div></div>
        ${t === 'LAB' ? '' : `<button class="fab gold" data-fab aria-label="Create">${icon('assignment_add')}</button>`}`;
      Header.bind(app, { onBack: exitMain });
      app.querySelector('[data-type]').addEventListener('change', (e) => { Session.set(SessionCode.incomingType, e.target.value); Router.refresh(); });
      const fab = app.querySelector('[data-fab]');
      if (fab) fab.addEventListener('click', () => CDialog.info({
        title: `Create Incoming ${t}`, content: 'Anda akan memulai pengecekan tanpa visitor', buttonText: 'Create',
        onClicked: (d) => { d.close(); Router.go(Routes.incomingCreate, { type: t }); },
      }));

      DB.lag(250, 450).then(() => {
        const box = app.querySelector('[data-list]');
        if (!box) return;
        const s = st();
        if (t === 'LAB') {
          const ls = s.labs.filter((l) => !l.is_submit && plantOk(l.plantcode));
          box.innerHTML = ls.length ? ls.map((l) => `<div class="card po-card tap" data-lab="${esc(l.docno_t_material)}">
            <span class="avatar r25"><img src="assets/${l.materialtypecode === 'PM' ? 'packaging_box' : 'material'}.png" alt="" style="object-fit:contain"></span>
            <div class="grow"><div style="font-weight:700">${esc(l.matname)}</div><div class="muted" style="font-size:12px;margin-bottom:4px">${esc(l.matnr)}</div>
              ${U.kv('Docno', U.formatDocno(l.docno_t_material))}${U.kv('Entry Date', l.createddate)}${U.kv('No. Pol', l.licenseno)}${U.kv('No. PO', l.po)}${U.kv('Quantity RM', U.formatNumber(l.quantity))}${U.kv('Vendor', l.vendorcode)}</div></div>`).join('') : noData();
        } else {
          const vs = s.visitors.filter((v) => v.type === t && !v.is_submit && plantOk(v.plantcode));
          box.innerHTML = vs.length ? vs.map((v) => `<div class="card po-card tap" data-v="${esc(v.docno)}">
            <span class="avatar r25"><img src="assets/truck2.png" alt="" style="object-fit:contain"></span>
            <div class="grow"><span class="po-tag">PO : ${esc(v.po)}</span>
              ${U.kv('No. Visitor', v.docno)}${U.kv('Entry Date', v.createddate)}${U.kv('No. Kartu', v.cardno)}${U.kv('No. Pol', v.licenseno)}${U.kv('Vendor', v.vendorcode)}${U.kv('Plant', v.plantname)}</div></div>`).join('') : noData();
        }
        box.querySelectorAll('[data-v]').forEach((c) => c.addEventListener('click', () => Router.go(Routes.incomingMenu, { docno: c.dataset.v })));
        box.querySelectorAll('[data-lab]').forEach((c) => c.addEventListener('click', () => Router.go(Routes.incomingLab, { docno: c.dataset.lab })));
        const rl = box.querySelector('[data-reload]'); if (rl) rl.addEventListener('click', () => Router.refresh());
      });
      function noData() { return `<div class="empty col" style="gap:12px">No Data<button class="ebtn" data-reload style="background:var(--gold)">Reload</button></div>`; }
    },
  });

  /* ---------------- Create visitor / Add material ---------------- */
  Router.register(Routes.incomingCreate, {
    render(app, args) {
      const t = args.type || 'RM';
      const add = !!args.addTo;
      const v = args.draft || { po: '', plant: (String((Session.get(SessionCode.plant) || {}).sapCode).split(';')[0]), vendor: '', code: '', name: '', jenis: 'Karton', qty: '', unit: '' };
      const keep = () => Router.setArgs({ ...args, draft: v });
      const fld = (label, key, extra = '') => `<div style="margin-bottom:12px"><div class="muted" style="font-size:12px">${label}</div><input class="of" data-k="${key}" value="${esc(v[key])}" ${extra}></div>`;
      app.innerHTML = `${Header.bar({ title: add ? `Add Material ${t}` : `Create Incoming ${t}`, back: true })}
        <div class="scroll" style="padding:12px">
          ${add ? '' : `<div class="sec-h">Visitor</div>
          <div style="margin-bottom:12px"><div class="muted" style="font-size:12px">Nomor PO</div>
            <div class="ofwrap"><input class="of" data-k="po" inputmode="numeric" value="${esc(v.po)}" style="padding-right:46px"><button class="ibtn" data-search style="position:absolute;right:0;top:0;height:44px;color:var(--gold)" aria-label="Cari PO">${icon('search')}</button></div></div>
          <div style="margin-bottom:12px"><div class="muted" style="font-size:12px">Plant Code SAP</div>
            <select class="of" data-k="plant">${Seed.m_plant.map((p) => `<option value="${esc(p.sapCode)}" ${p.sapCode === v.plant ? 'selected' : ''}>${esc(p.sapCode)} - ${esc(p.plantName)}</option>`).join('')}</select></div>
          ${fld('Nama Vendor', 'vendor')}`}
          <div class="sec-h">Material</div>
          ${fld('Material Code', 'code')}${fld('Material Name', 'name')}
          ${t === 'PM' ? `<div style="margin-bottom:12px"><div class="muted" style="font-size:12px">Jenis Material</div><select class="of" data-k="jenis">${['Karton', 'Plastik Film', 'Label'].map((j) => `<option ${j === v.jenis ? 'selected' : ''}>${j}</option>`).join('')}</select></div>` : ''}
          ${fld('Quantity', 'qty', 'inputmode="numeric"')}${fld('Unit (KG, RLL, PCS, etc)', 'unit')}
        </div>
        <div class="bottombar" style="padding:8px"><button class="ebtn block" data-save style="height:44px;background:var(--gold)">${add ? 'Add' : 'Create'}</button></div>`;
      Header.bind(app);
      app.querySelectorAll('[data-k]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { v[el.dataset.k] = el.value; keep(); }));
      const sb = app.querySelector('[data-search]');
      if (sb) sb.addEventListener('click', async () => {
        if (!v.po.trim()) { CSnackBar.show({ message: 'Mohon isi PO terlebih dahulu' }); return; }
        CDialog.loading(); await DB.lag();
        CDialog.closeLoading();
        const known = st().visitors.find((x) => x.po === v.po.trim());
        v.vendor = known ? known.vendorcode : Seed.vendors[v.po.length % Seed.vendors.length];
        keep(); Router.refresh();
        CDialog.info({ content: 'Nomor PO berhasil ditemukan' });
      });
      app.querySelector('[data-save]').addEventListener('click', async () => {
        const need = add ? ['code', 'name', 'qty', 'unit'] : ['po', 'plant', 'vendor', 'code', 'name', 'qty', 'unit'];
        if (need.some((k) => !String(v[k]).trim())) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
        CDialog.loading(); await DB.lag();
        const s = st();
        const plant = Seed.m_plant.find((p) => p.sapCode === v.plant) || Seed.m_plant[0];
        const mat = (id) => ({ id_: id, materialcode: v.code.trim().toUpperCase(), materialname: v.name.trim().toUpperCase(), quantity: v.qty.trim(), quantityuom: v.unit.trim().toUpperCase(),
          jenis: t === 'PM' ? v.jenis : '', vendorcode: 'V-NEW', vendorname: v.vendor || '-', plantname: plant.plantName, is_filled: null, is_passed: null, reason: '', answers: null, answersCM: null, decision: null });
        if (add) {
          const vis = s.visitors.find((x) => x.docno === args.addTo);
          vis.materials.push(mat(vis.materials.length + 1));
          put(s); CDialog.closeLoading(); Router.back(); return;
        }
        const docno = `VST${U.ymd().replace(/-/g, '').slice(2)}${U.pad(s.visitors.length + 40, 3)}`;
        s.visitors.unshift({ docno, type: t, po: v.po.trim(), cardno: '-', licenseno: '-', vendorcode: v.vendor.trim().toUpperCase(), plant: plant.sapCode, plantcode: plant.sapCode,
          plantname: plant.plantName, createddate: U.stamp(), driver: '-', is_submit: false, truck: null, statusqc: '', notesqc: '', materials: [mat(1)] });
        put(s); CDialog.closeLoading();
        Router.off(Routes.incomingMenu, { docno });
      });
    },
  });

  /* ---------------- Menu (PO) ---------------- */
  Router.register(Routes.incomingMenu, {
    render(app, args) {
      const v = visitor(args.docno);
      if (!v) { Router.back(); return; }
      const filled = v.materials.filter((m) => m.is_filled || m.is_passed).length;
      const ready = filled > 0;
      app.innerHTML = `${Header.bar({ title: `PO : ${v.po}`, back: true, actions: `<button class="ibtn" data-edit aria-label="Edit nomor po">${icon('edit')}</button>` })}
        <div class="scroll">
          ${CF.infoCard([['Docno', v.docno], ['No. Kartu', v.cardno], ['Vendor', v.vendorcode], ['No. Pol', v.licenseno]],
            [['Plant', v.plantname], ['Entry Date', v.createddate], ['Driver', v.driver], ['Created By', (Session.user() || {}).name], ['Material Type', v.type], ['Activity', 'QC Incoming'], ['Status', v.statusqc || '-'], ['Notes', v.notesqc || '-']], args.info)}
          <div class="card menu-check" data-go="truck"><img src="assets/truck.png" alt=""><span class="ttl">Check Truck</span>${v.truck ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
          <div class="card menu-check" data-go="mat"><img src="assets/material.png" alt=""><span class="ttl">${v.type === 'RM' ? 'Check Physique Material' : 'Check Material'} (${filled}/${v.materials.length})</span>${filled === v.materials.length ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
        </div>
        <button class="sbtn ${ready ? '' : 'grey'}" data-submit>Submit</button>`;
      Header.bind(app);
      app.querySelector('[data-info]').addEventListener('click', () => { Router.setArgs({ ...args, info: !args.info }); Router.refresh(); });
      app.querySelector('[data-edit]').addEventListener('click', () => CDialog.inputNote({
        content: 'Edit nomor po', noteText: 'Nomor PO', numeric: true, value: v.po,
        onClicked: (val, d) => { if (!val.trim()) { CSnackBar.show({ message: 'Mohon isi PO terlebih dahulu' }); return; } d.close(); updV(v.docno, (x) => { x.po = val.trim(); }); Router.refresh(); },
      }));
      app.querySelector('[data-go="truck"]').addEventListener('click', () => Router.go(Routes.incomingTruck, { docno: v.docno }));
      app.querySelector('[data-go="mat"]').addEventListener('click', () => Router.go(Routes.incomingMaterial, { docno: v.docno }));
      app.querySelector('[data-submit]').addEventListener('click', () => {
        if (!ready) { CDialog.info({ content: 'Harap isi minimal 1 pengecekan material' }); return; }
        CF.decide({
          content: 'Pilih keputusan akhir untuk pengecekan ini',
          reasonText: (ok) => `Alasan ${ok ? 'approve' : 'reject'}`,
          onDone: async (ok, reason) => {
            CDialog.loading(); await DB.lag(700, 1000);
            updV(v.docno, (x) => { x.is_submit = true; x.statusqc = ok ? 'APPROVED' : 'REJECTED'; x.notesqc = reason; });
            DB.addHistory('Incoming', { plant_code: v.plantcode, plant_name: v.plantname, docno: U.docno(), end_check: U.stamp(), end_lab: '', no_po: v.po, license_no: v.licenseno,
              qc: (Session.user() || {}).name, qc_lab: '-', version: MainService.currentVersion, is_reject: ok ? 'false' : 'true', material: v.materials.map((m) => m.materialname).join(';'), materialType: v.type });
            CDialog.closeLoading();
            Router.backTo(Routes.incomingMain);
            setTimeout(() => CSnackBar.show({ title: 'Informasi', message: `PO ${v.po} berhasil di${ok ? 'approve' : 'reject'}.`, ic: 'check_circle' }), 60);
          },
        });
      });
    },
  });

  /* ---------------- Check Truck ---------------- */
  Router.register(Routes.incomingTruck, {
    render(app, args) {
      const v = visitor(args.docno);
      const qs = Seed.checkTruck.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, v.truck);
      const paint = () => {
        app.innerHTML = `${Header.bar({ title: 'Check Truck', back: true })}<div class="scroll">${CF.list(qs, ans, { module: 'Incoming' })}</div><button class="sbtn" data-submit>Submit</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Incoming', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          CDialog.confirmation({ content: 'Submit Data Yang Sudah Diinput?', onClicked: async (d) => {
            d.close(); CDialog.loading(); await DB.lag(); updV(v.docno, (x) => { x.truck = ans; }); CDialog.closeLoading(); Router.back();
          } });
        });
      };
      paint();
    },
  });

  /* ---------------- Material list ---------------- */
  Router.register(Routes.incomingMaterial, {
    render(app, args) {
      const v = visitor(args.docno);
      app.innerHTML = `${Header.bar({ title: v.type === 'RM' ? 'Check Physique Material' : 'Check Material', back: true })}
        <div class="scroll" style="padding:6px 0 90px">${v.materials.map((m, i) => `
          <div class="card po-card tap" data-i="${i}">
            <span class="avatar r25"><img src="assets/${v.type === 'PM' ? 'packaging_box' : 'material'}.png" alt="" style="object-fit:contain"></span>
            <div class="grow"><div class="row" style="align-items:flex-start;gap:8px"><div class="grow"><div style="font-weight:700">${esc(m.materialname)}</div><div class="muted" style="font-size:12px">${esc(m.materialcode)}</div></div>
              ${m.is_passed ? '<span class="status-chip" style="color:var(--primary)">P A S S</span>' : m.is_filled ? `<span class="ms fill" style="color:var(--success)">check_circle</span>` : ''}</div>
              <div style="margin-top:6px">${U.kv('Plant', m.plantname)}${U.kv('Quantitiy PO', `${U.formatNumber(m.quantity)} ${m.quantityuom}`)}${U.kv('Vendor', m.vendorname)}${U.kv('Vendor Code', m.vendorcode)}</div></div></div>`).join('')}</div>
        <button class="fab gold" data-add aria-label="Add material">${icon('add')}</button>`;
      Header.bind(app);
      app.querySelector('[data-add]').addEventListener('click', () => Router.go(Routes.incomingCreate, { type: v.type, addTo: v.docno }));
      app.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => {
        const m = v.materials[+el.dataset.i];
        if (m.is_passed) { CDialog.notes({ content: m.reason }); return; }
        Router.go(v.type === 'PM' ? Routes.incomingPackagingDetail : Routes.incomingMaterialDetail, { docno: v.docno, i: +el.dataset.i });
      }));
    },
  });

  function passFlow(v, i) {
    CF.askPass('Reason Pass (tidak boleh kosong)', async (reason) => {
      CDialog.loading(); await DB.lag();
      updV(v.docno, (x) => { const m = x.materials[i]; m.is_passed = true; m.reason = reason; m.is_filled = null; });
      CDialog.closeLoading(); Router.back();
    });
  }

  /* ---------------- Material detail (RM) ---------------- */
  Router.register(Routes.incomingMaterialDetail, {
    render(app, args) {
      const v = visitor(args.docno); const m = v.materials[args.i];
      const qs = Seed.checkPhysiqueRM.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, m.answers);
      const paint = () => {
        app.innerHTML = `${Header.bar({ back: true, titleHtml: `<span style="font-size:15px">${esc(m.materialname)}</span>`, actions: CF.passChip(false) })}
          <div class="scroll">${CF.list(qs, ans, { module: 'Incoming' })}</div><button class="sbtn" data-submit>Submit</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Incoming', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-pass]').addEventListener('click', () => passFlow(v, args.i));
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          const go = () => CDialog.confirmation({ content: 'Submit Data Yang Sudah Diinput?', onClicked: async (d) => {
            d.close(); CDialog.loading(); await DB.lag();
            updV(v.docno, (x) => { const mm = x.materials[args.i]; mm.answers = ans; mm.is_filled = true; mm.is_passed = null; });
            CDialog.closeLoading(); Router.back();
          } });
          if (m.is_filled) CDialog.confirmation({ content: 'Ubah data yang sudah disubmit?', onClicked: (d) => { d.close(); go(); } }); else go();
        });
      };
      paint();
    },
  });

  /* ---------------- Packaging detail (PM) with AQL ---------------- */
  const AQL_HEAD = { CRTCL: 'Cricital (4%)', MJR: 'Major (6.5%)', MNR: 'Minor (10%)', '-': 'Detail, Dimensi & Berat' };

  Router.register(Routes.incomingPackagingDetail, {
    render(app, args) {
      const v = visitor(args.docno); const m = v.materials[args.i];
      const phys = Seed.checkPhysiquePM.map(CF.toQ);
      const cm = Seed.checkMaterialPM.map(CF.toQ);
      const qs = phys.concat(cm);
      const ans = args.draft || CF.answersFor(qs, m.answers);
      ans[0].v = m.materialcode; ans[1].v = m.materialname; ans[2].v = m.quantity;
      if (m.jenis && !ans[3].v) ans[3].v = m.jenis;
      const paint = () => {
        let html = `<div class="sec-h">Check Physique</div>${CF.list(phys, ans, { module: 'Incoming' })}<div class="sec-h">Check Material</div>`;
        ['CRTCL', 'MJR', 'MNR', '-'].forEach((lvl) => {
          html += `<div style="padding:8px 10px;font-weight:700;color:var(--text-black)">${AQL_HEAD[lvl]}</div>`;
          cm.forEach((q, k) => { if (q.aql === lvl) html += `<div class="frow" style="padding:6px 0">${Form.row(q, phys.length + k, ans[phys.length + k], { module: 'Incoming' })}</div>`; });
        });
        app.innerHTML = `${Header.bar({ back: true, titleHtml: `<span style="font-size:15px">${esc(m.materialname)}</span>`, actions: CF.passChip(false) })}
          <div class="scroll">${html}</div><button class="sbtn" data-submit>Submit</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Incoming', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        const jenis = app.querySelector('[data-s="3"]');
        if (jenis) {
          let prev = ans[3].v;
          jenis.addEventListener('change', () => {
            const nv = jenis.value; ans[3].v = prev; jenis.value = prev;
            CDialog.confirmation({ title: 'Ubah jenis material?', content: 'Data yang sudah diinput sebelumnya akan dihapus.', onClicked: (d) => {
              d.close(); ans[3].v = nv; prev = nv; for (let k = phys.length; k < qs.length; k++) ans[k] = Form.newAnswer(qs[k]); Router.setArgs({ ...args, draft: ans }); paint();
            } });
          });
        }
        app.querySelector('[data-pass]').addEventListener('click', () => passFlow(v, args.i));
        app.querySelector('[data-submit]').addEventListener('click', submit);
      };
      function submit() {
        if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
        const qty = Number(m.quantity) || 0;
        const total = { CRTCL: 0, MJR: 0, MNR: 0 };
        cm.forEach((q, k) => { if (total[q.aql] !== undefined) total[q.aql] += Number(ans[phys.length + k].v) || 0; });
        const sum = total.CRTCL + total.MJR + total.MNR;
        const lim = (lvl) => Seed.m_aql.find((a) => a.defect_code === lvl && qty >= a.min && qty <= a.max) || { accept: 0, reject: 1 };
        const rejectLvl = ['CRTCL', 'MJR', 'MNR'].find((l) => total[l] >= lim(l).reject);
        let content; let content2; let color;
        if (sum === 0) { content = 'Tidak ada temuan, apakah anda ingin melakukan'; content2 = 'approve?'; color = 'var(--success)'; }
        else {
          const l = rejectLvl || ['CRTCL', 'MJR', 'MNR'].reduce((x, y) => (total[y] > total[x] ? y : x)); const a = lim(l);
          content = `Total temuan / finding: ${total[l]} (${AQL_HEAD[l]})\nAccept / Reject: ${a.accept} / ${a.reject}\n\nApakah anda ingin melakukan`;
          content2 = rejectLvl ? 'reject?' : 'approve?'; color = rejectLvl ? '' : 'var(--success)';
        }
        CF.decide({
          content, content2, content2Color: color, reasonText: 'Alasan keputusan (tidak boleh kosong)',
          onDone: async (ok, reason) => {
            CDialog.loading(); await DB.lag();
            updV(v.docno, (x) => { const mm = x.materials[args.i]; mm.answers = ans; mm.is_filled = true; mm.is_passed = null; mm.decision = ok; mm.reason = reason; mm.jenis = ans[3].v; });
            CDialog.closeLoading(); Router.back();
          },
        });
      }
      paint();
    },
  });

  /* ---------------- Lab ---------------- */
  Router.register(Routes.incomingLab, {
    render(app, args) {
      const l = lab(args.docno);
      if (!l) { Router.back(); return; }
      const st0 = l.lab || { aql: '', samples: [] };
      app.innerHTML = `${Header.bar({ back: true, titleHtml: `<span style="font-size:15px">${esc(l.matname)}</span>` })}
        <div class="scroll" style="padding:10px 0">
          <div style="padding:0 12px"><div class="muted" style="font-size:12px">Quantity Incoming</div><input class="of" readonly value="${esc(U.formatNumber(l.quantity))}" style="color:#757575"></div>
          <div style="padding:12px"><div class="muted" style="font-size:12px">AQL Sampling</div>
            <select class="of" data-aql><option value="" ${!st0.aql ? 'selected' : ''} disabled>Pilih AQL</option>${['Weak', 'Normal'].map((a) => `<option ${a === st0.aql ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
          <div class="card menu-check" data-gen style="margin:0 12px"><img src="assets/sample.png" alt=""><span class="ttl">Generate Sample</span>${icon('arrow_forward_ios', 'sm')}</div>
          ${st0.samples.length ? `<div class="sec-h">Total Sample : ${st0.samples.length}</div>${st0.samples.map((s, i) => `
            <div class="card sample-card" data-i="${i}"><img src="assets/lab.png" alt=""><span class="grow" style="font-weight:600">Sample ${i + 1}</span>${CF.statusChip(s.ok)}</div>`).join('')}` : ''}
        </div>
        <button class="sbtn ${st0.samples.length && st0.samples.every((s) => s.ok !== null) ? '' : 'grey'}" data-sub>Submit</button>`;
      Header.bind(app);
      const sel = app.querySelector('[data-aql]');
      sel.addEventListener('change', () => {
        const nv = sel.value;
        if (st0.samples.length) {
          sel.value = st0.aql;
          CDialog.confirmation({ content: 'Ubah aql sampling?', onClicked: (d) => { d.close(); updL(l.docno_t_material, (x) => { x.lab = { aql: nv, samples: [] }; }); Router.refresh(); } });
        } else { updL(l.docno_t_material, (x) => { x.lab = { aql: nv, samples: [] }; }); Router.refresh(); }
      });
      app.querySelector('[data-gen]').addEventListener('click', () => {
        const cur = lab(l.docno_t_material).lab;
        if (!cur || !cur.aql) { CDialog.info({ content: 'Pilih jenis AQL terlebih dahulu' }); return; }
        const row = Seed.labAql.find((a) => a.defect_name === cur.aql && l.quantity >= a.min && l.quantity <= a.max);
        const make = () => { updL(l.docno_t_material, (x) => { x.lab.samples = Array.from({ length: row.sample }, () => ({ ok: null, answers: null })); x.lab.reject = row.reject; }); Router.refresh(); };
        if (cur.samples.length) CDialog.confirmation({ content: 'Ubah aql sampling?', onClicked: (d) => { d.close(); make(); } }); else make();
      });
      app.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => Router.go(Routes.incomingLabDetail, { docno: l.docno_t_material, i: +el.dataset.i })));
      app.querySelector('[data-sub]').addEventListener('click', () => {
        const cur = lab(l.docno_t_material).lab;
        if (!cur || !cur.samples.length || cur.samples.some((s) => s.ok === null)) { CDialog.info({ content: 'Harap lakukan pengecekan untuk seluruh sample' }); return; }
        const rej = cur.samples.filter((s) => s.ok === false).length;
        const over = rej >= (cur.reject || 1);
        CF.decide({
          content: over ? `Total sample reject melebihi batas standard (${cur.reject}), apakah anda ingin melakukan` : 'Pilih keputusan akhir pengecekan lab',
          content2: over ? 'reject?' : '',
          onDone: async (ok, reason) => {
            CDialog.loading(); await DB.lag(700, 1000);
            updL(l.docno_t_material, (x) => { x.is_submit = true; x.lab.decision = ok; x.lab.reason = reason; });
            DB.addHistory('Incoming', { plant_code: l.plantcode, plant_name: (Seed.m_plant.find((p) => p.sapCode === l.plantcode) || {}).plantName, docno: l.docno_t_material, end_check: l.createddate, end_lab: U.stamp(),
              no_po: l.po, license_no: l.licenseno, qc: '-', qc_lab: (Session.user() || {}).name, version: MainService.currentVersion, is_reject: ok ? 'false' : 'true', material: l.matname, materialType: 'LAB' });
            CDialog.closeLoading(); Router.backTo(Routes.incomingMain);
          },
        });
      });
    },
  });

  Router.register(Routes.incomingLabDetail, {
    render(app, args) {
      const l = lab(args.docno); const s = l.lab.samples[args.i];
      const qs = Seed.labParams.map(CF.toQ);
      const ans = args.draft || CF.answersFor(qs, s.answers);
      const paint = () => {
        app.innerHTML = `${Header.bar({ title: `Sample ${args.i + 1}`, back: true })}<div class="scroll">${CF.list(qs, ans, { module: 'Incoming' })}</div><button class="sbtn" data-submit>Submit</button>`;
        Header.bind(app);
        Form.bind(app, qs, ans, { module: 'Incoming', onChange: () => Router.setArgs({ ...args, draft: ans }), rerender: paint });
        app.querySelector('[data-submit]').addEventListener('click', () => {
          if (!CF.filled(qs, ans)) { CSnackBar.show({ message: 'Mohon mengisi seluruh data' }); return; }
          const oos = ans.some((a) => a.oos);
          CDialog.confirmation({
            content: oos ? 'Ada parameter out of standard, apakah anda ingin melakukan reject?' : 'Pilih keputusan akhir lab',
            negativeButtonText: 'Reject', positiveButtonText: 'Approve',
            onCancel: (d) => { d.close(); done(false); }, onClicked: (d) => { d.close(); done(true); },
          });
        });
      };
      async function done(ok) {
        CDialog.loading(); await DB.lag();
        updL(l.docno_t_material, (x) => { x.lab.samples[args.i] = { ok, answers: ans }; });
        CDialog.closeLoading(); Router.back();
      }
      paint();
    },
  });
})();

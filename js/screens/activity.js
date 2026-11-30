/* Task Activity + Input Task — ports lib/modules/field/pages/menu_activity (ActivityController, filter endDrawer,
   task card) and menu_activity_detail (ActivityDetailController.submit / outOfStandardConfirmation / ActivityDetailType1..11). */
(function () {
  const { esc, icon } = U;

  /* ---------------- Task Activity ---------------- */
  Router.register(Routes.activity, {
    render(app, args) {
      const s = FieldStore.get();
      if (!s) { Router.offAll(Routes.landing); return; }
      const mods = s.products.map((p) => `${p.modulecode}-${p.submodulecode}`);
      const f = args.filter || { q: '', current: false, mods };
      const save = () => Router.setArgs({ filter: f });

      const list = () => FieldStore.tasks().filter((t) => !FieldStore.done(t) && t.multitask !== '1'
        && FieldStore.isOnGoingUpcoming(t, s)
        && f.mods.includes(`${t.modulecode}-${t.submodulecode}`)
        && (!f.current || FieldStore.isActive(t, s))
        && (!f.q || `${t.taskcode} ${t.activity} ${t.type}`.toUpperCase().includes(f.q.toUpperCase())));

      app.innerHTML = `${Header.bar({ title: 'Task Activity', back: true, actions: `<button class="ibtn" data-filter aria-label="Filter">${icon('menu')}</button>` })}
        <div class="scroll" data-list style="padding:4px 0 10px"></div>`;
      Header.bind(app);

      function paint() {
        const ts = list();
        const box = app.querySelector('[data-list]');
        box.innerHTML = ts.length ? ts.map((t) => {
          const active = FieldStore.isActive(t, s);
          return `<div class="task ${active ? '' : 'inactive'}" data-id="${t.id}">
            <div class="th tap" data-open>${icon('double_arrow')}<span>(${esc(t.taskcode)} #${t.id}) ${esc(t.activity)}</span></div>
            <div style="margin-top:6px" class="tap" data-open>${U.kv('Module', `${t.line} - ${t.type}`, { light: true })}${U.kv('Date', U.fmtDate(t.date2), { light: true })}${U.kv('Time', `${t.starttime} - ${t.endtime}`, { light: true })}</div>
            <div class="acts">
              <button data-a="input" style="color:var(--success)">${icon('upload')}Input</button>
              <button data-a="incident" style="color:${t.scheduletype === '3' ? '#9E9E9E' : 'var(--warning)'}" ${t.scheduletype === '3' ? 'disabled' : ''}>${icon('warning', 'fill')}Incident</button>
              <button data-a="pass" style="color:var(--link-blue)">${icon('block')}Pass</button>
            </div></div>`;
        }).join('') : '<div class="empty">No Task</div>';

        box.querySelectorAll('[data-id]').forEach((card) => {
          const id = +card.dataset.id; const t = FieldStore.task(id);
          const guard = () => { if (FieldStore.isActive(t, s)) return true; CDialog.info({ content: `Task dapat dikerjakan pada pukul: ${t.starttime} - ${t.endtime}` }); return false; };
          card.querySelectorAll('[data-open], [data-a="input"]').forEach((b) => b.addEventListener('click', () => { if (guard()) Router.go(Routes.activitydetail, { id, mode: 'Input' }); }));
          const inc = card.querySelector('[data-a="incident"]');
          inc.addEventListener('click', () => { if (guard()) Router.go(Routes.incident, { mode: 'Select', taskId: id }); });
          card.querySelector('[data-a="pass"]').addEventListener('click', () => {
            if (!guard()) return;
            CDialog.inputNote({
              content: `Anda akan melewati task: ${t.activity}`,
              onClicked: async (note, d) => {
                if (!note.trim()) { CSnackBar.show({ message: 'Notes Tidak Boleh Kosong!' }); return; }
                d.close(); CDialog.loading(); await DB.lag();
                FieldStore.updateTask(id, (x) => { x.status = 'pass'; x.notes = note.trim(); x.docno = U.docno(); x.submitAt = U.stamp(); x.revisions = []; });
                CDialog.closeLoading();
                CSnackBar.show({ title: 'Informasi', message: 'Passed', ic: 'block' });
                paint();
              },
            });
          });
        });
      }
      paint();

      /* endDrawer filter */
      app.querySelector('[data-filter]').addEventListener('click', () => {
        const tmp = { q: f.q, current: f.current, mods: f.mods.slice() };
        const dr = Drawer.open(`<div class="drawer-head">Filter</div><div class="scroll">
          <div class="drawer-sec"><h4>Filter By Keyword</h4><input class="of" data-q placeholder="Cari..." value="${esc(tmp.q)}"></div>
          ${s.backdated ? '' : `<div class="drawer-sec"><h4>Filter By Current Task Only</h4><label class="row" style="gap:10px"><input type="checkbox" class="cbx" data-cur ${tmp.current ? 'checked' : ''}>Current Task Only</label></div>`}
          <div class="drawer-sec"><h4>Filter By Module</h4>${s.products.map((p) => {
            const k = `${p.modulecode}-${p.submodulecode}`;
            return `<label class="row" style="gap:10px;padding:6px 0"><input type="checkbox" class="cbx" data-m="${esc(k)}" ${tmp.mods.includes(k) ? 'checked' : ''}><span>${esc(p.modulename)} - ${esc(p.description)}</span></label>`;
          }).join('')}</div>
          <div class="drawer-sec"><button class="ebtn block" data-go style="background:var(--link-blue)">Filter</button></div></div>`);
        dr.el.querySelector('[data-go]').addEventListener('click', () => {
          f.q = dr.el.querySelector('[data-q]').value.trim();
          const cur = dr.el.querySelector('[data-cur]'); f.current = cur ? cur.checked : false;
          f.mods = U.qsa('[data-m]', dr.el).filter((c) => c.checked).map((c) => c.dataset.m);
          save(); dr.close(); paint();
        });
      });
    },
  });

  /* ---------------- Input / Revision / Detail Task ---------------- */
  const TITLE = { Input: 'Input Task', Revision: 'Revision Task', Finished: 'Detail Task', End: 'Detail Task' };

  Router.register(Routes.activitydetail, {
    render(app, args) {
      const t = FieldStore.task(args.id);
      if (!t) { Router.back(); return; }
      const mode = args.mode || 'Input';
      const preview = mode === 'Finished' || mode === 'End';
      const revIdx = args.rev || 0; /* which record to show in preview: 0 original, 1/2 revisions */
      const qs = t.details.map((d) => ({ title: d.detailactivity, type: d.datatype, min: d.min, max: d.max, options: d.options, required: d.datatype === '1' }));
      const src = preview ? (revIdx ? t.revisions[revIdx - 1] : t) : null;
      const answers = src && src.answers ? U.clone(src.answers) : qs.map((q) => Form.newAnswer(q));
      if (preview) answers.forEach((a, i) => { if (qs[i].type === '1') a.oosStyle = a.oos; });
      const hasCalc = qs.filter((q) => q.type === '1').length >= 2 && !preview;

      const paint = () => {
        app.innerHTML = `${Header.bar({ title: TITLE[mode], back: true,
          actions: hasCalc ? `<button class="appbar-calc" data-calc aria-label="Calculate average">${icon('calculate')}<span>CALC</span></button>` : '' })}
          <div class="ad-head"><div class="ty">${esc(t.line)} - ${esc(t.type)}</div><div style="font-weight:700;color:#000">(${esc(t.taskcode)} #${t.id}) ${esc(t.activity)}</div>
            ${preview && src && src.docno ? `<div class="muted" style="font-size:13px">Docno : ${esc(U.formatDocno(src.docno))}</div>` : ''}</div>
          <div class="scroll"><div data-rows>${qs.map((q, i) => `<div class="ad-row ${['5', '6', '7'].includes(q.type) ? 'stack' : ''}"><div class="t">${esc(q.title)}</div><div class="c">:</div><div class="grow">${Form.control(q, i, answers[i], { preview, module: 'Field' })}</div></div>`).join('')}</div>
            ${preview && src && src.notes ? `<div style="padding:10px 12px;color:var(--primary)"><b>Notes :</b> ${esc(src.notes)}</div>` : ''}</div>
          ${preview ? '' : `<div class="bottombar" style="padding:8px"><button class="ebtn block" data-submit style="height:44px">Submit</button></div>`}`;
        Header.bind(app);
        Form.bind(app, qs, answers, { module: 'Field', rerender: paint });
        const calc = app.querySelector('[data-calc]');
        if (calc) calc.addEventListener('click', () => {
          const nums = answers.filter((a, i) => qs[i].type === '1' && String(a.v).trim() !== '').map((a) => Number(a.v));
          if (!nums.length) { CSnackBar.show({ message: 'Belum ada nilai yang diinput' }); return; }
          const avg = nums.reduce((x, y) => x + y, 0) / nums.length;
          CDialog.info({ title: 'Calculation', content: `Jumlah data : ${nums.length}\nRata-rata : ${avg.toFixed(2)}\nMin : ${Math.min(...nums)}\nMax : ${Math.max(...nums)}` });
        });
        const sub = app.querySelector('[data-submit]');
        if (sub) sub.addEventListener('click', submit);
      };

      function submit() {
        /* form validator: number fields are required */
        let invalid = false;
        qs.forEach((q, i) => { if (q.type === '1') { answers[i].touched = true; if (!String(answers[i].v).trim()) invalid = true; } });
        if (invalid) { paint(); return; }
        CDialog.confirmation({
          content: `Submit Task \n${t.type} - ${t.activity}`,
          onClicked: (d) => {
            d.close();
            const oos = answers.some((a) => a.oos);
            if (oos) {
              CDialog.inputNote({ content: 'Task out of standard', onClicked: (note, d2) => { d2.close(); save(true, note); } });
            } else save(false, '');
          },
        });
      }

      async function save(oos, note) {
        CDialog.loading();
        await DB.lag();
        const rec = { answers: U.clone(answers), oos, notes: note, docno: U.docno(), submitAt: U.stamp(), verified: true };
        FieldStore.updateTask(t.id, (x) => {
          if (mode === 'Revision') { x.revisions = x.revisions || []; x.revisions.push(rec); }
          else { Object.assign(x, rec); x.status = 'submitted'; x.revisions = []; }
        });
        CDialog.closeLoading();
        Router.back({ force: true });
        setTimeout(() => CSnackBar.show({ title: 'Informasi', message: oos ? 'Task submitted (out of standard)' : 'Submitted', ic: 'check_circle' }), 50);
      }

      paint();
    },
  });
})();

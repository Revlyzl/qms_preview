/* CheckForm — shared pieces of the Incoming + Finish Goods check pages: LayoutForm list (pastel / grey rows),
   PO/SPE info card with Show/Hide Info, the final Approve/Reject + "Alasan" flow and submitButton (incoming widget). */
(function () {
  const { esc, icon } = U;

  const CheckForm = {
    /* master row → Form question */
    toQ(r) {
      return { title: r.check_truck_name || r.description, type: String(r.task_type), options: r.options, min: r.min, max: r.max, readonly: r.readonly, custom: r.custom, aql: r.aql };
    },
    answersFor(qs, saved) { return saved ? U.clone(saved) : qs.map((q) => Form.newAnswer(q)); },

    /* LayoutForm rows: title 25% · ":" · control, alternating pastel / grey */
    list(qs, answers, { module, preview = false, start = 0 } = {}) {
      return qs.map((q, k) => `<div class="frow" style="padding:6px 0">${Form.row(q, start + k, answers[start + k], { module, preview, stackPhoto: true })}</div>`).join('');
    },
    filled(qs, answers) {
      return qs.every((q, i) => q.readonly || ['3', '5', '6', '7', '11'].includes(q.type) || String(answers[i].v ?? '').trim() !== '');
    },

    /* setTitleAndData info card + Show/Hide Info toggle */
    infoCard(main, more, open) {
      return `<div class="card truck-card">${main.map(([k, v]) => U.kv(k, v)).join('')}
        ${open ? `<hr class="divider">${more.map(([k, v, c]) => U.kv(k, v, { color: c })).join('')}` : ''}
        <button class="showinfo" data-info>${open ? 'Hide Info' : 'Show Info'}</button></div>`;
    },

    /* confirmation Reject / Approve → inputNote "Alasan …" → onDone(approved, reason) */
    decide({ content, content2 = '', content2Color = '', reasonText = 'Alasan keputusan', onDone }) {
      const ask = (approved) => CDialog.inputNote({
        content: typeof reasonText === 'function' ? reasonText(approved) : reasonText,
        onClicked: (note, d) => {
          if (!note.trim()) { CSnackBar.show({ message: 'Alasan tidak boleh kosong' }); return; }
          d.close(); onDone(approved, note.trim());
        },
      });
      CDialog.confirmation({
        content, content2, content2Color, negativeButtonText: 'Reject', positiveButtonText: 'Approve',
        onCancel: (d) => { d.close(); ask(false); },
        onClicked: (d) => { d.close(); ask(true); },
      });
    },

    statusChip(v) {
      if (v === true) return '<span class="status-chip" style="color:var(--success)">A C C</span>';
      if (v === false) return '<span class="status-chip" style="color:var(--primary)">R E J</span>';
      return '<span class="status-chip" style="color:#9E9E9E">N / A</span>';
    },

    /* AppBar "P A S S" chip + reason dialog */
    passChip(red) { return `<button class="pass-chip ${red ? 'red' : ''}" data-pass>P A S S</button>`; },
    askPass(text, onOk) {
      CDialog.inputNote({
        content: text,
        onClicked: (note, d) => { if (!note.trim()) { CSnackBar.show({ message: 'Alasan tidak boleh kosong' }); return; } d.close(); onOk(note.trim()); },
      });
    },
    icon,
    esc,
  };

  window.CheckForm = CheckForm;
})();

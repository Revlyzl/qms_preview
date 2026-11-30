/* DB — stands in for the REST providers (core/providers/api_*.dart, modules/<module>/data/providers)
   and the sqflite helpers (DbHelperField, Panel/Incoming/FG DAOs). Everything lives in Persist. */
(function () {
  const { sleep, ymd, hm, stamp, docno, addDays, pad } = U;
  const lag = (a = 300, b = 700) => sleep(a + Math.random() * (b - a));

  const K = { field: 'db.field', panel: 'db.panel', incoming: 'db.incoming', fg: 'db.fg', history: 'db.history', inbox: 'db.inbox' };

  /* ---------- seed builders ---------- */
  function dt(daysAgo, h, m) { const d = addDays(new Date(), -daysAgo); d.setHours(h, m, 0, 0); return d; }
  function pick(arr, i) { return arr[i % arr.length]; }
  function plate(i) { return `B ${9100 + i * 37} ${['KJA', 'TRX', 'UQB', 'PLM', 'SDE'][i % 5]}`; }

  function seedIncoming() {
    const visitors = [];
    const mk = (type, i, mats) => {
      const d = dt(0, 7 + i, 10 + i * 7);
      return {
        docno: `VST${ymd(d).replace(/-/g, '').slice(2)}${pad(31 + i, 3)}`,
        type, po: `45000${71230 + i * 11}`, cardno: `KV-${pad(12 + i, 3)}`, licenseno: plate(i),
        vendorcode: pick(Seed.vendors, type === 'PM' ? i + 2 : i), plant: Seed.m_plant[0].sapCode, plantcode: Seed.m_plant[0].sapCode,
        plantname: Seed.m_plant[0].plantName, createddate: stamp(d), driver: ['SUPRIADI', 'AGUS SALIM', 'JOKO WIDODO P', 'HENDRA'][i % 4],
        is_submit: false, truck: null, statusqc: '', notesqc: '',
        materials: mats.map((m, j) => ({
          id_: j + 1, materialcode: m[0], materialname: m[1], quantity: String(m[2]), quantityuom: m[3],
          vendorcode: `V${pad(1040 + i, 5)}`, vendorname: pick(Seed.vendors, i), plantname: Seed.m_plant[0].plantName,
          docno: '', is_filled: null, is_passed: null, reason: '', answers: null, answersCM: null, decision: null,
        })),
      };
    };
    visitors.push(mk('RM', 0, [Seed.rmMaterials[0], Seed.rmMaterials[1]]));
    visitors.push(mk('RM', 1, [Seed.rmMaterials[2]]));
    visitors.push(mk('RM', 2, [Seed.rmMaterials[3], Seed.rmMaterials[4]]));
    visitors.push(mk('PM', 3, [Seed.pmMaterials[0], Seed.pmMaterials[1]]));
    visitors.push(mk('PM', 4, [Seed.pmMaterials[2]]));
    visitors.push(mk('PM', 5, [Seed.pmMaterials[3]]));
    const labs = [Seed.rmMaterials[1], Seed.rmMaterials[3], Seed.rmMaterials[4]].map((m, i) => {
      const d = dt(i === 0 ? 0 : 1, 9 + i, 5);
      return {
        docno_t_material: `${docno(d)}`, matname: m[1], matnr: m[0], materialtypecode: 'RM', createddate: stamp(d),
        licenseno: plate(i + 7), po: `45000${70900 + i * 13}`, quantity: m[2], vendorcode: pick(Seed.vendors, i + 1),
        cardno: `KV-${pad(3 + i, 3)}`, plant: Seed.m_plant[0].sapCode, plantcode: Seed.m_plant[0].sapCode, docnoRM: `${docno(d)}`, driver: 'SUPRIADI',
        is_submit: false, lab: null,
      };
    });
    return { visitors, labs };
  }

  function seedFG() {
    const spe = [0, 1, 2].map((i) => {
      const d = dt(0, 8 + i * 2, 15);
      const mats = i === 0 ? [Seed.fgMaterials[0], Seed.fgMaterials[1]] : i === 1 ? [Seed.fgMaterials[2]] : [Seed.fgMaterials[3], Seed.fgMaterials[0]];
      return {
        docno: docno(d), spenumber: i === 1 ? `SI${pad(2411000 + i * 77, 10)}` : `${8100231400 + i * 913}`,
        createddate: stamp(d), licenseno: plate(i + 3), plant: Seed.m_plant[0].sapCode, plantcode: Seed.m_plant[0].sapCode,
        vendorcode: pick(Seed.expedisi, i), cardno: `KE-${pad(20 + i, 3)}`, driver: ['RUDI HARTONO', 'SLAMET', 'WAHYU'][i],
        is_submit: false, truck: null, statusqc: '', notesqc: '',
        materials: mats.map((m, j) => ({ id_: j + 1, materialcode: m[0], materialname: m[1], quantity: String(m[2]), quantityuom: m[3], is_filled: null, is_passed: null, reason: '', answers: null, samples: null, decision: null })),
      };
    });
    return { spe };
  }

  function seedHistory() {
    const h = { Field: [], Panel: [], Incoming: [], 'Finish Goods': [] };
    const plant = Seed.m_plant[0];
    for (let i = 1; i <= 9; i++) {
      const shift = Seed.allshift[i % 3];
      const d = dt(i, +shift.startshift.split(':')[0], 5);
      const prods = [Seed.allsubmodule[i % 6], Seed.allsubmodule[(i + 2) % 6]];
      const ended = addDays(d, 0); ended.setHours(d.getHours() + 8, 2);
      h.Field.push({
        plant_code: plant.plantCode, plant_name: plant.plantName, username: i % 2 ? 'RINA KARTIKA' : 'BUDI SANTOSO',
        date_: stamp(d), fdate_: stamp(d), module: prods.map((p) => `${Seed.allmodule.find((m) => m.modulecode === p.modulecode).modulename} - ${p.description}`).join(';'),
        shiftcode: shift.shiftcode, reff: docno(d), verifiedby: i % 3 === 0 ? '' : 'RINA KARTIKA', type: i === 4 ? 'B' : 'N',
        starttime: hm(d), finishtime: hm(ended), version: i < 5 ? '4.0.5' : '4.0.4',
        summary: { finished: 14 - (i % 4), rev1: i % 3 === 0 ? 1 : 0, rev2: 0, incident: i % 4 === 0 ? 1 : 0, missed: i % 5 === 0 ? 2 : 0 },
      });
      h.Panel.push({
        plant_code: plant.plantCode, plant_name: plant.plantName, username: 'DEWI LESTARI', date_: ymd(d), finishtime: '15:4' + (i % 10),
        version: '4.0.5', verifiedby: i % 2 ? 'DEWI LESTARI' : '', reff: docno(d),
        product: [Seed.allsubmodule[i % 6].description, Seed.allsubmodule[(i + 1) % 6].description].join(';'), panelis: 2 + (i % 3),
      });
      const rm = i % 3 !== 2;
      const mat = rm ? Seed.rmMaterials[i % 5] : Seed.pmMaterials[i % 4];
      h.Incoming.push({
        plant_code: plant.sapCode, plant_name: plant.plantName, docno: docno(d), end_check: stamp(d), end_lab: stamp(addDays(d, 1)),
        no_po: `45000${70000 + i * 31}`, license_no: plate(i + 11), qc: 'ANDI PRATAMA', qc_lab: 'ANDI PRATAMA', version: '4.0.5',
        is_reject: i % 4 === 0 ? 'true' : 'false', material: `${mat[1]}`, materialType: i % 4 === 1 ? 'LAB' : (rm ? 'RM' : 'PM'),
      });
      h['Finish Goods'].push({
        plant_code: plant.sapCode, plant_name: plant.plantName, docno: docno(d), end_check: stamp(d), no_spe: `${8100230000 + i * 97}`,
        license_no: plate(i + 20), qc: 'SITI RAHMA', version: '4.0.5', is_reject: i % 5 === 0 ? 'true' : 'false',
        material: [Seed.fgMaterials[i % 4][1], Seed.fgMaterials[(i + 1) % 4][1]].join(';'),
      });
    }
    return h;
  }

  function seedInbox() {
    return Seed.inbox.map((m) => { const d = dt(m.daysAgo, 9, 30 + m.id); return { ...m, date: stamp(d) }; });
  }

  const DB = {
    init() {
      if (Persist.get('seed.v') !== Seed.version) DB.reset();
    },
    reset() {
      Persist.set(K.field, null);
      Persist.set(K.panel, { prep: [], countPanelis: 0, session: null });
      Persist.set(K.incoming, seedIncoming());
      Persist.set(K.fg, seedFG());
      Persist.set(K.history, seedHistory());
      Persist.set(K.inbox, seedInbox());
      Persist.set('seed.v', Seed.version);
    },

    get(key) { return Persist.get(K[key]); },
    set(key, v) { Persist.set(K[key], v); },

    /* ---------- api_authentication.dart: doLogin ---------- */
    async login(module, username, password) {
      await lag(500, 900);
      const u = Seed.m_user.find((x) => x.username === String(username).toUpperCase());
      if (!u || password !== 'demo') return 'Username atau password salah';
      if (module !== 'Inbox' && !u.modules.includes(module)) return `User tidak memiliki akses ke QMS ${module}`;
      Session.set(SessionCode.mUser, { username: u.username, name: u.name });
      Session.set(SessionCode.token, 'demo-token-' + U.uid());
      if (u.fieldType) Session.set(SessionCode.userFieldType, u.fieldType);
      return '';
    },
    async serverTime() { await lag(150, 300); return new Date(); },
    async checkConnection() { const t = 300 + Math.random() * 900; await sleep(t); return 'OK'; },
    async authorizedPlant() { await lag(100, 250); return Seed.m_plant.slice(); },

    /* ---------- History (api_history.dart) ---------- */
    history(module) { return (DB.get('history') || {})[module] || []; },
    addHistory(module, entry) {
      const h = DB.get('history') || {};
      (h[module] = h[module] || []).unshift(entry);
      DB.set('history', h);
    },

    lag,
  };

  window.DB = DB;
})();

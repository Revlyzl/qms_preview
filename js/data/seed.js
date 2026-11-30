/* Demo seed data — shapes follow the Flutter models (core/models, modules/<module>/data/models + local tables).
   Every person, plant, vendor, PO and product here is fictional. */
(function () {
  /* ---------- Accounts (m_user) — one per role. Password for all: demo ---------- */
  const m_user = [
    { username: 'QCS', login: 'qcs', name: 'RINA KARTIKA', role: 'QC Field Supervisor (QCS)', sees: 'Field: start shift, browse history, inbox', modules: ['Field'], fieldType: 'QCS' },
    { username: 'QCF', login: 'qcf', name: 'BUDI SANTOSO', role: 'QC Field (QCF)', sees: 'Field: start shift only (no browse)', modules: ['Field'], fieldType: 'QCF' },
    { username: 'PANEL', login: 'panel', name: 'DEWI LESTARI', role: 'Panel preparator (PS)', sees: 'Panel: sensory evaluation + browse', modules: ['Panel'] },
    { username: 'INCOMING', login: 'incoming', name: 'ANDI PRATAMA', role: 'QC Incoming', sees: 'Incoming RM / PM / Lab + browse', modules: ['Incoming'] },
    { username: 'FG', login: 'fg', name: 'SITI RAHMA', role: 'QC Finish Goods', sees: 'Finish Goods SPE checks + browse', modules: ['Finish Goods'] },
  ];

  /* ---------- Authorized plants (Mplant) ---------- */
  const m_plant = [
    { plantCode: 'PCU1', sapCode: 'PC01', plantName: 'Plant Cikarang Utama' },
    { plantCode: 'PSB2', sapCode: 'PS02', plantName: 'Plant Serang Barat' },
    { plantCode: 'PMT3', sapCode: 'PM03', plantName: 'Plant Medan Timur' },
  ];

  /* ---------- Field: Mstartfield (allmodule / allsubmodule / allshift) ---------- */
  const allmodule = [
    { modulecode: 'WAF', modulename: 'Line Wafer' },
    { modulecode: 'BIS', modulename: 'Line Biskuit' },
    { modulecode: 'CAN', modulename: 'Line Candy' },
  ];
  const allsubmodule = [
    { modulecode: 'WAF', submodulecode: '01', description: 'Wafer Coklat 50g' },
    { modulecode: 'WAF', submodulecode: '02', description: 'Wafer Vanila 50g' },
    { modulecode: 'BIS', submodulecode: '01', description: 'Biskuit Kelapa 100g' },
    { modulecode: 'BIS', submodulecode: '02', description: 'Biskuit Susu 120g' },
    { modulecode: 'CAN', submodulecode: '01', description: 'Permen Kopi 150g' },
    { modulecode: 'CAN', submodulecode: '02', description: 'Permen Mint 90g' },
  ];
  const allshift = [
    { shiftcode: 'S-1', shiftname: 'Shift 1', startshift: '07:00', endshift: '15:00' },
    { shiftcode: 'S-2', shiftname: 'Shift 2', startshift: '15:00', endshift: '23:00' },
    { shiftcode: 'S-3', shiftname: 'Shift 3', startshift: '23:00', endshift: '07:00' },
  ];

  /* Task templates (m_task + md_task + standards). datatype = input_docs.md types.
     every: hours between windows (scheduletype 1); scheduletype '3' = any time (endtime '?'). */
  const taskTemplates = [
    { taskcode: 'T01', activity: 'Cek Berat Produk', every: 2, scheduletype: '1', details: [
      { detailactivity: 'Berat Sampel 1 (g)', datatype: '1', min: 49, max: 52 },
      { detailactivity: 'Berat Sampel 2 (g)', datatype: '1', min: 49, max: 52 },
      { detailactivity: 'Berat Sampel 3 (g)', datatype: '1', min: 49, max: 52 },
      { detailactivity: 'Keterangan', datatype: '2' },
    ] },
    { taskcode: 'T02', activity: 'Cek Suhu Oven', every: 4, scheduletype: '1', details: [
      { detailactivity: 'Suhu Zona 1 (°C)', datatype: '1', min: 180, max: 200 },
      { detailactivity: 'Suhu Zona 2 (°C)', datatype: '1', min: 170, max: 190 },
      { detailactivity: 'Burner menyala normal', datatype: '3', min: 0, max: 1 },
    ] },
    { taskcode: 'T03', activity: 'Cek Kemasan & Kodifikasi', every: 4, scheduletype: '1', details: [
      { detailactivity: 'Seal kemasan rapat', datatype: '3', min: 0, max: 1 },
      { detailactivity: 'Kodifikasi terbaca', datatype: '4', min: 0, max: 1 },
      { detailactivity: 'Foto kemasan', datatype: '5' },
      { detailactivity: 'Tanggal kedaluwarsa', datatype: '9' },
    ] },
    { taskcode: 'T04', activity: 'Verifikasi Metal Detector', scheduletype: '3', details: [
      { detailactivity: 'Test piece Fe 1.5mm', datatype: '11', options: 'Terdeteksi,Tidak Terdeteksi' },
      { detailactivity: 'Test piece Non-Fe 2.0mm', datatype: '11', options: 'Terdeteksi,Tidak Terdeteksi' },
      { detailactivity: 'Test piece SUS 2.5mm', datatype: '11', options: 'Terdeteksi,Tidak Terdeteksi' },
      { detailactivity: 'Jam pengujian', datatype: '10' },
    ] },
    { taskcode: 'T05', activity: 'Sanitasi Area Produksi', scheduletype: '3', details: [
      { detailactivity: 'Lantai bersih & kering', datatype: '3', min: 0, max: 1 },
      { detailactivity: 'Peralatan bebas sisa produk', datatype: '4', min: 0, max: 1 },
      { detailactivity: 'Foto area', datatype: '6' },
    ] },
    { taskcode: 'T06', activity: 'Cek Organoleptik', scheduletype: '3', multitask: '1', details: [
      { detailactivity: 'Rasa', datatype: '11', options: 'Normal,Tidak Normal' },
      { detailactivity: 'Aroma', datatype: '11', options: 'Normal,Tidak Normal' },
      { detailactivity: 'Tekstur', datatype: '11', options: 'Renyah,Kurang Renyah,Keras' },
    ] },
  ];

  /* Six Big Loses (allmdincident) */
  const mdincident = [
    { dincidentcode: 'BL1', dincidentname: 'Breakdown Mesin' },
    { dincidentcode: 'BL2', dincidentname: 'Setup & Adjustment' },
    { dincidentcode: 'BL3', dincidentname: 'Idling & Minor Stoppage' },
    { dincidentcode: 'BL4', dincidentname: 'Reduced Speed' },
    { dincidentcode: 'BL5', dincidentname: 'Defect & Rework' },
    { dincidentcode: 'BL6', dincidentname: 'Startup / Yield Loss' },
  ];

  /* ---------- Panel: MSensory ---------- */
  const panel = {
    lsPanelis: [1, 2, 3, 4, 5].map((i) => ({ panelis_code: `PNL-${i}`, panelis_name: `Panelis ${i}` })),
    lsLine: allmodule.map((m) => ({ code: m.modulecode, name: m.modulename })),
    lsShift: allshift.map((s) => ({ code: s.shiftcode, name: s.shiftname })),
    lsProductPanel: allsubmodule.map((s) => ({ code: `${s.modulecode}-${s.submodulecode}`, name: s.description, reff: s.modulecode })),
    lsGroup: [{ code: 'GA', name: 'Grup A' }, { code: 'GB', name: 'Grup B' }, { code: 'GC', name: 'Grup C' }],
    specs: [
      { specification_code: 'SP1', specification_name: 'Warna', details: ['Sangat sesuai standar', 'Sesuai standar', 'Sedikit menyimpang', 'Menyimpang'] },
      { specification_code: 'SP2', specification_name: 'Aroma', details: ['Sangat sesuai standar', 'Sesuai standar', 'Sedikit menyimpang', 'Menyimpang'] },
      { specification_code: 'SP3', specification_name: 'Rasa', details: ['Sangat sesuai standar', 'Sesuai standar', 'Sedikit menyimpang', 'Menyimpang'] },
      { specification_code: 'SP4', specification_name: 'Tekstur', details: ['Renyah', 'Agak renyah', 'Keras', 'Lembek'] },
      { specification_code: 'SP5', specification_name: 'Kenampakan', details: ['Utuh & rapi', 'Sedikit cacat', 'Banyak cacat'] },
    ],
  };

  /* ---------- Incoming + Finish Goods question masters ---------- */
  const checkTruck = [
    { check_truck_name: 'Bak truk bersih', task_type: '3' },
    { check_truck_name: 'Bebas hama / serangga', task_type: '3' },
    { check_truck_name: 'Bebas bau menyimpang', task_type: '3' },
    { check_truck_name: 'Terpal / penutup baik', task_type: '3' },
    { check_truck_name: 'Kondisi truk', task_type: '11', options: 'Baik,Cukup,Buruk' },
    { check_truck_name: 'Foto truk', task_type: '5' },
    { check_truck_name: 'Catatan', task_type: '2' },
  ];
  const checkPhysiqueRM = [
    { check_truck_name: 'Kondisi kemasan', task_type: '11', options: 'Baik,Sobek,Basah' },
    { check_truck_name: 'Label & identitas sesuai', task_type: '3' },
    { check_truck_name: 'Warna', task_type: '11', options: 'Normal,Tidak Normal' },
    { check_truck_name: 'Bau', task_type: '11', options: 'Normal,Tidak Normal' },
    { check_truck_name: 'Bebas benda asing', task_type: '3' },
    { check_truck_name: 'Tanggal kedaluwarsa', task_type: '9' },
    { check_truck_name: 'Foto material', task_type: '5' },
    { check_truck_name: 'Catatan', task_type: '2' },
  ];
  /* PM: check physique (custom components) + check material grouped by AQL */
  const checkPhysiquePM = [
    { check_truck_name: 'Material Code', task_type: '2', custom: 'P-PM-MAT-NR', readonly: true },
    { check_truck_name: 'Material Name', task_type: '2', custom: 'P-PM-MAT-NM', readonly: true },
    { check_truck_name: 'Quantity Incoming', task_type: '1', custom: 'P-PM-QTY-INC', readonly: true },
    { check_truck_name: 'Jenis Material', task_type: '11', custom: 'P-PM-MAT-TYPE', options: 'Karton,Plastik Film,Label' },
    { check_truck_name: 'Kondisi palet', task_type: '11', options: 'Baik,Rusak' },
    { check_truck_name: 'Foto material', task_type: '5' },
  ];
  const checkMaterialPM = [
    { aql: 'CRTCL', description: 'Salah desain / salah cetak', task_type: '1' },
    { aql: 'CRTCL', description: 'Bau menyimpang', task_type: '1' },
    { aql: 'MJR', description: 'Seal tidak sempurna', task_type: '1' },
    { aql: 'MJR', description: 'Warna cetakan pudar', task_type: '1' },
    { aql: 'MNR', description: 'Noda / kotor ringan', task_type: '1' },
    { aql: 'MNR', description: 'Lipatan / kusut', task_type: '1' },
    { aql: '-', description: 'Panjang (mm)', task_type: '1' },
    { aql: '-', description: 'Lebar (mm)', task_type: '1' },
    { aql: '-', description: 'Gramatur (gsm)', task_type: '1' },
  ];
  /* m_aql — accept / reject by quantity range and defect level */
  const m_aql = [
    { min: 1, max: 500, defect_code: 'CRTCL', accept: 0, reject: 1 },
    { min: 1, max: 500, defect_code: 'MJR', accept: 1, reject: 2 },
    { min: 1, max: 500, defect_code: 'MNR', accept: 2, reject: 3 },
    { min: 501, max: 3200, defect_code: 'CRTCL', accept: 0, reject: 1 },
    { min: 501, max: 3200, defect_code: 'MJR', accept: 3, reject: 4 },
    { min: 501, max: 3200, defect_code: 'MNR', accept: 5, reject: 6 },
    { min: 3201, max: 35000, defect_code: 'CRTCL', accept: 1, reject: 2 },
    { min: 3201, max: 35000, defect_code: 'MJR', accept: 5, reject: 6 },
    { min: 3201, max: 35000, defect_code: 'MNR', accept: 7, reject: 8 },
    { min: 35001, max: 999999999, defect_code: 'CRTCL', accept: 2, reject: 3 },
    { min: 35001, max: 999999999, defect_code: 'MJR', accept: 7, reject: 8 },
    { min: 35001, max: 999999999, defect_code: 'MNR', accept: 10, reject: 11 },
  ];
  /* Lab AQL sampling (defect_name Weak / Normal) */
  const labAql = [
    { defect_name: 'Weak', min: 1, max: 1000, sample: 3, reject: 1 },
    { defect_name: 'Weak', min: 1001, max: 10000, sample: 5, reject: 1 },
    { defect_name: 'Weak', min: 10001, max: 999999999, sample: 8, reject: 2 },
    { defect_name: 'Normal', min: 1, max: 1000, sample: 5, reject: 1 },
    { defect_name: 'Normal', min: 1001, max: 10000, sample: 8, reject: 2 },
    { defect_name: 'Normal', min: 10001, max: 999999999, sample: 13, reject: 3 },
  ];
  const labParams = [
    { description: 'Kadar air (%)', task_type: '1', min: '0', max: '13' },
    { description: 'pH', task_type: '1', min: '6', max: '7.5' },
    { description: 'Kadar abu (%)', task_type: '1', min: '0', max: '1' },
    { description: 'Warna', task_type: '11', options: 'Normal,Tidak Normal' },
    { description: 'Bau', task_type: '11', options: 'Normal,Tidak Normal' },
    { description: 'Bebas kontaminasi', task_type: '3' },
  ];
  const fgPhysique = [
    { check_truck_name: 'Kondisi karton', task_type: '11', options: 'Baik,Penyok,Basah' },
    { check_truck_name: 'Kodifikasi sesuai SPE', task_type: '3' },
    { check_truck_name: 'Jumlah palet', task_type: '1' },
    { check_truck_name: 'Foto produk', task_type: '5' },
  ];
  const fgSample = [
    { description: 'Berat bersih (g)', task_type: '1', min: '48', max: '53' },
    { description: 'Seal kemasan', task_type: '11', options: 'OK,NG' },
    { description: 'Kodifikasi terbaca', task_type: '3' },
    { description: 'Kondisi produk', task_type: '11', options: 'Baik,Pecah,Rusak' },
  ];

  /* ---------- Visitors / SPE (TVisitor, MMaterial, TSpe) ---------- */
  const vendors = ['PT SINAR TEPUNG ABADI', 'CV GULA MURNI SEJAHTERA', 'PT KEMASAN PRIMA NUSANTARA', 'PT LABEL CERAH INDONESIA', 'PT KAKAO LESTARI'];
  const expedisi = ['PT ANGKUT CEPAT', 'CV LINTAS NUSA LOGISTIK', 'PT SAMUDRA EKSPRES'];
  const rmMaterials = [
    ['RM-100231', 'TEPUNG TERIGU PROTEIN SEDANG', 25000, 'KG'],
    ['RM-100417', 'GULA PASIR RAFINASI', 12000, 'KG'],
    ['RM-100562', 'BUBUK KAKAO ALKALI', 3200, 'KG'],
    ['RM-100689', 'SUSU BUBUK FULL CREAM', 800, 'KG'],
    ['RM-100744', 'MINYAK NABATI RBD', 9000, 'KG'],
  ];
  const pmMaterials = [
    ['PM-200118', 'KARTON BOX WAFER 24X50G', 2400, 'PCS'],
    ['PM-200276', 'PLASTIK FILM WAFER COKLAT', 450, 'RLL'],
    ['PM-200391', 'LABEL STIKER PERMEN KOPI', 40000, 'PCS'],
    ['PM-200450', 'KARTON BOX BISKUIT 12X100G', 1800, 'PCS'],
  ];
  const fgMaterials = [
    ['FG-300101', 'WAFER COKLAT 50G (KARTON 24)', 1200, 'CTN'],
    ['FG-300102', 'WAFER VANILA 50G (KARTON 24)', 800, 'CTN'],
    ['FG-300205', 'BISKUIT KELAPA 100G (KARTON 12)', 650, 'CTN'],
    ['FG-300318', 'PERMEN KOPI 150G (KARTON 20)', 400, 'CTN'],
  ];

  /* ---------- Inbox (MInbox) ---------- */
  const inbox = [
    { id: 1, title: 'Update Aplikasi QMS 4.0.5', sender: 'admin qms', daysAgo: 1, isread: 0,
      msg: 'Dear rekan-rekan QC,\n\nSudah tersedia update aplikasi QMS terbaru versi 4.0.5+6 dengan update sebagai berikut:\n\nQMS Field\n- Perbaikan input multi task\n\nQMS Incoming\n- Penambahan jenis material pada Add Material PM\n\nUpdate ini bersifat "Wajib", agar segera mengupdate dan menggunakan versi terbaru.',
      footer: 'Email ini dikirim otomatis oleh sistem QMS. Mohon tidak membalas email ini.' },
    { id: 2, title: 'Task Out of Standard - Line Wafer', sender: 'sistem qms', daysAgo: 2, isread: 0,
      msg: 'Terdapat task out of standard pada Line Wafer - Wafer Coklat 50g (T01 Cek Berat Produk).\n\nMohon segera lakukan revisi melalui menu Revision pada QMS Field.',
      footer: 'Email ini dikirim otomatis oleh sistem QMS. Mohon tidak membalas email ini.' },
    { id: 3, title: 'Jadwal Kalibrasi Timbangan', sender: 'tim metrologi', daysAgo: 5, isread: 1,
      msg: 'Kalibrasi timbangan produksi Line Biskuit akan dilaksanakan minggu depan.\n\nSelama kalibrasi berlangsung, gunakan timbangan cadangan yang sudah terverifikasi.',
      footer: 'Email ini dikirim otomatis oleh sistem QMS. Mohon tidak membalas email ini.' },
    { id: 4, title: 'Reminder End Shift', sender: 'sistem qms', daysAgo: 8, isread: 1,
      msg: 'Masih terdapat data shift yang belum di-upload.\n\nHarap melakukan Summary / End pada akhir setiap shift agar data tersinkronisasi.',
      footer: 'Email ini dikirim otomatis oleh sistem QMS. Mohon tidak membalas email ini.' },
  ];

  /* ---------- FAQ (lsHeader + lsContent) ---------- */
  const faq = {
    Field: ['Juklak QMS Field', 'Cara Input Multi Task', 'Cara Revisi Task Out of Standard'],
    Panel: ['Juklak QMS Sensory Evaluation', 'Cara Duplicate Panelis'],
    Incoming: ['Juklak QMS Incoming', 'Tabel AQL Packaging Material'],
    'Finish Goods': ['Juklak QMS Finish Goods'],
  };

  window.Seed = {
    m_user, m_plant, allmodule, allsubmodule, allshift, taskTemplates, mdincident, panel,
    checkTruck, checkPhysiqueRM, checkPhysiquePM, checkMaterialPM, m_aql, labAql, labParams, fgPhysique, fgSample,
    vendors, expedisi, rmMaterials, pmMaterials, fgMaterials, inbox, faq,
    version: 3,
  };
})();

/* Shared helpers — ports lib/core/function/{date,docno,tools}.dart + incoming/function/title_and_data.dart */
(function () {
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let seq = Math.floor(Math.random() * 90000);

  const U = {
    pad,
    MONTHS,

    esc(s) {
      return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    icon(name, cls = '') {
      return `<span class="ms ${cls}" aria-hidden="true">${name}</span>`;
    },

    ymd(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
    hm(d = new Date()) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; },
    /* getFormatedTime(): yyyy-MM-dd HH:mm:ss */
    stamp(d = new Date()) { return `${U.ymd(d)} ${U.hm(d)}:${pad(d.getSeconds())}`; },
    /* dd-MM-yyyy HH:mm (FieldController.tdDate) */
    dmyhm(d = new Date()) { return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${U.hm(d)}`; },
    parseDmyhm(s) {
      const m = String(s).match(/(\d+)-(\d+)-(\d+)\s+(\d+):(\d+)/);
      if (!m) return new Date(NaN);
      return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
    },
    parseYmd(s) {
      const [y, m, d] = String(s).split('-').map(Number);
      return new Date(y, (m || 1) - 1, d || 1);
    },
    /* yyyy-MM-dd HH:mm → Date */
    parseYmdHm(s) {
      const m = String(s).match(/(\d+)-(\d+)-(\d+)[ T](\d+):(\d+)/);
      if (!m) return new Date(NaN);
      return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    },
    fmtDate(s, withYear = true) {
      if (!s) return '-';
      const d = s instanceof Date ? s : U.parseYmd(s);
      return `${pad(d.getDate())} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
    },
    addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
    addMin(d, n) { return new Date(d.getTime() + n * 60000); },

    /* getDocno(): yyMMdd + HHmm + 5 digits, e.g. 240731104847887 */
    docno(d = new Date()) {
      seq = (seq + 1) % 100000;
      return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(seq, 5)}`;
    },
    /* formatDocno(): 240731.1048.47887 */
    formatDocno(docno) {
      const s = String(docno ?? '');
      if (!/^\d{11,}$/.test(s)) return s;
      return `${s.slice(0, 6)}.${s.slice(6, 10)}.${s.slice(10)}`;
    },
    /* capitalize(): each word Title-cased */
    capitalize(s) {
      return String(s ?? '').toLowerCase().split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    },
    /* formatNumber(): vi_VN decimal pattern → 12.500 */
    formatNumber(s) {
      if (s === '-' || s == null || s === '') return s ?? '-';
      const n = parseInt(s, 10);
      if (isNaN(n)) return String(s);
      return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    },
    getText(s) { return s == null || s === '' ? '-' : String(s); },
    isNum(s) { return String(s).trim() !== '' && !isNaN(Number(String(s).replace(',', '.'))); },

    /* setTitleAndData() row: label column + ": " + value */
    kv(title, data, { w = '28.5%', cls = '', color = '', light = false, emblem = '' } = {}) {
      const v = data === '' || data == null ? '-' : data;
      return `<div class="kv ${light ? 'light' : ''} ${cls}"><div class="k" style="width:${w}">${U.esc(title)}</div><div>:&nbsp;</div><div class="v" ${color ? `style="color:${color}"` : ''}>${U.esc(v)}${emblem}</div></div>`;
    },
    /* upsideDownTitleData() */
    ud(title, data, color) {
      return `<div><div style="color:#9E9E9E;font-size:12px">${U.esc(title)}</div><div style="color:${color || '#000'};font-size:16px;font-weight:600">${U.esc(data ?? '-')}</div></div>`;
    },
    infoPair(t1, d1, t2, d2, c1, c2) {
      return `<div class="row" style="align-items:flex-start;margin-bottom:10px"><div style="width:42%">${U.ud(t1, d1, c1)}</div><div class="grow">${U.ud(t2, d2, c2)}</div></div>`;
    },

    qs(sel, root = document) { return root.querySelector(sel); },
    qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); },
    sleep(ms) { return new Promise((r) => setTimeout(r, ms)); },
    clone(o) { return JSON.parse(JSON.stringify(o)); },
    uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  };

  window.U = U;
})();

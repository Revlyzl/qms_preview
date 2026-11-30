/* ===== Shared — PREVIEW_GUIDE.md §4.1, copy verbatim ===== */
/* Fake Android status bar in the phone frame (time · wifi · signal · battery).
   Frame mode only — on a real phone the device's own status bar is shown instead.
   Its background copies whatever sits just under it (app bar colour, page background, dialog dim),
   and the text/icons switch between light and dark for contrast. */
(function () {
  const phone = document.getElementById('phone');
  const app = document.getElementById('app');
  const bar = document.createElement('div');
  bar.className = 'statusbar';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = `<span class="sb-time" data-time></span>
    <span class="sb-icons">
      <span class="ms fill">wifi</span>
      <span class="ms fill">signal_cellular_4_bar</span>
      <span class="sb-batt"><span class="ms fill" data-batt>battery_5_bar</span><span data-pct></span></span>
    </span>`;
  phone.insertBefore(bar, app);

  const visible = () => getComputedStyle(bar).display !== 'none';

  /* ---------- Clock ---------- */
  const timeEl = bar.querySelector('[data-time]');
  function tick() {
    const d = new Date();
    timeEl.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  tick();
  setTimeout(() => { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000);

  /* ---------- Battery: real level when the browser exposes it, otherwise a static icon ---------- */
  const battEl = bar.querySelector('[data-batt]');
  const pctEl = bar.querySelector('[data-pct]');
  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      const paint = () => {
        const pct = Math.round(b.level * 100);
        battEl.textContent = b.charging ? 'battery_charging_full' : (pct >= 95 ? 'battery_full' : `battery_${Math.max(0, Math.min(6, Math.round(b.level * 6)))}_bar`);
        pctEl.textContent = `${pct}%`;
      };
      paint();
      b.addEventListener('levelchange', paint);
      b.addEventListener('chargingchange', paint);
    }).catch(() => {});
  }

  /* ---------- Colour: sample the layers just below the bar ---------- */
  const parse = (c) => {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  };
  const over = (top, base) => ({
    r: top.r * top.a + base.r * (1 - top.a),
    g: top.g * top.a + base.g * (1 - top.a),
    b: top.b * top.a + base.b * (1 - top.a),
    a: 1,
  });
  const lum = ({ r, g, b }) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  function sample() {
    if (!visible()) return;
    const rect = app.getBoundingClientRect();
    const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) || 34;
    const x = rect.left + 24;
    const y = rect.top + safe + 2;
    const overlays = [];
    let base = { r: 250, g: 250, b: 250, a: 1 };
    for (const el of document.elementsFromPoint(x, y)) {
      if (!phone.contains(el)) break;
      const c = parse(getComputedStyle(el).backgroundColor);
      if (!c || c.a === 0) continue;
      if (c.a >= 0.98) { base = c; break; }
      overlays.push(c);
    }
    const col = overlays.reverse().reduce((acc, o) => over(o, acc), base);
    bar.style.backgroundColor = `rgb(${Math.round(col.r)}, ${Math.round(col.g)}, ${Math.round(col.b)})`;
    bar.classList.toggle('on-dark', lum(col) < 0.6);
  }

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sample(); });
  };

  /* ignore the bar's own style/class changes, or it would keep re-sampling itself */
  new MutationObserver((recs) => { if (recs.some((r) => !bar.contains(r.target))) queue(); }).observe(phone, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'data-mod', 'hidden'] });
  phone.addEventListener('scroll', queue, true);
  phone.addEventListener('transitionend', queue, true);
  window.addEventListener('resize', queue);
  window.addEventListener('hashchange', () => setTimeout(queue, 30));
  queue();
})();

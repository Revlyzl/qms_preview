/* AppBar — ports lib/core/widgets/appbar/app_bar_default.dart and the per-page AppBar(...) blocks.
   Header.bar(opts) returns HTML; Header.bind(root, handlers) wires data-back / data-act. */
(function () {
  const { esc, icon } = U;

  const Header = {
    /* opts: title (html-escaped), titleHtml, back (bool), center, actions (html), tabs [{label}], activeTab,
       scrollableTabs, white, flat, leadIcon (material icon name, data-lead) */
    bar(o = {}) {
      const lead = o.back
        ? `<button class="ibtn" data-back aria-label="Back to Previous Page" title="Back to Previous Page">${icon('arrow_back')}</button>`
        : o.leadIcon ? `<button class="ibtn" data-lead aria-label="${esc(o.leadLabel || o.leadIcon)}">${icon(o.leadIcon)}</button>` : '';
      const title = o.titleHtml != null ? o.titleHtml : esc(o.title || '');
      const tabs = o.tabs
        ? `<div class="tabs ${o.scrollableTabs ? 'scrollable' : ''}" role="tablist">${o.tabs.map((t, i) => `<button class="tab ${i === (o.activeTab || 0) ? 'on' : ''}" role="tab" data-tab="${i}">${esc(t)}</button>`).join('')}</div>`
        : '';
      const pad = !lead && !(o.center) ? '' : '';
      return `<header class="appbar ${o.center ? 'center' : ''} ${o.white ? 'white' : ''} ${o.flat ? 'flat' : ''}">
        <div class="appbar-row">${lead || (o.center && o.actions ? '<span class="appbar-lead"></span>' : '')}${pad}
          <div class="appbar-title">${title}</div>
          <div class="appbar-actions">${o.actions || (o.center && lead ? '<span class="appbar-lead"></span>' : '')}</div>
        </div>${tabs}</header>`;
    },

    bind(root, { onBack, onLead, onTab } = {}) {
      const b = root.querySelector('.appbar [data-back]');
      if (b) b.addEventListener('click', () => (onBack ? onBack() : Router.back()));
      const l = root.querySelector('.appbar [data-lead]');
      if (l && onLead) l.addEventListener('click', onLead);
      if (onTab) {
        root.querySelectorAll('.appbar [data-tab]').forEach((t) => t.addEventListener('click', () => {
          root.querySelectorAll('.appbar [data-tab]').forEach((x) => x.classList.toggle('on', x === t));
          onTab(+t.dataset.tab);
        }));
      }
    },
  };

  window.Header = Header;
})();

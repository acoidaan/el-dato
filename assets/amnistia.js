(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    children.flat().forEach((c) => c != null && node.append(c));
    return node;
  };
  const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'fuente'; } };
  const fmtDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

  const state = { data: null, party: null, theme: '' };

  function renderLedger() {
    const { report, measures } = state.data;
    const shown = {};
    measures.forEach((m) => { shown[m.party] = (shown[m.party] || 0) + 1; });
    const max = Math.max(...report.byParty.map((p) => p.positivas + p.divergencias + p.retrocesos));

    $('#ledger-lede').textContent =
      `${report.totals.total} medidas analizadas: ${report.totals.positivas} positivas, ${report.totals.divergencias} que dependen de su aplicación y ${report.totals.retrocesos} retrocesos. ` +
      `Amnistía solo ha descrito públicamente ${measures.length} de esos ${report.totals.retrocesos} retrocesos; son los que puedes ver abajo.`;

    $('#ledger').replaceChildren(...report.byParty.map((p) => {
      const total = p.positivas + p.divergencias + p.retrocesos;
      const seg = (n, v, label) => n ? el('span', {
        class: 'seg', style: `flex-basis:${(n / max) * 100}%;--c: var(--v-${v})`, title: `${label}: ${n}`,
      }) : null;
      return el('div', { class: 'ledger-row' },
        el('span', { class: 'ledger-party', text: p.party }),
        el('span', { class: 'ledger-bar', role: 'img', 'aria-label': `${p.party}: ${p.positivas} positivas, ${p.divergencias} divergencias, ${p.retrocesos} retrocesos, de ${total} medidas analizadas` },
          seg(p.positivas, 'cierto', 'Positivas'), seg(p.divergencias, 'enganoso', 'Divergencias'), seg(p.retrocesos, 'falso', 'Retrocesos')),
        el('span', { class: 'ledger-num' },
          el('strong', { text: String(p.retrocesos) }), ' retrocesos',
          el('small', { text: p.retrocesos ? ` (${shown[p.party] || 0} descritos)` : '' }))
      );
    }));

    $('#ai-notes').replaceChildren(...report.notes.map((n) => el('li', { text: n })));
  }

  function renderFilters() {
    const { measures, themes } = state.data;
    const counts = {};
    measures.forEach((m) => { counts[m.party] = (counts[m.party] || 0) + 1; });
    const chip = (key, label, n) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(state.party === key),
      onclick: () => { state.party = key; renderFilters(); renderMeasures(); },
    }, label, el('span', { class: 'n', text: String(n) }));
    $('#party-filters').replaceChildren(
      chip(null, 'Todos', measures.length),
      ...Object.keys(counts).map((p) => chip(p, p, counts[p]))
    );
    const sel = $('#theme-filter');
    if (!sel.options.length) {
      sel.replaceChildren(el('option', { value: '', text: 'Todos' }),
        ...Object.entries(themes).map(([k, v]) => el('option', { value: k, text: v })));
      sel.addEventListener('change', () => { state.theme = sel.value; renderMeasures(); });
    }
  }

  function lawLine(key) {
    const law = state.data.laws[key];
    if (!law) return null;
    const need = law.organic
      ? 'Necesita mayoría absoluta: 176 diputados.'
      : 'Basta mayoría simple en el Congreso.';
    return el('div', { class: 'm-block m-law' },
      el('h4', { text: 'Qué haría falta para aprobarla' }),
      el('p', {}, law.label + '. ' + need + ' ', el('a', { href: law.source, rel: 'noopener', text: 'Fuente' })));
  }

  function measureItem(m) {
    const themes = state.data.themes;
    return el('li', { class: 'measure', id: m.id, 'data-party': m.party },
      el('div', { class: 'm-head' },
        el('span', { class: 'm-party', text: m.party }),
        m.number ? el('span', { class: 'm-meta', text: 'Medida ' + m.number }) : null,
        el('span', { class: 'm-meta', text: themes[m.theme] })
      ),
      el('h3', { class: 'm-proposal', text: m.proposal }),
      el('div', { class: 'm-grid' },
        el('div', { class: 'm-block m-ai' },
          el('h4', { text: 'Por qué Amnistía lo ve como retroceso' }),
          el('p', { text: m.amnesty })),
        el('div', { class: 'm-block m-reality' },
          el('h4', { text: 'Qué se puede comprobar' }),
          m.reality.length
            ? el('ul', {}, m.reality.map((r) => el('li', {}, r.text + ' ', el('a', { href: r.source, rel: 'noopener', text: host(r.source) }))))
            : el('p', { class: 'm-none', text: 'Todavía no tenemos contexto verificado más allá de la descripción de Amnistía. Se añadirá en las actualizaciones diarias.' })),
        lawLine(m.law)
      )
    );
  }

  function renderMeasures() {
    const list = state.data.measures.filter((m) =>
      (!state.party || m.party === state.party) && (!state.theme || m.theme === state.theme));
    $('#measures').replaceChildren(...list.map(measureItem));
    $('#m-count').textContent = list.length === 1 ? '1 medida' : list.length + ' medidas';
  }

  function renderRest() {
    const { majorityNote, silences, report, updated } = state.data;
    $('#majority').replaceChildren(majorityNote.text + ' ',
      ...majorityNote.sources.map((s, i) => [i ? ', ' : 'Fuentes: ', el('a', { href: s.url, rel: 'noopener', text: s.name })]).flat(), '.');
    $('#silences').replaceChildren(...silences.map((s) => el('div', {}, el('dt', { text: s.party }), el('dd', { text: s.text }))));
    $('#report-sources').replaceChildren(...report.sources.map((s) => el('li', {}, el('a', { href: s.url, rel: 'noopener', text: s.name }))));
    $('#updated').textContent = fmtDate(updated);
    $('#updated').setAttribute('datetime', updated);
  }

  fetch('data/amnistia.json', { cache: 'no-cache' }).then((r) => r.json()).then((data) => {
    state.data = data;
    renderLedger();
    renderFilters();
    renderMeasures();
    renderRest();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch((err) => {
    console.error(err);
    $('#measures').replaceChildren(el('li', { class: 'empty', text: 'No se han podido cargar las medidas. Recarga la página.' }));
  });
})();

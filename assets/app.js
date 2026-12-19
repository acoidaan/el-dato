(function () {
  'use strict';

  const VERDICTS = {
    'falso': { label: 'Falso', help: 'Los datos contradicen la afirmación.' },
    'enganoso': { label: 'Engañoso', help: 'Mezcla algo real con una conclusión que no se sostiene, o saca un dato de su contexto.' },
    'sin-pruebas': { label: 'Sin pruebas', help: 'Se afirma algo comprobable, pero nadie ha aportado pruebas y las fuentes oficiales no tienen constancia.' },
    'contexto': { label: 'Falta contexto', help: 'Es real, pero contado sin lo que hace falta para entenderlo.' },
    'cierto': { label: 'Cierto', help: 'Los datos y las fuentes lo confirman.' },
    'prediccion': { label: 'Predicción', help: 'Habla del futuro y no se puede verificar hoy. Mostramos los hechos que sí se pueden comprobar.' },
    'abierto': { label: 'En verificación', help: 'Todavía no hay datos suficientes para dar un veredicto.' },
  };

  const TOPICS = {
    'derechos': 'Derechos y leyes',
    'proceso': 'Proceso electoral',
    'voto-correo': 'Voto por correo',
    'papeletas': 'Papeletas',
    'censo': 'Censo y nacionalidad',
    'resultados': 'Resultados',
    'encuestas': 'Encuestas',
    'debate': 'Debate a cuatro',
    'migracion': 'Inmigración',
    'pensiones': 'Pensiones',
    'seguridad': 'Seguridad',
    'economia': 'Economía',
    'sanidad': 'Sanidad',
    'ia': 'Montajes e IA',
    'cultura': 'Cultura',
    'vivienda': 'Vivienda', 'educacion': 'Educación',
  };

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

  const fmtDate = (iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', opts);

  // Cuántas fichas se ven antes del botón «Ver más», y cuántos hitos en la portada.
  const PAGE = 20;
  const TIMELINE_RECENT = 6;

  const state = { claims: [], index: null, verdict: null, topic: '', query: '', showAll: false };

  function stamp(v) {
    return el('span', { class: 'stamp', 'data-v': v, text: VERDICTS[v].label });
  }

  function realBox(r) {
    if (!r) return null;
    return el('div', { class: r.value.length > 28 ? 'real real--long' : 'real' },
      el('span', { class: 'real-label', text: 'El dato real' }),
      el('strong', { class: 'real-value', text: r.value }),
      el('p', { class: 'real-detail' }, r.detail + ' ', el('a', { href: r.source, rel: 'noopener', text: 'Fuente' })));
  }

  function claimItem(c, why) {
    const more = el('details', { class: 'more' },
      el('summary', { text: 'Datos y fuentes' }),
      c.facts && c.facts.length ? el('ul', {}, c.facts.map((f) => el('li', { text: f }))) : null,
      el('div', { class: 'sources' },
        el('h3', { text: 'Fuentes' }),
        el('ul', {}, c.sources.map((s) => el('li', {}, el('a', { href: s.url, rel: 'noopener', text: s.name }))))
      )
    );
    const share = el('button', {
      class: 'share', type: 'button', text: 'Copiar enlace',
      onclick: async (e) => {
        const url = location.href.split('#')[0] + '#' + c.id;
        try { await navigator.clipboard.writeText(url); e.target.textContent = 'Enlace copiado'; }
        catch { location.hash = c.id; }
      },
    });
    return el('li', { class: 'claim', id: c.id },
      el('h3', { class: 'claim-q' }, el('a', { href: '#' + c.id, text: c.claim })),
      stamp(c.verdict),
      el('div', { class: 'claim-body' },
        el('p', { text: c.summary }),
        realBox(c.realData),
        el('div', { class: 'claim-meta' },
          el('span', { text: 'Verificado el ' + fmtDate(c.date) }),
          el('span', { text: c.topics.map((t) => TOPICS[t] || t).join(', ') }),
          share
        ),
        why ? el('p', { class: 'why', text: why }) : null,
        c.id === 'amnistia-57' ? el('p', { class: 'ai-cta' }, el('a', { href: 'amnistia.html', text: 'Ver las medidas una a una' })) : null,
        more
      )
    );
  }

  function render({ animate = false } = {}) {
    let list;
    let reasons = new Map();
    if (state.query.trim()) {
      const found = state.index.search(state.query, 40);
      list = found.map((r) => r.claim);
      found.forEach((r) => r.hits.length && reasons.set(r.claim.id, 'Coincide con: ' + r.hits.join(', ')));
    } else {
      list = [...state.claims].sort((a, b) => b.date.localeCompare(a.date));
    }
    const base = list;
    list = list.filter((c) => (!state.verdict || c.verdict === state.verdict) && (!state.topic || c.topics.includes(state.topic)));

    renderChips(base);
    const ol = $('#claims');
    const shown = state.showAll ? list : list.slice(0, PAGE);
    ol.replaceChildren(...shown.map((c) => claimItem(c, reasons.get(c.id))));
    $('#empty').hidden = list.length > 0;
    const more = $('#claims-more');
    const rest = list.length - shown.length;
    more.hidden = rest <= 0;
    more.textContent = rest === 1 ? 'Ver 1 verificación más' : `Ver ${rest} verificaciones más`;

    const title = $('#results-title');
    title.textContent = state.query.trim() ? 'Lo más parecido a lo que buscas' : 'Todas las verificaciones';
    $('#results-count').textContent = list.length === 1 ? '1 verificación' : list.length + ' verificaciones';

    if (animate && list.length) {
      const first = ol.querySelector('.stamp');
      if (first) first.classList.add('land');
    }
  }

  function renderChips(base) {
    const counts = {};
    base.forEach((c) => { counts[c.verdict] = (counts[c.verdict] || 0) + 1; });
    const wrap = $('#verdict-filters');
    const chip = (key, label, n) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(state.verdict === key),
      style: key ? `--c: var(--v-${key})` : undefined,
      onclick: () => { state.verdict = key; state.showAll = false; render(); },
    }, key ? el('span', { class: 'dot', 'aria-hidden': 'true' }) : null, label, el('span', { class: 'n', text: String(n) }));
    wrap.replaceChildren(
      chip(null, 'Todos', base.length),
      ...Object.keys(VERDICTS).filter((k) => counts[k]).map((k) => chip(k, VERDICTS[k].label, counts[k]))
    );
  }

  function renderTopics() {
    const used = new Set(state.claims.flatMap((c) => c.topics));
    const sel = $('#topic-filter');
    sel.replaceChildren(
      el('option', { value: '', text: 'Todos' }),
      ...Object.keys(TOPICS).filter((t) => used.has(t)).map((t) => el('option', { value: t, text: TOPICS[t] }))
    );
    sel.addEventListener('change', () => { state.topic = sel.value; state.showAll = false; render(); });
  }

  function renderTimeline(events) {
    const byId = new Map(state.claims.map((c) => [c.id, c]));
    $('#timeline').replaceChildren(...events.slice(-TIMELINE_RECENT).map((ev) => {
      const linked = (ev.claims || []).map((id) => byId.get(id)).filter(Boolean);
      const key = ev.date === '2026-11-29' || ev.date === '2026-10-05';
      return el('li', { class: 'tl' + (key ? ' key' : '') + (ev.upcoming ? ' upcoming' : '') },
        el('time', { datetime: ev.date, text: fmtDate(ev.date, { day: 'numeric', month: 'short' }) }),
        el('span', { class: 'node', 'aria-hidden': 'true' }),
        el('div', {},
          el('h3', { text: ev.title + (ev.upcoming ? ' (pendiente)' : '') }),
          el('p', { text: ev.text }),
          linked.length ? el('div', { class: 'linked' }, linked.map((c) =>
            el('a', {
              href: '#' + c.id, style: `--c: var(--v-${c.verdict})`,
              'aria-label': c.claim + ': ' + VERDICTS[c.verdict].label,
              text: VERDICTS[c.verdict].label + ': ' + c.claim,
              onclick: () => clearSearch(),
            }))) : null,
          ev.source ? el('p', { class: 'src' }, el('a', { href: ev.source, rel: 'noopener', text: 'Fuente' })) : null
        )
      );
    }));
  }

  function bars(container, rows) {
    const max = Math.max(...rows.map((r) => r.n));
    container.replaceChildren(...rows.map((r) => el('div', { class: 'bar' },
      el('span', { text: r.label }),
      el('span', { class: 'track', 'aria-hidden': 'true' },
        el('span', { class: 'fill', style: `display:block;width:${(r.n / max) * 100}%;${r.color ? '--c:' + r.color : ''}` })),
      el('span', { class: 'n', text: String(r.n) })
    )));
  }

  function renderBalance() {
    const vc = {};
    const ac = {};
    state.claims.forEach((c) => {
      vc[c.verdict] = (vc[c.verdict] || 0) + 1;
      c.about.forEach((a) => { ac[a] = (ac[a] || 0) + 1; });
    });
    bars($('#bal-verdicts'), Object.keys(VERDICTS).filter((k) => vc[k])
      .map((k) => ({ label: VERDICTS[k].label, n: vc[k], color: `var(--v-${k})` })));
    bars($('#bal-about'), Object.entries(ac).sort((a, b) => b[1] - a[1])
      .map(([label, n]) => ({ label, n })));
  }

  function renderLegend() {
    $('#legend').replaceChildren(...Object.entries(VERDICTS).map(([k, v]) =>
      el('div', {}, el('dt', {}, stamp(k)), el('dd', { text: v.help }))));
  }

  function clearSearch() {
    state.query = '';
    state.verdict = null;
    state.topic = '';
    $('#q').value = '';
    $('#topic-filter').value = '';
    render();
  }

  function runQuery(q, { scroll = true } = {}) {
    state.query = q;
    state.verdict = null;
    state.showAll = false;
    const url = new URL(location.href);
    if (q.trim()) url.searchParams.set('q', q); else url.searchParams.delete('q');
    url.hash = '';
    history.replaceState(null, '', url);
    render({ animate: true });
    if (scroll && q.trim()) $('#results-title').scrollIntoView({ block: 'start' });
  }

  async function init() {
    const [claimsData, synonyms, timeline] = await Promise.all([
      fetch('data/claims.json', { cache: 'no-cache' }).then((r) => r.json()),
      fetch('data/synonyms.json', { cache: 'no-cache' }).then((r) => r.json()),
      fetch('data/timeline.json', { cache: 'no-cache' }).then((r) => r.json()),
    ]);
    state.claims = claimsData.claims;
    state.index = new window.ElDatoSearch.Index(state.claims, synonyms.groups);
    $('#updated').textContent = fmtDate(claimsData.updated);
    $('#updated').setAttribute('datetime', claimsData.updated);

    renderTopics();
    renderTimeline(timeline.events);
    renderBalance();
    renderLegend();

    const params = new URLSearchParams(location.search);
    state.query = params.get('q') || '';
    $('#q').value = state.query;
    render();

    $('#ask-form').addEventListener('submit', (e) => { e.preventDefault(); runQuery($('#q').value); });
    let t;
    $('#q').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => runQuery(e.target.value, { scroll: false }), 250);
    });
    document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => {
      $('#q').value = b.dataset.try;
      runQuery(b.dataset.try);
    }));

    $('#claims-more').addEventListener('click', () => {
      const next = $('#claims').children.length;
      state.showAll = true;
      render();
      const first = $('#claims').children[next];
      if (first) first.querySelector('.claim-q a').focus();
    });

    // Un enlace a una ficha que está más abajo del corte la muestra antes de saltar.
    const goToHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      let target = document.getElementById(id);
      if (!target && state.claims.some((c) => c.id === id)) {
        state.showAll = true;
        render();
        target = document.getElementById(id);
      }
      if (target) target.scrollIntoView();
    };
    window.addEventListener('hashchange', goToHash);
    goToHash();
  }

  init().catch((err) => {
    console.error(err);
    $('#claims').replaceChildren(el('li', { class: 'empty', text: 'No se han podido cargar las verificaciones. Recarga la página; si sigue sin funcionar, abre un aviso en GitHub.' }));
  });
})();

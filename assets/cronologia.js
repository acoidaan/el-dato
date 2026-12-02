(function () {
  'use strict';

  const VERDICTS = {
    'falso': 'Falso', 'enganoso': 'Engañoso', 'sin-pruebas': 'Sin pruebas', 'contexto': 'Falta contexto',
    'cierto': 'Cierto', 'prediccion': 'Predicción', 'abierto': 'En verificación',
  };
  const TOPICS = {
    'derechos': 'Derechos y leyes', 'proceso': 'Proceso electoral', 'voto-correo': 'Voto por correo',
    'papeletas': 'Papeletas', 'censo': 'Censo y nacionalidad', 'resultados': 'Resultados', 'encuestas': 'Encuestas',
    'debate': 'Debate a cuatro', 'migracion': 'Inmigración', 'pensiones': 'Pensiones', 'seguridad': 'Seguridad',
    'economia': 'Economía', 'sanidad': 'Sanidad', 'ia': 'Montajes e IA', 'cultura': 'Cultura', 'vivienda': 'Vivienda', 'educacion': 'Educación',
  };
  const KEY_DATES = new Set(['2026-10-05', '2026-11-29']);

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
  const d = (iso) => new Date(iso + 'T12:00:00');
  const fmtDay = (iso) => d(iso).toLocaleDateString('es-ES', { weekday: 'long' });
  const fmtMonth = (key) => { const t = d(key + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };

  const state = { claims: [], events: [], index: null, verdict: null, topic: '', onlyKey: false, query: '' };

  function claimRow(c) {
    return el('li', { class: 'day-claim' },
      el('details', {},
        el('summary', {},
          el('span', { class: 'stamp stamp-sm', 'data-v': c.verdict, text: VERDICTS[c.verdict] }),
          el('span', { class: 'day-claim-q', text: c.claim })),
        el('div', { class: 'day-claim-body' },
          el('p', { text: c.summary }),
          c.realData ? el('div', { class: c.realData.value.length > 28 ? 'real real--long' : 'real' },
            el('span', { class: 'real-label', text: 'El dato real' }),
            el('strong', { class: 'real-value', text: c.realData.value }),
            el('p', { class: 'real-detail', text: c.realData.detail })) : null,
          el('p', { class: 'day-claim-links' },
            el('a', { href: './#' + c.id, text: 'Ver la ficha completa' }), ' ',
            ...c.sources.slice(0, 3).map((s) => [el('span', { 'aria-hidden': 'true', text: '/' }), ' ', el('a', { href: s.url, rel: 'noopener', text: s.name }), ' ']).flat()))
      )
    );
  }

  function eventBlock(ev) {
    return el('div', { class: 'day-event' + (ev.upcoming ? ' upcoming' : '') },
      el('h3', { text: ev.title + (ev.upcoming ? ' (pendiente)' : '') }),
      el('p', {}, ev.text + ' ', ev.source ? el('a', { href: ev.source, rel: 'noopener', text: 'Fuente' }) : null));
  }

  function filtered() {
    let claims = state.claims;
    let events = state.events;
    if (state.query.trim()) {
      const ids = new Set(state.index.search(state.query, 60).map((r) => r.claim.id));
      claims = claims.filter((c) => ids.has(c.id));
      events = events.filter((e) => (e.claims || []).some((id) => ids.has(id)));
    }
    claims = claims.filter((c) => (!state.verdict || c.verdict === state.verdict) && (!state.topic || c.topics.includes(state.topic)));
    if (state.verdict || state.topic) {
      const ids = new Set(claims.map((c) => c.id));
      events = events.filter((e) => (e.claims || []).some((id) => ids.has(id)));
    }
    if (state.onlyKey) claims = [];
    return { claims, events };
  }

  function render() {
    const { claims, events } = filtered();
    const days = new Map();
    const add = (date) => { if (!days.has(date)) days.set(date, { events: [], claims: [] }); return days.get(date); };
    events.forEach((e) => add(e.date).events.push(e));
    claims.forEach((c) => add(c.date).claims.push(c));
    const dates = [...days.keys()].sort();

    let month = '';
    const items = [];
    dates.forEach((date) => {
      const m = date.slice(0, 7);
      if (m !== month) {
        month = m;
        items.push(el('li', { class: 'month-head', id: 'mes-' + m }, el('h2', { text: fmtMonth(m) })));
      }
      const day = days.get(date);
      const key = KEY_DATES.has(date);
      items.push(el('li', { class: 'day' + (key ? ' key' : '') + (day.events.length ? ' has-event' : ''), id: 'dia-' + date },
        el('time', { datetime: date, class: 'day-date' },
          el('span', { class: 'day-num', text: d(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) }),
          el('span', { class: 'day-name', text: fmtDay(date) })),
        el('span', { class: 'node', 'aria-hidden': 'true' }),
        el('div', { class: 'day-body' },
          day.events.map(eventBlock),
          day.claims.length ? el('ul', { class: 'day-claims' }, day.claims.map(claimRow)) : null)
      ));
    });

    $('#dias').replaceChildren(...items);
    $('#tl-empty').hidden = items.length > 0;
    const nEv = events.length;
    const nCl = claims.length;
    $('#tl-count').textContent = `${dates.length} días, ${nEv} ${nEv === 1 ? 'hito' : 'hitos'} y ${nCl} ${nCl === 1 ? 'verificación' : 'verificaciones'}`;

    const months = [...new Set(dates.map((x) => x.slice(0, 7)))];
    $('#months').replaceChildren(...months.map((m) =>
      el('a', { href: '#mes-' + m, text: d(m + '-01').toLocaleDateString('es-ES', { month: 'short' }) })));
    renderChips();
  }

  function renderChips() {
    const counts = {};
    state.claims.forEach((c) => { counts[c.verdict] = (counts[c.verdict] || 0) + 1; });
    const chip = (key, label) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(state.verdict === key),
      style: key ? `--c: var(--v-${key})` : undefined,
      onclick: () => { state.verdict = key; render(); },
    }, key ? el('span', { class: 'dot', 'aria-hidden': 'true' }) : null, label);
    $('#tl-verdicts').replaceChildren(chip(null, 'Todos'),
      ...Object.keys(VERDICTS).filter((k) => counts[k]).map((k) => chip(k, VERDICTS[k])));
  }

  Promise.all([
    fetch('data/claims.json', { cache: 'no-cache' }).then((r) => r.json()),
    fetch('data/timeline.json', { cache: 'no-cache' }).then((r) => r.json()),
    fetch('data/synonyms.json', { cache: 'no-cache' }).then((r) => r.json()),
  ]).then(([cd, tl, syn]) => {
    state.claims = cd.claims;
    state.events = tl.events;
    state.index = new window.ElDatoSearch.Index(cd.claims, syn.groups);
    $('#updated').textContent = d(cd.updated).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

    const used = new Set(cd.claims.flatMap((c) => c.topics));
    const sel = $('#tl-topic');
    sel.replaceChildren(el('option', { value: '', text: 'Todos' }),
      ...Object.keys(TOPICS).filter((t) => used.has(t)).map((t) => el('option', { value: t, text: TOPICS[t] })));
    sel.addEventListener('change', () => { state.topic = sel.value; render(); });
    $('#tl-key').addEventListener('change', (e) => { state.onlyKey = e.target.checked; render(); });

    const params = new URLSearchParams(location.search);
    state.query = params.get('q') || '';
    $('#tl-q').value = state.query;
    const run = (q) => {
      state.query = q;
      const url = new URL(location.href);
      if (q.trim()) url.searchParams.set('q', q); else url.searchParams.delete('q');
      history.replaceState(null, '', url);
      render();
    };
    $('#tl-form').addEventListener('submit', (e) => { e.preventDefault(); run($('#tl-q').value); });
    let t;
    $('#tl-q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => run(e.target.value), 250); });

    render();
    if (location.hash) { const x = document.getElementById(location.hash.slice(1)); if (x) x.scrollIntoView(); }
  }).catch((err) => {
    console.error(err);
    $('#dias').replaceChildren(el('li', { class: 'empty', text: 'No se ha podido cargar la cronología. Recarga la página.' }));
  });
})();
